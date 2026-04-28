// ============================================
// CASES ROUTES
// ============================================
const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../config/logger');

// GET /api/cases
router.get('/', authenticate, async (req, res) => {
  try {
    const isAdvocate = req.user.role === 'advocate';
    let query = supabaseAdmin.from('cases').select(`
      *,
      client:users!client_id(id, full_name, avatar_url, phone, email),
      advocate:advocates!advocate_id(
        id, specializations, experience_years,
        user:users!user_id(full_name, avatar_url)
      )
    `);

    if (isAdvocate) {
      const { data: advocate } = await supabaseAdmin
        .from('advocates').select('id').eq('user_id', req.user.id).single();
      if (!advocate) return res.json({ cases: [] });
      query = query.eq('advocate_id', advocate.id);
    } else {
      query = query.eq('client_id', req.user.id);
    }

    const { status } = req.query;
    if (status) query = query.eq('status', status);

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ cases: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch cases' });
  }
});

// GET /api/cases/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { data: caseData, error } = await supabaseAdmin
      .from('cases')
      .select(`
        *,
        client:users!client_id(id, full_name, avatar_url, phone, email),
        advocate:advocates!advocate_id(
          id, specializations, user:users!user_id(full_name, avatar_url)
        ),
        updates:case_updates(*, posted_by_user:users!posted_by(full_name, avatar_url)),
        documents(id, file_name, file_url, doc_type, created_at)
      `)
      .eq('id', req.params.id)
      .single();

    if (error || !caseData) return res.status(404).json({ error: 'Case not found' });
    res.json({ case: caseData });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch case' });
  }
});

// POST /api/cases — Create case
router.post('/', authenticate, authorize('client'), async (req, res) => {
  try {
    const { advocate_id, title, description, case_type, court_name, agreed_fee } = req.body;

    const { data, error } = await supabaseAdmin
      .from('cases')
      .insert({
        client_id: req.user.id,
        advocate_id,
        title,
        description,
        case_type,
        court_name,
        agreed_fee,
        status: 'open',
      })
      .select()
      .single();

    if (error) throw error;

    // Notify advocate
    const { data: advocate } = await supabaseAdmin
      .from('advocates').select('user_id').eq('id', advocate_id).single();

    if (advocate) {
      await supabaseAdmin.from('notifications').insert({
        user_id: advocate.user_id,
        type: 'case_update',
        title: 'New Case Assigned',
        body: `New case: ${title}`,
        data: { case_id: data.id },
      });
    }

    res.status(201).json({ case: data });
  } catch (err) {
    logger.error('Create case error:', err);
    res.status(500).json({ error: 'Failed to create case' });
  }
});

// POST /api/cases/:id/updates — Add case update
router.post('/:id/updates', authenticate, async (req, res) => {
  try {
    const { title, description, update_type, hearing_date, next_steps } = req.body;

    const { data, error } = await supabaseAdmin
      .from('case_updates')
      .insert({
        case_id: req.params.id,
        posted_by: req.user.id,
        title, description, update_type, hearing_date, next_steps,
      })
      .select()
      .single();

    if (error) throw error;

    // Get case participants for notification
    const { data: caseData } = await supabaseAdmin
      .from('cases')
      .select('client_id, advocate:advocates!advocate_id(user_id)')
      .eq('id', req.params.id)
      .single();

    if (caseData) {
      const notifyUserId = req.user.id === caseData.client_id 
        ? caseData.advocate?.user_id 
        : caseData.client_id;

      if (notifyUserId) {
        await supabaseAdmin.from('notifications').insert({
          user_id: notifyUserId,
          type: 'case_update',
          title: 'Case Update',
          body: title || description.substring(0, 50),
          data: { case_id: req.params.id },
        });
      }
    }

    res.status(201).json({ update: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add case update' });
  }
});

// PATCH /api/cases/:id/status
router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const { status } = req.body;
    const { data, error } = await supabaseAdmin
      .from('cases')
      .update({ status })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json({ case: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update case status' });
  }
});

module.exports = router;

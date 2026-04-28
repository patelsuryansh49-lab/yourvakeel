const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { supabaseAdmin } = require('../config/supabase');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../config/logger');

// GET /api/consultations
router.get('/', authenticate, async (req, res) => {
  try {
    const isAdvocate = req.user.role === 'advocate';
    const { status, page = 1, limit = 10 } = req.query;

    let query = supabaseAdmin.from('consultations').select(`
      *,
      client:users!client_id(id, full_name, avatar_url),
      advocate:advocates!advocate_id(id, user:users!user_id(full_name, avatar_url))
    `, { count: 'exact' });

    if (isAdvocate) {
      const { data: advocate } = await supabaseAdmin
        .from('advocates').select('id').eq('user_id', req.user.id).single();
      if (advocate) query = query.eq('advocate_id', advocate.id);
    } else {
      query = query.eq('client_id', req.user.id);
    }

    if (status) query = query.eq('status', status);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    query = query.order('created_at', { ascending: false }).range(offset, offset + parseInt(limit) - 1);

    const { data, error, count } = await query;
    if (error) throw error;

    res.json({ consultations: data, total: count });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch consultations' });
  }
});

// POST /api/consultations — Create consultation/booking
router.post('/', authenticate, authorize('client'), async (req, res) => {
  try {
    const { advocate_id, type, scheduled_at, legal_issue_category, brief_description, flat_rate } = req.body;

    // Get advocate pricing
    const { data: advocate } = await supabaseAdmin
      .from('advocates')
      .select('id, chat_rate_per_min, audio_rate_per_min, video_rate_per_min, consultation_flat_rate, is_available, user_id')
      .eq('id', advocate_id)
      .eq('status', 'verified')
      .single();

    if (!advocate) return res.status(404).json({ error: 'Advocate not found' });
    if (!advocate.is_available && !scheduled_at) {
      return res.status(400).json({ error: 'Advocate is not available right now' });
    }

    const rateMap = {
      chat: advocate.chat_rate_per_min,
      audio: advocate.audio_rate_per_min,
      video: advocate.video_rate_per_min,
    };

  const meetingRoomId = `yourvakeel_${uuidv4().replace(/-/g, '').substring(0, 12)}`;

    const { data: consultation, error } = await supabaseAdmin
      .from('consultations')
      .insert({
        client_id: req.user.id,
        advocate_id,
        type,
        status: scheduled_at ? 'pending' : 'confirmed',
        scheduled_at: scheduled_at || null,
        rate_per_min: rateMap[type],
        flat_rate: flat_rate || advocate.consultation_flat_rate,
        legal_issue_category,
        brief_description,
        meeting_room_id: meetingRoomId,
      })
      .select()
      .single();

    if (error) throw error;

    // Notify advocate
    await supabaseAdmin.from('notifications').insert({
      user_id: advocate.user_id,
      type: 'booking',
      title: 'New Consultation Request',
      body: `${req.user.full_name} wants a ${type} consultation`,
      data: { consultation_id: consultation.id },
    });

    res.status(201).json({ consultation, room_id: meetingRoomId });
  } catch (err) {
    logger.error('Create consultation error:', err);
    res.status(500).json({ error: 'Failed to create consultation' });
  }
});

// PATCH /api/consultations/:id/start
router.patch('/:id/start', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('consultations')
      .update({ status: 'ongoing', started_at: new Date() })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json({ consultation: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start consultation' });
  }
});

// PATCH /api/consultations/:id/end
router.patch('/:id/end', authenticate, async (req, res) => {
  try {
    const { data: consultation } = await supabaseAdmin
      .from('consultations').select('*').eq('id', req.params.id).single();

    if (!consultation) return res.status(404).json({ error: 'Not found' });

    const endedAt = new Date();
    const durationMinutes = consultation.started_at
      ? Math.ceil((endedAt - new Date(consultation.started_at)) / 60000)
      : 0;

    const totalAmount = consultation.flat_rate ||
      (consultation.rate_per_min * durationMinutes);
    const platformCommission = totalAmount * 0.20;
    const advocateEarnings = totalAmount - platformCommission;

    const { data, error } = await supabaseAdmin
      .from('consultations')
      .update({
        status: 'completed',
        ended_at: endedAt,
        duration_minutes: durationMinutes,
        total_amount: totalAmount,
        platform_commission: platformCommission,
        advocate_earnings: advocateEarnings,
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    // Update advocate stats
    await supabaseAdmin.rpc('increment_advocate_stats', {
      p_advocate_id: consultation.advocate_id,
      p_earnings: advocateEarnings,
    });

    res.json({ consultation: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to end consultation' });
  }
});

// POST /api/consultations/:id/review
router.post('/:id/review', authenticate, authorize('client'), async (req, res) => {
  try {
    const { rating, review_text, expertise_rating, communication_rating, value_rating } = req.body;

    const { data: consultation } = await supabaseAdmin
      .from('consultations').select('*').eq('id', req.params.id).single();

    if (!consultation || consultation.client_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { data: review, error } = await supabaseAdmin
      .from('reviews')
      .insert({
        consultation_id: req.params.id,
        client_id: req.user.id,
        advocate_id: consultation.advocate_id,
        rating, review_text, expertise_rating, communication_rating, value_rating,
      })
      .select()
      .single();

    if (error) throw error;

    await supabaseAdmin.from('consultations')
      .update({ rating, review_text, reviewed_at: new Date() })
      .eq('id', req.params.id);

    res.status(201).json({ review });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

module.exports = router;

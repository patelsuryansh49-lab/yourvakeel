const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../config/logger');

// All admin routes require authentication + admin role
router.use(authenticate, authorize('admin'));

// GET /api/admin/stats — Platform analytics
router.get('/stats', async (req, res) => {
  try {
    const [users, advocates, consultations, payments, cases] = await Promise.all([
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('advocates').select('*', { count: 'exact', head: true }).eq('status', 'verified'),
      supabaseAdmin.from('consultations').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
      supabaseAdmin.from('payments').select('amount').eq('status', 'success'),
      supabaseAdmin.from('cases').select('*', { count: 'exact', head: true }),
    ]);

    const totalRevenue = payments.data?.reduce((sum, p) => sum + p.amount, 0) || 0;
    const platformRevenue = totalRevenue * 0.20;

    // Pending advocate verifications
    const { count: pendingAdvocates } = await supabaseAdmin
      .from('advocates').select('*', { count: 'exact', head: true }).eq('status', 'pending');

    // Monthly growth (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { count: newUsersMonth } = await supabaseAdmin
      .from('users').select('*', { count: 'exact', head: true })
      .gte('created_at', thirtyDaysAgo.toISOString());

    res.json({
      total_users: users.count,
      total_advocates: advocates.count,
      pending_advocates: pendingAdvocates,
      total_consultations: consultations.count,
      total_cases: cases.count,
      total_revenue: totalRevenue,
      platform_revenue: platformRevenue,
      new_users_this_month: newUsersMonth,
    });
  } catch (err) {
    logger.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    let query = supabaseAdmin.from('users')
      .select('id, email, phone, full_name, role, is_active, is_verified, wallet_balance, created_at', { count: 'exact' });

    if (role) query = query.eq('role', role);
    if (search) query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%`);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + parseInt(limit) - 1);

    if (error) throw error;
    res.json({ users: data, total: count });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// PATCH /api/admin/users/:id — Toggle user active status
router.patch('/users/:id', async (req, res) => {
  try {
    const { is_active } = req.body;
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ is_active })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json({ user: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// GET /api/admin/advocates/pending
router.get('/advocates/pending', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('advocates')
      .select(`
        *,
        user:users!user_id(id, full_name, email, phone, avatar_url, created_at),
        documents(id, file_name, file_url, doc_type)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) throw error;
    res.json({ advocates: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pending advocates' });
  }
});

// PATCH /api/admin/advocates/:id/verify
router.patch('/advocates/:id/verify', async (req, res) => {
  try {
    const { action, reason } = req.body; // action: 'approve' | 'reject'

    const updates = {
      status: action === 'approve' ? 'verified' : 'rejected',
      verified_by: req.user.id,
    };

    if (action === 'approve') {
      updates.verified_at = new Date();
    } else {
      updates.rejection_reason = reason;
    }

    const { data: advocate, error } = await supabaseAdmin
      .from('advocates')
      .update(updates)
      .eq('id', req.params.id)
      .select('*, user:users!user_id(id, email, full_name)')
      .single();

    if (error) throw error;

    // Notify advocate
    await supabaseAdmin.from('notifications').insert({
      user_id: advocate.user.id,
      type: 'system',
      title: action === 'approve' ? 'Profile Verified ✅' : 'Verification Rejected',
      body: action === 'approve'
        ? 'Your advocate profile has been verified. You can now receive consultations!'
        : `Your profile was rejected: ${reason}`,
      data: { advocate_id: req.params.id },
    });

    res.json({ advocate });
  } catch (err) {
    logger.error('Verify advocate error:', err);
    res.status(500).json({ error: 'Failed to process verification' });
  }
});

// GET /api/admin/transactions
router.get('/transactions', async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;

    let query = supabaseAdmin
      .from('payments')
      .select(`
        *,
        user:users!user_id(full_name, email)
      `, { count: 'exact' });

    if (status) query = query.eq('status', status);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + parseInt(limit) - 1);

    if (error) throw error;
    res.json({ transactions: data, total: count });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

module.exports = router;

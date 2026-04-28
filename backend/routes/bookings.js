// bookings.js
const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, async (req, res) => {
  try {
    const isAdvocate = req.user.role === 'advocate';
    let query = supabaseAdmin.from('bookings').select(`
      *,
      client:users!client_id(full_name, avatar_url, phone),
      advocate:advocates!advocate_id(id, user:users!user_id(full_name, avatar_url))
    `);

    if (isAdvocate) {
      const { data: advocate } = await supabaseAdmin.from('advocates').select('id').eq('user_id', req.user.id).single();
      if (advocate) query = query.eq('advocate_id', advocate.id);
    } else {
      query = query.eq('client_id', req.user.id);
    }

    const { status } = req.query;
    if (status) query = query.eq('status', status);

    const { data, error } = await query.order('scheduled_date', { ascending: true });
    if (error) throw error;
    res.json({ bookings: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { advocate_id, booking_type, scheduled_date, scheduled_time, duration_requested, amount, notes } = req.body;
    const { data, error } = await supabaseAdmin.from('bookings').insert({
      client_id: req.user.id, advocate_id, booking_type, scheduled_date,
      scheduled_time, duration_requested, amount, notes, status: 'pending',
    }).select().single();
    if (error) throw error;
    res.status(201).json({ booking: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const { status, cancellation_reason } = req.body;
    const { data, error } = await supabaseAdmin.from('bookings')
      .update({ status, cancellation_reason, cancelled_by: status === 'cancelled' ? req.user.id : null })
      .eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json({ booking: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update booking' });
  }
});

module.exports = router;

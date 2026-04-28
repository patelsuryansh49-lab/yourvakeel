// chat.js
const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');

// GET /api/chat/messages/:consultationId
router.get('/messages/:consultationId', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin.from('messages')
      .select('*, sender:users!sender_id(id, full_name, avatar_url)')
      .eq('consultation_id', req.params.consultationId)
      .order('created_at', { ascending: true });
    if (error) throw error;

    // Mark messages as read
    await supabaseAdmin.from('messages')
      .update({ is_read: true, read_at: new Date() })
      .eq('consultation_id', req.params.consultationId)
      .eq('receiver_id', req.user.id).eq('is_read', false);

    res.json({ messages: data });
  } catch (err) { res.status(500).json({ error: 'Failed to fetch messages' }); }
});

// GET /api/chat/conversations — List all conversations
router.get('/conversations', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin.from('consultations')
      .select(`
        id, type, status, created_at,
        client:users!client_id(id, full_name, avatar_url),
        advocate:advocates!advocate_id(id, user:users!user_id(id, full_name, avatar_url))
      `)
      .or(`client_id.eq.${req.user.id}`)
      .in('status', ['confirmed', 'ongoing', 'completed'])
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ conversations: data });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

module.exports = router;

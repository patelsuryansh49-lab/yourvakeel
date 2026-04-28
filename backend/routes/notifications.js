// notifications.js
const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin.from('notifications')
      .select('*').eq('user_id', req.user.id)
      .order('created_at', { ascending: false }).limit(30);
    if (error) throw error;
    const unreadCount = data.filter(n => !n.is_read).length;
    res.json({ notifications: data, unread_count: unreadCount });
  } catch (err) { res.status(500).json({ error: 'Failed to fetch notifications' }); }
});

router.patch('/read-all', authenticate, async (req, res) => {
  try {
    await supabaseAdmin.from('notifications')
      .update({ is_read: true, read_at: new Date() })
      .eq('user_id', req.user.id).eq('is_read', false);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) { res.status(500).json({ error: 'Failed to mark notifications' }); }
});

router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    await supabaseAdmin.from('notifications')
      .update({ is_read: true, read_at: new Date() })
      .eq('id', req.params.id).eq('user_id', req.user.id);
    res.json({ message: 'Notification marked as read' });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

module.exports = router;

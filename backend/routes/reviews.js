const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');

// Reviews
router.get('/advocate/:id', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin.from('reviews').select(`
      *, client:users!client_id(full_name, avatar_url)
    `).eq('advocate_id', req.params.id).eq('is_visible', true)
      .order('created_at', { ascending: false }).limit(20);
    if (error) throw error;
    res.json({ reviews: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

module.exports = router;

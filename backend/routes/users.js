// users.js
const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.get('/profile', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin.from('users')
      .select('id, email, phone, full_name, avatar_url, role, wallet_balance, city, state, created_at')
      .eq('id', req.user.id).single();
    if (error) throw error;
    res.json({ user: data });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.put('/profile', authenticate, async (req, res) => {
  try {
    const { full_name, city, state, preferred_language, fcm_token } = req.body;
    const updates = {};
    if (full_name) updates.full_name = full_name;
    if (city) updates.city = city;
    if (state) updates.state = state;
    if (preferred_language) updates.preferred_language = preferred_language;
    if (fcm_token) updates.fcm_token = fcm_token;

    const { data, error } = await supabaseAdmin.from('users')
      .update(updates).eq('id', req.user.id).select().single();
    if (error) throw error;
    res.json({ user: data });
  } catch (err) { res.status(500).json({ error: 'Failed to update profile' }); }
});

router.post('/avatar', authenticate, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const fileName = `avatars/${req.user.id}_${Date.now()}.${req.file.mimetype.split('/')[1]}`;
    const { error: uploadError } = await supabaseAdmin.storage
      .from(process.env.SUPABASE_STORAGE_BUCKET)
      .upload(fileName, req.file.buffer, { contentType: req.file.mimetype, upsert: true });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabaseAdmin.storage
      .from(process.env.SUPABASE_STORAGE_BUCKET).getPublicUrl(fileName);

    await supabaseAdmin.from('users').update({ avatar_url: publicUrl }).eq('id', req.user.id);
    res.json({ avatar_url: publicUrl });
  } catch (err) { res.status(500).json({ error: 'Avatar upload failed' }); }
});

module.exports = router;

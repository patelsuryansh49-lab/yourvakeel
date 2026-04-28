const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');
const { sendOTPEmail, sendOTPSMS } = require('../services/notification');
const logger = require('../config/logger');

// Generate tokens
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
  );
  return { accessToken, refreshToken };
};

// Generate 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// ============================================
// POST /api/auth/send-otp
// ============================================
router.post('/send-otp', async (req, res) => {
  try {
    const { email, phone } = req.body;
    if (!email && !phone) {
      return res.status(400).json({ error: 'Email or phone required' });
    }

    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    const otpHash = await bcrypt.hash(otp, 8);

    const identifier = email || phone;
    const field = email ? 'email' : 'phone';

    // Check if user exists
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id, email, phone, full_name')
      .eq(field, identifier)
      .single();

    if (existingUser) {
      // Update OTP
      await supabaseAdmin
        .from('users')
        .update({ otp_secret: otpHash, otp_expires_at: otpExpires })
        .eq('id', existingUser.id);
    } else {
      // Store OTP temporarily (user doesn't exist yet)
      // We use a temporary lookup via the identifier
      await supabaseAdmin.from('users').upsert({
        email: email || null,
        phone: phone || null,
        full_name: 'New User',
        role: 'client',
        otp_secret: otpHash,
        otp_expires_at: otpExpires,
      }, { onConflict: field });
    }

    // Send OTP
    if (email) {
      await sendOTPEmail(email, otp);
    } else {
      await sendOTPSMS(phone, otp);
    }

    res.json({ 
      message: 'OTP sent successfully',
      identifier: email || phone,
      // In dev mode, return OTP (remove in production)
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (err) {
    logger.error('Send OTP error:', err);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// ============================================
// POST /api/auth/verify-otp
// ============================================
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, phone, otp, full_name, role } = req.body;
    
    const field = email ? 'email' : 'phone';
    const identifier = email || phone;

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq(field, identifier)
      .single();

    if (error || !user) {
      return res.status(400).json({ error: 'User not found' });
    }

    if (!user.otp_secret || !user.otp_expires_at) {
      return res.status(400).json({ error: 'No OTP found, please request a new one' });
    }

    if (new Date() > new Date(user.otp_expires_at)) {
      return res.status(400).json({ error: 'OTP expired' });
    }

    const isValidOTP = await bcrypt.compare(otp, user.otp_secret);
    if (!isValidOTP) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // Update user - clear OTP, set verified
    const updates = {
      is_verified: true,
      otp_secret: null,
      otp_expires_at: null,
      last_login: new Date(),
    };

    if (full_name && user.full_name === 'New User') {
      updates.full_name = full_name;
    }
    if (role && ['client', 'advocate'].includes(role)) {
      updates.role = role;
    }

    const { data: updatedUser } = await supabaseAdmin
      .from('users')
      .update(updates)
      .eq('id', user.id)
      .select('id, email, phone, full_name, role, avatar_url, wallet_balance, is_verified')
      .single();

    // If new advocate, create advocate profile
    if (role === 'advocate' || user.role === 'advocate') {
      const { data: existingAdvocate } = await supabaseAdmin
        .from('advocates')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!existingAdvocate) {
        await supabaseAdmin.from('advocates').insert({ user_id: user.id });
      }
    }

    // Welcome wallet credit for new users
    if (user.full_name === 'New User' && role === 'client') {
      const welcomeCredit = 50;
      await supabaseAdmin.from('wallet_transactions').insert({
        user_id: user.id,
        amount: welcomeCredit,
        type: 'credit',
        balance_after: welcomeCredit,
        description: 'Welcome bonus',
        reference_type: 'welcome',
      });
    }

    const { accessToken, refreshToken } = generateTokens(updatedUser);

    // Fetch advocate data if applicable
    let advocateData = null;
    if (updatedUser.role === 'advocate') {
      const { data } = await supabaseAdmin
        .from('advocates')
        .select('id, status, profile_complete')
        .eq('user_id', updatedUser.id)
        .single();
      advocateData = data;
    }

    res.json({
      message: 'Login successful',
      user: updatedUser,
      advocate: advocateData,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    logger.error('Verify OTP error:', err);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// ============================================
// POST /api/auth/refresh
// ============================================
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    
    const { data: user } = await supabaseAdmin
      .from('users')
      .select('id, email, role, is_active')
      .eq('id', decoded.id)
      .single();

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const tokens = generateTokens(user);
    res.json(tokens);
  } catch (err) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// ============================================
// GET /api/auth/me
// ============================================
router.get('/me', authenticate, async (req, res) => {
  try {
    const { data: user } = await supabaseAdmin
      .from('users')
      .select('id, email, phone, full_name, role, avatar_url, wallet_balance, is_verified, city, state, created_at')
      .eq('id', req.user.id)
      .single();

    let advocateProfile = null;
    if (user.role === 'advocate') {
      const { data } = await supabaseAdmin
        .from('advocates')
        .select('*')
        .eq('user_id', user.id)
        .single();
      advocateProfile = data;
    }

    res.json({ user, advocate: advocateProfile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ============================================
// POST /api/auth/logout
// ============================================
router.post('/logout', authenticate, (req, res) => {
  // Stateless JWT - client should delete tokens
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;

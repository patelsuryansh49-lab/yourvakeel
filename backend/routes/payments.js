const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');
const { getIO } = require('../config/socket');
const logger = require('../config/logger');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const PLATFORM_COMMISSION = parseFloat(process.env.PLATFORM_COMMISSION || 20) / 100;

// ============================================
// POST /api/payments/create-order
// ============================================
router.post('/create-order', authenticate, async (req, res) => {
  try {
    const { amount, payment_type, consultation_id, booking_id, case_id } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid amount required' });
    }

    const amountInPaise = Math.round(amount * 100);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
      notes: {
        user_id: req.user.id,
        payment_type,
        consultation_id: consultation_id || '',
        booking_id: booking_id || '',
        case_id: case_id || '',
      },
    });

    // Store pending payment
    const { data: payment } = await supabaseAdmin
      .from('payments')
      .insert({
        user_id: req.user.id,
        payment_type,
        status: 'pending',
        razorpay_order_id: order.id,
        amount,
        currency: 'INR',
        consultation_id: consultation_id || null,
        booking_id: booking_id || null,
        case_id: case_id || null,
      })
      .select()
      .single();

    res.json({
      order_id: order.id,
      amount: amountInPaise,
      currency: 'INR',
      key: process.env.RAZORPAY_KEY_ID,
      payment_id: payment.id,
    });
  } catch (err) {
    logger.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to create payment order' });
  }
});

// ============================================
// POST /api/payments/verify — Verify Razorpay payment
// ============================================
router.post('/verify', authenticate, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      payment_db_id,
    } = req.body;

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      await supabaseAdmin
        .from('payments')
        .update({ status: 'failed', failure_reason: 'Signature mismatch' })
        .eq('id', payment_db_id);

      return res.status(400).json({ error: 'Payment verification failed' });
    }

    // Fetch payment details from DB
    const { data: payment } = await supabaseAdmin
      .from('payments')
      .select('*')
      .eq('id', payment_db_id)
      .single();

    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    const platformFee = payment.amount * PLATFORM_COMMISSION;
    const advocateAmount = payment.amount - platformFee;

    // Update payment as successful
    await supabaseAdmin.from('payments').update({
      status: 'success',
      razorpay_payment_id,
      razorpay_signature,
      platform_fee: platformFee,
      advocate_amount: advocateAmount,
    }).eq('id', payment_db_id);

    // Handle post-payment actions
    if (payment.consultation_id) {
      await supabaseAdmin
        .from('consultations')
        .update({ status: 'confirmed' })
        .eq('id', payment.consultation_id);

      // Credit advocate earnings
      const { data: consultation } = await supabaseAdmin
        .from('consultations')
        .select('advocate_id')
        .eq('id', payment.consultation_id)
        .single();

      if (consultation) {
        await supabaseAdmin.from('advocates').update({
          total_earnings: supabaseAdmin.rpc('increment_earnings', { 
            advocate_id: consultation.advocate_id, 
            amount: advocateAmount 
          }),
        }).eq('id', consultation.advocate_id);

        // Payment update with advocate
        await supabaseAdmin.from('payments')
          .update({ advocate_id: consultation.advocate_id })
          .eq('id', payment_db_id);
      }
    }

    if (payment.booking_id) {
      await supabaseAdmin
        .from('bookings')
        .update({ status: 'confirmed', is_paid: true })
        .eq('id', payment.booking_id);
    }

    // Send socket notification
    try {
      const io = getIO();
      io.to(`user:${req.user.id}`).emit('payment:success', {
        amount: payment.amount,
        payment_type: payment.payment_type,
      });
    } catch (e) { /* socket may not be available */ }

    // Create notification
    await supabaseAdmin.from('notifications').insert({
      user_id: req.user.id,
      type: 'payment',
      title: 'Payment Successful',
      body: `Payment of ₹${payment.amount} confirmed`,
      data: { payment_id: payment_db_id, amount: payment.amount },
    });

    res.json({ 
      message: 'Payment verified successfully',
      payment: { id: payment_db_id, amount: payment.amount, status: 'success' }
    });
  } catch (err) {
    logger.error('Verify payment error:', err);
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

// ============================================
// POST /api/payments/wallet/topup
// ============================================
router.post('/wallet/topup', authenticate, async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount < 100) {
      return res.status(400).json({ error: 'Minimum top-up amount is ₹100' });
    }

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: `wallet_${Date.now()}`,
    });

    await supabaseAdmin.from('payments').insert({
      user_id: req.user.id,
      payment_type: 'wallet_topup',
      status: 'pending',
      razorpay_order_id: order.id,
      amount,
    });

    res.json({
      order_id: order.id,
      amount: Math.round(amount * 100),
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to initiate wallet top-up' });
  }
});

// ============================================
// POST /api/payments/wallet/verify — Verify wallet top-up
// ============================================
router.post('/wallet/verify', authenticate, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body).digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const { data: payment } = await supabaseAdmin
      .from('payments')
      .select('*')
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('user_id', req.user.id)
      .single();

    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    // Update payment
    await supabaseAdmin.from('payments').update({
      status: 'success',
      razorpay_payment_id,
      razorpay_signature,
    }).eq('id', payment.id);

    // Credit wallet
    const { data: user } = await supabaseAdmin
      .from('users')
      .select('wallet_balance')
      .eq('id', req.user.id)
      .single();

    await supabaseAdmin.from('wallet_transactions').insert({
      user_id: req.user.id,
      amount: payment.amount,
      type: 'credit',
      balance_after: (user.wallet_balance || 0) + payment.amount,
      description: 'Wallet top-up via Razorpay',
      reference_id: payment.id,
      reference_type: 'payment',
    });

    res.json({ 
      message: 'Wallet credited successfully',
      amount: payment.amount,
      new_balance: (user.wallet_balance || 0) + payment.amount,
    });
  } catch (err) {
    res.status(500).json({ error: 'Wallet verification failed' });
  }
});

// ============================================
// GET /api/payments/history
// ============================================
router.get('/history', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;

    let query = supabaseAdmin
      .from('payments')
      .select('*', { count: 'exact' })
      .eq('user_id', req.user.id)
      .eq('status', 'success')
      .order('created_at', { ascending: false });

    if (type) query = query.eq('payment_type', type);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    query = query.range(offset, offset + parseInt(limit) - 1);

    const { data, error, count } = await query;
    if (error) throw error;

    res.json({ payments: data, total: count, page: parseInt(page) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch payment history' });
  }
});

module.exports = router;

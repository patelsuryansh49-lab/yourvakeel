const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');

router.get('/balance', authenticate, async (req, res) => {
  try {
    const { data } = await supabaseAdmin.from('users')
      .select('wallet_balance').eq('id', req.user.id).single();
    res.json({ balance: data?.wallet_balance || 0 });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.get('/transactions', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { data, error, count } = await supabaseAdmin.from('wallet_transactions')
      .select('*', { count: 'exact' }).eq('user_id', req.user.id)
      .order('created_at', { ascending: false }).range(offset, offset + parseInt(limit) - 1);
    if (error) throw error;
    res.json({ transactions: data, total: count });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

// Debit wallet for consultation
router.post('/debit', authenticate, async (req, res) => {
  try {
    const { amount, description, reference_id, reference_type } = req.body;
    const { data: user } = await supabaseAdmin.from('users')
      .select('wallet_balance').eq('id', req.user.id).single();

    if (!user || user.wallet_balance < amount) {
      return res.status(400).json({ error: 'Insufficient wallet balance' });
    }

    await supabaseAdmin.from('wallet_transactions').insert({
      user_id: req.user.id, amount, type: 'debit',
      balance_after: user.wallet_balance - amount,
      description, reference_id, reference_type,
    });

    res.json({ message: 'Debited', new_balance: user.wallet_balance - amount });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

module.exports = router;

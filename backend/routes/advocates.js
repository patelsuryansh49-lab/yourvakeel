const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../config/logger');

// ============================================
// GET /api/advocates — Search/List advocates
// ============================================
router.get('/', async (req, res) => {
  try {
    const {
      specialization,
      city,
      state,
      min_rating,
      max_rate,
      min_experience,
      type, // chat, audio, video
      search,
      page = 1,
      limit = 12,
      sort = 'rating', // rating, experience, price_low, price_high
    } = req.query;

    let query = supabaseAdmin
      .from('advocates')
      .select(`
        *,
        user:users!user_id(id, full_name, avatar_url, city, state)
      `, { count: 'exact' })
      .eq('status', 'verified');

    // Filters
    if (specialization) {
      query = query.contains('specializations', [specialization]);
    }
    if (city) {
      query = query.ilike('city', `%${city}%`);
    }
    if (state) {
      query = query.ilike('state', `%${state}%`);
    }
    if (min_rating) {
      query = query.gte('rating_average', parseFloat(min_rating));
    }
    if (min_experience) {
      query = query.gte('experience_years', parseInt(min_experience));
    }
    if (max_rate) {
      query = query.lte('consultation_flat_rate', parseFloat(max_rate));
    }
    if (search) {
      query = query.or(`user.full_name.ilike.%${search}%,bio.ilike.%${search}%`);
    }

    // Sorting
    switch (sort) {
      case 'rating':
        query = query.order('rating_average', { ascending: false });
        break;
      case 'experience':
        query = query.order('experience_years', { ascending: false });
        break;
      case 'price_low':
        query = query.order('consultation_flat_rate', { ascending: true });
        break;
      case 'price_high':
        query = query.order('consultation_flat_rate', { ascending: false });
        break;
      case 'consultations':
        query = query.order('total_consultations', { ascending: false });
        break;
      default:
        query = query.order('featured', { ascending: false })
                     .order('rating_average', { ascending: false });
    }

    // Pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);
    query = query.range(offset, offset + parseInt(limit) - 1);

    const { data, error, count } = await query;
    if (error) throw error;

    res.json({
      advocates: data,
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / parseInt(limit)),
    });
  } catch (err) {
    logger.error('List advocates error:', err);
    res.status(500).json({ error: 'Failed to fetch advocates' });
  }
});

// ============================================
// GET /api/advocates/:id — Advocate profile
// ============================================
router.get('/:id', async (req, res) => {
  try {
    const { data: advocate, error } = await supabaseAdmin
      .from('advocates')
      .select(`
        *,
        user:users!user_id(id, full_name, avatar_url, city, state, created_at)
      `)
      .eq('id', req.params.id)
      .eq('status', 'verified')
      .single();

    if (error || !advocate) {
      return res.status(404).json({ error: 'Advocate not found' });
    }

    // Fetch recent reviews
    const { data: reviews } = await supabaseAdmin
      .from('reviews')
      .select(`
        id, rating, review_text, expertise_rating, communication_rating, value_rating, created_at,
        client:users!client_id(full_name, avatar_url),
        consultation:consultations!consultation_id(type)
      `)
      .eq('advocate_id', req.params.id)
      .eq('is_visible', true)
      .order('created_at', { ascending: false })
      .limit(5);

    // Available slots today/tomorrow
    const today = new Date().toISOString().split('T')[0];
    const { data: slots } = await supabaseAdmin
      .from('availability_slots')
      .select('id, date, start_time, end_time, is_booked')
      .eq('advocate_id', req.params.id)
      .eq('is_booked', false)
      .gte('date', today)
      .order('date')
      .order('start_time')
      .limit(10);

    res.json({ advocate, reviews, available_slots: slots });
  } catch (err) {
    logger.error('Get advocate error:', err);
    res.status(500).json({ error: 'Failed to fetch advocate' });
  }
});

// ============================================
// PUT /api/advocates/profile — Update own profile
// ============================================
router.put('/profile', authenticate, authorize('advocate'), async (req, res) => {
  try {
    const {
      bio, specializations, experience_years, courts_practiced,
      languages_spoken, education, city, state, high_court,
      chat_rate_per_min, audio_rate_per_min, video_rate_per_min,
      consultation_flat_rate, case_hire_starting_fee,
      available_from, available_to, available_days,
    } = req.body;

    const { data: advocate, error: fetchError } = await supabaseAdmin
      .from('advocates')
      .select('id')
      .eq('user_id', req.user.id)
      .single();

    if (!advocate) return res.status(404).json({ error: 'Advocate profile not found' });

    const updates = {};
    const fields = { bio, specializations, experience_years, courts_practiced, 
      languages_spoken, education, city, state, high_court,
      chat_rate_per_min, audio_rate_per_min, video_rate_per_min,
      consultation_flat_rate, case_hire_starting_fee,
      available_from, available_to, available_days };

    Object.entries(fields).forEach(([key, val]) => {
      if (val !== undefined) updates[key] = val;
    });

    // Check profile completeness
    const requiredFields = ['bio', 'specializations', 'experience_years', 'city'];
    const isComplete = requiredFields.every(f => updates[f] || advocate[f]);
    updates.profile_complete = isComplete;

    const { data, error } = await supabaseAdmin
      .from('advocates')
      .update(updates)
      .eq('id', advocate.id)
      .select()
      .single();

    if (error) throw error;
    res.json({ advocate: data });
  } catch (err) {
    logger.error('Update advocate profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// ============================================
// PATCH /api/advocates/availability — Toggle availability
// ============================================
router.patch('/availability', authenticate, authorize('advocate'), async (req, res) => {
  try {
    const { is_available } = req.body;

    const { data, error } = await supabaseAdmin
      .from('advocates')
      .update({ is_available })
      .eq('user_id', req.user.id)
      .select('id, is_available, is_online')
      .single();

    if (error) throw error;
    res.json({ advocate: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update availability' });
  }
});

// ============================================
// POST /api/advocates/slots — Create availability slots
// ============================================
router.post('/slots', authenticate, authorize('advocate'), async (req, res) => {
  try {
    const { slots } = req.body; // [{ date, start_time, end_time }]

    const { data: advocate } = await supabaseAdmin
      .from('advocates')
      .select('id')
      .eq('user_id', req.user.id)
      .single();

    if (!advocate) return res.status(404).json({ error: 'Advocate not found' });

    const slotsToInsert = slots.map(s => ({
      advocate_id: advocate.id,
      date: s.date,
      start_time: s.start_time,
      end_time: s.end_time,
    }));

    const { data, error } = await supabaseAdmin
      .from('availability_slots')
      .upsert(slotsToInsert, { onConflict: 'advocate_id,date,start_time', ignoreDuplicates: true })
      .select();

    if (error) throw error;
    res.json({ slots: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create slots' });
  }
});

// ============================================
// GET /api/advocates/dashboard/stats — Advocate dashboard
// ============================================
router.get('/dashboard/stats', authenticate, authorize('advocate'), async (req, res) => {
  try {
    const { data: advocate } = await supabaseAdmin
      .from('advocates')
      .select('id, total_earnings, total_consultations, total_cases, rating_average, rating_count, is_available')
      .eq('user_id', req.user.id)
      .single();

    if (!advocate) return res.status(404).json({ error: 'Profile not found' });

    // This month's earnings
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { data: monthlyPayments } = await supabaseAdmin
      .from('payments')
      .select('advocate_amount')
      .eq('advocate_id', advocate.id)
      .eq('status', 'success')
      .gte('created_at', startOfMonth.toISOString());

    const monthlyEarnings = monthlyPayments?.reduce((sum, p) => sum + (p.advocate_amount || 0), 0) || 0;

    // Recent consultations
    const { data: recentConsultations } = await supabaseAdmin
      .from('consultations')
      .select(`
        id, type, status, scheduled_at, duration_minutes, total_amount, rating,
        client:users!client_id(full_name, avatar_url)
      `)
      .eq('advocate_id', advocate.id)
      .order('created_at', { ascending: false })
      .limit(5);

    // Pending bookings
    const { data: pendingBookings, count: pendingCount } = await supabaseAdmin
      .from('bookings')
      .select('*', { count: 'exact' })
      .eq('advocate_id', advocate.id)
      .eq('status', 'pending');

    // Active cases
    const { count: activeCases } = await supabaseAdmin
      .from('cases')
      .select('*', { count: 'exact' })
      .eq('advocate_id', advocate.id)
      .in('status', ['open', 'in_progress']);

    res.json({
      stats: {
        total_earnings: advocate.total_earnings,
        monthly_earnings: monthlyEarnings,
        total_consultations: advocate.total_consultations,
        total_cases: advocate.total_cases,
        rating: advocate.rating_average,
        rating_count: advocate.rating_count,
        pending_bookings: pendingCount,
        active_cases: activeCases,
        is_available: advocate.is_available,
      },
      recent_consultations: recentConsultations,
      pending_bookings: pendingBookings,
    });
  } catch (err) {
    logger.error('Dashboard stats error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

// ============================================
// GET /api/advocates/featured — Featured advocates
// ============================================
router.get('/featured/list', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('advocates')
      .select(`
        id, bio, specializations, experience_years, rating_average, rating_count,
        consultation_flat_rate, chat_rate_per_min, is_available, is_online, city,
        user:users!user_id(id, full_name, avatar_url)
      `)
      .eq('status', 'verified')
      .or('featured.eq.true,rating_average.gte.4.5')
      .order('featured', { ascending: false })
      .order('rating_average', { ascending: false })
      .limit(8);

    if (error) throw error;
    res.json({ advocates: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch featured advocates' });
  }
});

module.exports = router;

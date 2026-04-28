-- ============================================
-- yourvakeel - Complete Database Schema
-- Supabase PostgreSQL
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- ENUMS
-- ============================================

CREATE TYPE user_role AS ENUM ('client', 'advocate', 'admin');
CREATE TYPE advocate_status AS ENUM ('pending', 'verified', 'rejected', 'suspended');
CREATE TYPE consultation_type AS ENUM ('chat', 'audio', 'video');
CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'no_show');
CREATE TYPE case_status AS ENUM ('open', 'in_progress', 'on_hold', 'closed', 'won', 'lost');
CREATE TYPE payment_status AS ENUM ('pending', 'success', 'failed', 'refunded');
CREATE TYPE payment_type AS ENUM ('consultation', 'case_hire', 'wallet_topup', 'withdrawal');
CREATE TYPE message_type AS ENUM ('text', 'image', 'document', 'system');
CREATE TYPE notification_type AS ENUM ('booking', 'payment', 'case_update', 'chat', 'system', 'review');
CREATE TYPE document_type AS ENUM ('bar_council_id', 'degree_certificate', 'case_document', 'evidence', 'contract');

-- ============================================
-- USERS TABLE
-- ============================================

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE,
  full_name VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'client',
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  wallet_balance DECIMAL(12, 2) DEFAULT 0.00,
  preferred_language VARCHAR(10) DEFAULT 'en',
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100) DEFAULT 'India',
  pincode VARCHAR(10),
  otp_secret VARCHAR(255),
  otp_expires_at TIMESTAMPTZ,
  last_login TIMESTAMPTZ,
  fcm_token TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ADVOCATES TABLE
-- ============================================

CREATE TABLE advocates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bar_council_number VARCHAR(100) UNIQUE,
  enrollment_number VARCHAR(100),
  status advocate_status DEFAULT 'pending',
  
  -- Professional Info
  specializations TEXT[] DEFAULT '{}',
  experience_years INTEGER DEFAULT 0,
  courts_practiced TEXT[] DEFAULT '{}',
  languages_spoken TEXT[] DEFAULT '{"Hindi", "English"}',
  education TEXT,
  bio TEXT,
  
  -- Location
  city VARCHAR(100),
  state VARCHAR(100),
  high_court VARCHAR(255),
  
  -- Pricing
  chat_rate_per_min DECIMAL(8, 2) DEFAULT 0,
  audio_rate_per_min DECIMAL(8, 2) DEFAULT 0,
  video_rate_per_min DECIMAL(8, 2) DEFAULT 0,
  consultation_flat_rate DECIMAL(8, 2) DEFAULT 0,
  case_hire_starting_fee DECIMAL(10, 2) DEFAULT 0,
  
  -- Stats
  total_consultations INTEGER DEFAULT 0,
  total_cases INTEGER DEFAULT 0,
  rating_average DECIMAL(3, 2) DEFAULT 0.00,
  rating_count INTEGER DEFAULT 0,
  total_earnings DECIMAL(12, 2) DEFAULT 0.00,
  platform_commission_rate DECIMAL(5, 2) DEFAULT 20.00,
  
  -- Availability
  is_available BOOLEAN DEFAULT FALSE,
  is_online BOOLEAN DEFAULT FALSE,
  available_from TIME,
  available_to TIME,
  available_days INTEGER[] DEFAULT '{1,2,3,4,5}', -- 0=Sun, 6=Sat
  
  -- Verification
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES users(id),
  rejection_reason TEXT,
  
  -- Profile completion
  profile_complete BOOLEAN DEFAULT FALSE,
  featured BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id)
);

-- ============================================
-- DOCUMENTS TABLE
-- ============================================

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  advocate_id UUID REFERENCES advocates(id) ON DELETE SET NULL,
  case_id UUID, -- FK added after cases table
  
  doc_type document_type NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  mime_type VARCHAR(100),
  
  -- AI Analysis
  ai_summary TEXT,
  ai_analyzed_at TIMESTAMPTZ,
  key_points JSONB DEFAULT '[]',
  
  is_private BOOLEAN DEFAULT TRUE,
  uploaded_by UUID REFERENCES users(id),
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CONSULTATIONS TABLE
-- ============================================

CREATE TABLE consultations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES users(id),
  advocate_id UUID NOT NULL REFERENCES advocates(id),
  
  type consultation_type NOT NULL DEFAULT 'chat',
  status booking_status DEFAULT 'pending',
  
  -- Scheduling
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration_minutes INTEGER DEFAULT 0,
  
  -- Pricing & Payment
  rate_per_min DECIMAL(8, 2),
  flat_rate DECIMAL(8, 2),
  total_amount DECIMAL(10, 2),
  platform_commission DECIMAL(10, 2),
  advocate_earnings DECIMAL(10, 2),
  
  -- Meeting
  meeting_room_id VARCHAR(255),
  meeting_link TEXT,
  
  -- Notes
  client_notes TEXT,
  advocate_notes TEXT,
  legal_issue_category VARCHAR(100),
  brief_description TEXT,
  
  -- Rating
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  reviewed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CASES TABLE
-- ============================================

CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES users(id),
  advocate_id UUID NOT NULL REFERENCES advocates(id),
  
  title VARCHAR(500) NOT NULL,
  description TEXT,
  case_type VARCHAR(100), -- criminal, civil, family, etc.
  case_number VARCHAR(255), -- court case number
  court_name VARCHAR(255),
  status case_status DEFAULT 'open',
  
  -- Timeline
  filing_date DATE,
  next_hearing_date DATE,
  
  -- Financials
  agreed_fee DECIMAL(12, 2),
  paid_amount DECIMAL(12, 2) DEFAULT 0,
  
  -- Priority
  is_urgent BOOLEAN DEFAULT FALSE,
  priority INTEGER DEFAULT 3, -- 1=critical, 5=low
  
  -- AI Analysis
  ai_summary TEXT,
  ai_strategy TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add FK for documents.case_id
ALTER TABLE documents ADD CONSTRAINT fk_documents_case 
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE SET NULL;

-- ============================================
-- CASE UPDATES TABLE
-- ============================================

CREATE TABLE case_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  posted_by UUID NOT NULL REFERENCES users(id),
  
  title VARCHAR(255),
  description TEXT NOT NULL,
  update_type VARCHAR(50), -- hearing, filing, document, note
  hearing_date DATE,
  next_steps TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- BOOKINGS TABLE
-- ============================================

CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES users(id),
  advocate_id UUID NOT NULL REFERENCES advocates(id),
  consultation_id UUID REFERENCES consultations(id),
  
  booking_type consultation_type NOT NULL,
  status booking_status DEFAULT 'pending',
  
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  duration_requested INTEGER DEFAULT 30, -- minutes
  
  amount DECIMAL(10, 2) NOT NULL,
  is_paid BOOLEAN DEFAULT FALSE,
  
  notes TEXT,
  cancellation_reason TEXT,
  cancelled_by UUID REFERENCES users(id),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- PAYMENTS TABLE
-- ============================================

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  
  payment_type payment_type NOT NULL,
  status payment_status DEFAULT 'pending',
  
  -- Razorpay
  razorpay_order_id VARCHAR(255),
  razorpay_payment_id VARCHAR(255),
  razorpay_signature VARCHAR(500),
  
  amount DECIMAL(12, 2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',
  
  -- References
  consultation_id UUID REFERENCES consultations(id),
  case_id UUID REFERENCES cases(id),
  booking_id UUID REFERENCES bookings(id),
  
  -- Payout
  advocate_id UUID REFERENCES advocates(id),
  platform_fee DECIMAL(10, 2) DEFAULT 0,
  advocate_amount DECIMAL(10, 2) DEFAULT 0,
  
  metadata JSONB DEFAULT '{}',
  failure_reason TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- WALLET TRANSACTIONS TABLE
-- ============================================

CREATE TABLE wallet_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  
  amount DECIMAL(12, 2) NOT NULL,
  type VARCHAR(20) NOT NULL, -- credit / debit
  balance_after DECIMAL(12, 2) NOT NULL,
  
  description TEXT,
  reference_id UUID, -- payment_id, consultation_id etc.
  reference_type VARCHAR(50),
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- MESSAGES TABLE (Chat)
-- ============================================

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultation_id UUID REFERENCES consultations(id) ON DELETE CASCADE,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
  
  sender_id UUID NOT NULL REFERENCES users(id),
  receiver_id UUID NOT NULL REFERENCES users(id),
  
  message_type message_type DEFAULT 'text',
  content TEXT,
  file_url TEXT,
  file_name VARCHAR(255),
  
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  is_ai_message BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AI CHAT SESSIONS TABLE
-- ============================================

CREATE TABLE ai_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  
  session_messages JSONB DEFAULT '[]',
  legal_category VARCHAR(100),
  summary TEXT,
  
  -- Routing
  was_escalated BOOLEAN DEFAULT FALSE,
  escalated_to UUID REFERENCES advocates(id),
  escalated_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- REVIEWS TABLE
-- ============================================

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultation_id UUID NOT NULL REFERENCES consultations(id),
  client_id UUID NOT NULL REFERENCES users(id),
  advocate_id UUID NOT NULL REFERENCES advocates(id),
  
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  
  -- Ratings breakdown
  expertise_rating INTEGER CHECK (expertise_rating >= 1 AND expertise_rating <= 5),
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
  value_rating INTEGER CHECK (value_rating >= 1 AND value_rating <= 5),
  
  is_visible BOOLEAN DEFAULT TRUE,
  advocate_reply TEXT,
  replied_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(consultation_id, client_id)
);

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  type notification_type NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  
  data JSONB DEFAULT '{}',
  
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ADVOCATE AVAILABILITY SLOTS
-- ============================================

CREATE TABLE availability_slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  advocate_id UUID NOT NULL REFERENCES advocates(id) ON DELETE CASCADE,
  
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  
  is_booked BOOLEAN DEFAULT FALSE,
  booking_id UUID REFERENCES bookings(id),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(advocate_id, date, start_time)
);

-- ============================================
-- PLATFORM SETTINGS
-- ============================================

CREATE TABLE platform_settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default settings
INSERT INTO platform_settings VALUES
  ('platform_commission', '20', 'Platform commission percentage'),
  ('min_consultation_duration', '5', 'Minimum consultation duration in minutes'),
  ('max_consultation_duration', '120', 'Maximum consultation duration in minutes'),
  ('referral_bonus', '100', 'Referral bonus in INR'),
  ('welcome_wallet_credit', '50', 'Welcome wallet credit for new users in INR');

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_advocates_user_id ON advocates(user_id);
CREATE INDEX idx_advocates_status ON advocates(status);
CREATE INDEX idx_advocates_specializations ON advocates USING GIN(specializations);
CREATE INDEX idx_advocates_rating ON advocates(rating_average DESC);
CREATE INDEX idx_advocates_available ON advocates(is_available, is_online);
CREATE INDEX idx_consultations_client ON consultations(client_id);
CREATE INDEX idx_consultations_advocate ON consultations(advocate_id);
CREATE INDEX idx_consultations_status ON consultations(status);
CREATE INDEX idx_cases_client ON cases(client_id);
CREATE INDEX idx_cases_advocate ON cases(advocate_id);
CREATE INDEX idx_messages_consultation ON messages(consultation_id);
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_created ON messages(created_at DESC);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_payments_user ON payments(user_id);
CREATE INDEX idx_bookings_advocate_date ON bookings(advocate_id, scheduled_date);

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_advocates_updated_at BEFORE UPDATE ON advocates FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_consultations_updated_at BEFORE UPDATE ON consultations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_cases_updated_at BEFORE UPDATE ON cases FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_bookings_updated_at BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-update advocate rating when review is added
CREATE OR REPLACE FUNCTION update_advocate_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE advocates SET
    rating_average = (
      SELECT ROUND(AVG(rating)::numeric, 2)
      FROM reviews WHERE advocate_id = NEW.advocate_id AND is_visible = TRUE
    ),
    rating_count = (
      SELECT COUNT(*) FROM reviews WHERE advocate_id = NEW.advocate_id AND is_visible = TRUE
    )
  WHERE id = NEW.advocate_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_update_rating AFTER INSERT OR UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_advocate_rating();

-- Wallet transaction trigger
CREATE OR REPLACE FUNCTION handle_wallet_transaction()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'credit' THEN
    UPDATE users SET wallet_balance = wallet_balance + NEW.amount WHERE id = NEW.user_id;
  ELSIF NEW.type = 'debit' THEN
    UPDATE users SET wallet_balance = wallet_balance - NEW.amount WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_wallet_transaction AFTER INSERT ON wallet_transactions
  FOR EACH ROW EXECUTE FUNCTION handle_wallet_transaction();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE advocates ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Users can see their own data
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid()::text = id::text);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid()::text = id::text);

-- Advocates are publicly viewable when verified
CREATE POLICY "Verified advocates are public" ON advocates FOR SELECT USING (status = 'verified');
CREATE POLICY "Advocates manage own profile" ON advocates FOR ALL USING (
  user_id = (SELECT id FROM users WHERE id::text = auth.uid()::text)
);

-- Consultations visible to participants
CREATE POLICY "Consultation participants access" ON consultations FOR ALL USING (
  client_id::text = auth.uid()::text OR
  advocate_id IN (SELECT id FROM advocates WHERE user_id::text = auth.uid()::text)
);

-- Messages visible to participants
CREATE POLICY "Message participants access" ON messages FOR ALL USING (
  sender_id::text = auth.uid()::text OR receiver_id::text = auth.uid()::text
);

-- Notifications only for owner
CREATE POLICY "Own notifications" ON notifications FOR ALL USING (user_id::text = auth.uid()::text);

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Scale, Shield, ChevronRight, ArrowLeft, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { authAPI } from '../utils/api'
import { useAuthStore, useLanguageStore } from '../store'
import { LANGUAGE_OPTIONS, pickText } from '../utils/i18n'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const { language, setLanguage } = useLanguageStore()
  const t = (english, hindi) => pickText(language, english, hindi)

  const roles = [
    { value: 'client', label: t('Client', 'क्लाइंट'), desc: t('Seek legal advice and hire advocates', 'कानूनी सलाह लें और वकील नियुक्त करें'), icon: '👤' },
    { value: 'advocate', label: t('Advocate', 'वकील'), desc: t('Offer legal services and consultations', 'कानूनी सेवाएं और परामर्श दें'), icon: '⚖️' },
  ]

  const [step, setStep] = useState(1)
  const [method, setMethod] = useState('email')
  const [identifier, setIdentifier] = useState('')
  const [otp, setOtp] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('client')
  const [loading, setLoading] = useState(false)

  const sendOTP = async () => {
    if (!identifier.trim()) return toast.error(t('Please enter your email or phone', 'कृपया अपना ईमेल या फोन दर्ज करें'))
    setLoading(true)
    try {
      const payload = method === 'email' ? { email: identifier } : { phone: identifier }
      await authAPI.sendOTP(payload)
      toast.success(t(`OTP sent to ${identifier}`, `${identifier} पर OTP भेजा गया`))
      setStep(2)
    } catch (err) {
      toast.error(err.response?.data?.error || t('Failed to send OTP', 'OTP भेजने में विफल'))
    } finally {
      setLoading(false)
    }
  }

  const verifyOTP = async () => {
    if (otp.length !== 6) return toast.error(t('Enter 6-digit OTP', '6 अंकों का OTP दर्ज करें'))
    setLoading(true)
    try {
      const payload = {
        [method]: identifier,
        otp,
        full_name: fullName || undefined,
        role,
      }
      const { data } = await authAPI.verifyOTP(payload)
      setAuth(data.user, data.advocate, data.accessToken, data.refreshToken)
      toast.success(
        t(
          `Welcome${data.user.full_name !== 'New User' ? `, ${data.user.full_name.split(' ')[0]}` : ''}!`,
          `स्वागत है${data.user.full_name !== 'New User' ? `, ${data.user.full_name.split(' ')[0]}` : ''}!`
        )
      )
      navigate(data.user.role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.error || t('Invalid OTP', 'अमान्य OTP'))
    } finally {
      setLoading(false)
    }
  }

  const slideVariants = {
    enter: { opacity: 0, x: 30 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -30 },
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex w-1/2 navy-gradient relative flex-col justify-between p-12 overflow-hidden">
        <div className="absolute inset-0 hero-pattern opacity-30" />

        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gold-500/20 rounded-2xl flex items-center justify-center border border-gold-500/30">
              <Scale size={24} className="text-gold-400" />
            </div>
            <span className="font-display font-bold text-3xl text-white">yourvakeel</span>
          </div>
          <div className="flex items-center rounded-xl bg-white/10 p-1">
            {LANGUAGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                onClick={() => setLanguage(option.value)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  language === option.value ? 'bg-white text-navy-900' : 'text-white/70'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative space-y-6">
          <h1 className="font-display font-bold text-4xl text-white leading-tight">
            {t('India\'s Premier', 'भारत का प्रमुख')}<br />
            <span className="text-gold-400">{t('Legal Marketplace', 'कानूनी मार्केटप्लेस')}</span>
          </h1>
          <p className="text-white/60 text-lg leading-relaxed max-w-sm">
            {t(
              'Connect with verified advocates, get instant AI-powered legal guidance, and manage every legal step in one place.',
              'सत्यापित वकीलों से जुड़ें, तुरंत एआई आधारित कानूनी मार्गदर्शन पाएं और हर कानूनी कदम एक ही जगह पर संभालें।'
            )}
          </p>

          <div className="grid grid-cols-2 gap-4">
            {[
              { label: '5,000+', desc: t('Verified Advocates', 'सत्यापित वकील') },
              { label: '50,000+', desc: t('Cases Resolved', 'सुलझाए गए केस') },
              { label: '4.8★', desc: t('Average Rating', 'औसत रेटिंग') },
              { label: '24/7', desc: t('AI Assistance', 'एआई सहायता') },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/8 rounded-xl p-4 border border-white/10">
                <div className="font-display font-bold text-gold-400 text-xl">{stat.label}</div>
                <div className="text-white/50 text-sm">{stat.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-white/30 text-sm">
          © 2026 yourvakeel • {t('Trusted Legal Platform', 'विश्वसनीय कानूनी प्लेटफॉर्म')}
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-[#f8f7f4]">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 navy-gradient rounded-xl flex items-center justify-center">
                <Scale size={20} className="text-gold-400" />
              </div>
              <span className="font-display font-bold text-2xl text-navy-900">yourvakeel</span>
            </div>
            <div className="flex items-center rounded-xl bg-white border border-navy-900/10 p-1">
              {LANGUAGE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setLanguage(option.value)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    language === option.value ? 'bg-navy-900 text-white' : 'text-navy-700'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step1" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }}>
                <h2 className="font-display font-bold text-3xl text-navy-900 mb-1">{t('Welcome', 'स्वागत है')}</h2>
                <p className="text-navy-900/50 mb-8">{t('Login or create your account to continue', 'जारी रखने के लिए लॉगिन करें या नया अकाउंट बनाएं')}</p>

                <div className="flex bg-navy-900/6 rounded-xl p-1 mb-6">
                  {['email', 'phone'].map((item) => (
                    <button
                      key={item}
                      onClick={() => setMethod(item)}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                        method === item ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-900/50'
                      }`}
                    >
                      {item === 'email' ? t('📧 Email', '📧 ईमेल') : t('📱 Phone', '📱 फोन')}
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  <input
                    type={method === 'email' ? 'email' : 'tel'}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && sendOTP()}
                    placeholder={method === 'email' ? 'your@email.com' : '+91 98765 43210'}
                    className="input-field text-lg"
                    autoFocus
                  />

                  <div>
                    <p className="text-xs font-medium text-navy-900/50 mb-2">{t('I am a:', 'मैं हूं:')}</p>
                    <div className="grid grid-cols-2 gap-3">
                      {roles.map((item) => (
                        <button
                          key={item.value}
                          onClick={() => setRole(item.value)}
                          className={`p-4 rounded-xl border-2 text-left transition-all ${
                            role === item.value
                              ? 'border-gold-500 bg-gold-500/6'
                              : 'border-navy-900/10 hover:border-navy-900/25 bg-white'
                          }`}
                        >
                          <span className="text-2xl block mb-1">{item.icon}</span>
                          <span className="font-semibold text-navy-900 text-sm">{item.label}</span>
                          <p className="text-[11px] text-navy-900/40 mt-0.5 leading-tight">{item.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button onClick={sendOTP} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base">
                    {loading ? <Loader2 size={18} className="animate-spin" /> : <>{t('Continue', 'आगे बढ़ें')} <ChevronRight size={18} /></>}
                  </button>
                </div>

                <p className="text-xs text-navy-900/40 text-center mt-6">
                  {t(
                    'By continuing, you agree to yourvakeel\'s Terms of Service and Privacy Policy.',
                    'जारी रखकर आप yourvakeel की सेवा शर्तों और गोपनीयता नीति से सहमत होते हैं।'
                  )}
                </p>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }}>
                <button onClick={() => setStep(1)} className="flex items-center gap-1.5 text-navy-900/50 hover:text-navy-900 mb-6 text-sm transition-all">
                  <ArrowLeft size={16} /> {t('Back', 'वापस')}
                </button>

                <div className="w-14 h-14 bg-navy-900/6 rounded-2xl flex items-center justify-center mb-6">
                  <Shield size={26} className="text-gold-500" />
                </div>

                <h2 className="font-display font-bold text-3xl text-navy-900 mb-1">{t('Enter OTP', 'OTP दर्ज करें')}</h2>
                <p className="text-navy-900/50 mb-1">{t('We sent a 6-digit code to', 'हमने 6 अंकों का कोड भेजा है')}</p>
                <p className="font-medium text-navy-900 mb-8">{identifier}</p>

                <div className="mb-6">
                  <input
                    type="number"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.slice(0, 6))}
                    onKeyDown={(event) => event.key === 'Enter' && verifyOTP()}
                    placeholder="• • • • • •"
                    className="input-field text-center text-3xl tracking-[1rem] font-bold py-4"
                    autoFocus
                    maxLength={6}
                  />
                </div>

                <div className="mb-4">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder={t('Your full name (if new user)', 'पूरा नाम (यदि नए यूजर हैं)')}
                    className="input-field"
                  />
                </div>

                <button onClick={verifyOTP} disabled={loading || otp.length !== 6} className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : t('Verify and Login', 'सत्यापित करें और लॉगिन करें')}
                </button>

                <button onClick={sendOTP} disabled={loading} className="w-full text-center text-sm text-navy-900/50 hover:text-gold-600 mt-4 transition-all">
                  {t('Resend OTP', 'OTP फिर भेजें')}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

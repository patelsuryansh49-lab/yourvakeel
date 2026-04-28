import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Sparkles, ArrowRight, Shield, Zap, Star, ChevronRight, Scale, Users, Clock } from 'lucide-react'
import { motion } from 'framer-motion'
import { advocateAPI } from '../utils/api'
import { useUIStore, useLanguageStore } from '../store'
import AdvocateCard from '../components/advocate/AdvocateCard'
import { SkeletonCard } from '../components/ui'
import { pickText, translateSpecialization } from '../utils/i18n'

const CATEGORY_KEYS = [
  { label: 'Criminal Law', icon: '🔏', color: 'bg-red-50 border-red-100 hover:border-red-300', q: 'Criminal Law' },
  { label: 'Family Law', icon: '👨‍👩‍👧', color: 'bg-pink-50 border-pink-100 hover:border-pink-300', q: 'Family Law' },
  { label: 'Property Law', icon: '🏠', color: 'bg-amber-50 border-amber-100 hover:border-amber-300', q: 'Property Law' },
  { label: 'Corporate Law', icon: '🏢', color: 'bg-blue-50 border-blue-100 hover:border-blue-300', q: 'Corporate Law' },
  { label: 'Civil Law', icon: '⚖️', color: 'bg-purple-50 border-purple-100 hover:border-purple-300', q: 'Civil Law' },
  { label: 'Labour Law', icon: '👷', color: 'bg-green-50 border-green-100 hover:border-green-300', q: 'Labour Law' },
  { label: 'Consumer Law', icon: '🛡️', color: 'bg-teal-50 border-teal-100 hover:border-teal-300', q: 'Consumer Law' },
  { label: 'Cyber Law', icon: '💻', color: 'bg-indigo-50 border-indigo-100 hover:border-indigo-300', q: 'Cyber Law' },
]

export default function HomePage() {
  const navigate = useNavigate()
  const { toggleAIChat } = useUIStore()
  const { language } = useLanguageStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [featuredAdvocates, setFeaturedAdvocates] = useState([])
  const [loading, setLoading] = useState(true)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    advocateAPI.featured()
      .then(({ data }) => setFeaturedAdvocates(data.advocates || []))
      .finally(() => setLoading(false))
  }, [])

  const handleSearch = (event) => {
    event.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/advocates?search=${encodeURIComponent(searchQuery)}`)
    }
  }

  const howItWorks = [
    {
      step: '01',
      title: t('Describe Your Issue', 'अपनी समस्या बताएं'),
      desc: t('Tell yourvakeel about your legal problem. Our AI provides instant guidance.', 'अपनी कानूनी समस्या yourvakeel को बताएं। हमारा एआई तुरंत मार्गदर्शन देता है।'),
      icon: Sparkles,
    },
    {
      step: '02',
      title: t('Find the Right Advocate', 'सही वकील खोजें'),
      desc: t('Browse verified advocates by specialization, rating and price.', 'विशेषज्ञता, रेटिंग और फीस के आधार पर सत्यापित वकील खोजें।'),
      icon: Search,
    },
    {
      step: '03',
      title: t('Book a Consultation', 'परामर्श बुक करें'),
      desc: t('Schedule a chat, audio or video consultation at your convenience.', 'अपनी सुविधा के अनुसार चैट, ऑडियो या वीडियो परामर्श तय करें।'),
      icon: Clock,
    },
    {
      step: '04',
      title: t('Get Expert Legal Help', 'विशेषज्ञ कानूनी सहायता पाएं'),
      desc: t('Resolve your issue with India\'s top legal professionals.', 'भारत के श्रेष्ठ कानूनी विशेषज्ञों के साथ अपनी समस्या सुलझाएं।'),
      icon: Scale,
    },
  ]

  return (
    <div className="overflow-x-hidden">
      <section className="relative navy-gradient overflow-hidden">
        <div className="absolute inset-0 hero-pattern opacity-20" />
        <div className="absolute top-1/4 -left-32 w-64 h-64 bg-gold-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-gold-300/8 rounded-full blur-3xl" />

        <div className="relative page-container py-20 md:py-28">
          <div className="max-w-2xl">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <div className="inline-flex items-center gap-2 bg-gold-500/15 border border-gold-500/30 rounded-full px-4 py-1.5 mb-6">
                <Sparkles size={14} className="text-gold-400" />
                <span className="text-gold-300 text-xs font-medium">
                  {t('AI-Powered Legal Platform • India', 'एआई संचालित कानूनी प्लेटफॉर्म • भारत')}
                </span>
              </div>

              <h1 className="font-display font-bold text-4xl md:text-5xl lg:text-6xl text-white leading-tight mb-5">
                {t('Your Legal Rights,', 'आपके कानूनी अधिकार,')}<br />
                <span className="text-gold-400">{t('Protected by AI', 'एआई द्वारा सुरक्षित')}</span>
              </h1>

              <p className="text-white/60 text-lg md:text-xl mb-8 max-w-xl leading-relaxed">
                {t(
                  'Connect with verified advocates across India. Get instant AI guidance or book a 1-on-1 consultation, all in one place.',
                  'भारत भर के सत्यापित वकीलों से जुड़ें। तुरंत एआई मार्गदर्शन लें या 1-ऑन-1 परामर्श बुक करें, सब कुछ एक ही जगह पर।'
                )}
              </p>

              <form onSubmit={handleSearch} className="flex gap-3 mb-8">
                <div className="flex-1 flex items-center gap-3 bg-white rounded-2xl px-5 py-3 shadow-xl shadow-navy-950/30">
                  <Search size={20} className="text-navy-900/30 shrink-0" />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={t('Search by advocate name, specialization…', 'वकील का नाम या विशेषज्ञता खोजें…')}
                    className="flex-1 bg-transparent text-navy-900 placeholder-navy-900/30 focus:outline-none text-base"
                  />
                </div>
                <button type="submit" className="btn-primary px-6 py-3 text-base shrink-0">
                  {t('Search', 'खोजें')}
                </button>
              </form>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={toggleAIChat}
                  className="flex items-center gap-2 bg-gold-500 hover:bg-gold-400 text-navy-900 font-semibold px-5 py-2.5 rounded-xl transition-all text-sm"
                >
                  <Sparkles size={16} />
                  {t('Ask yourvakeel Free', 'yourvakeel से मुफ्त पूछें')}
                </button>
                <Link
                  to="/advocates"
                  className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-5 py-2.5 rounded-xl transition-all text-sm border border-white/20"
                >
                  {t('Browse Advocates', 'वकील देखें')}
                  <ArrowRight size={16} />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="relative border-t border-white/10 bg-white/5">
          <div className="page-container py-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { icon: Users, value: '5,000+', label: t('Verified Advocates', 'सत्यापित वकील') },
                { icon: Scale, value: '50,000+', label: t('Cases Handled', 'सुलझाए गए केस') },
                { icon: Star, value: '4.8/5', label: t('Average Rating', 'औसत रेटिंग') },
                { icon: Zap, value: '< 5 min', label: t('Avg Connect Time', 'औसत कनेक्ट समय') },
              ].map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon size={20} className="text-gold-400 shrink-0" />
                  <div>
                    <div className="font-display font-bold text-white text-lg leading-tight">{value}</div>
                    <div className="text-white/40 text-xs">{label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 page-container">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="section-title">{t('Browse by Practice Area', 'प्रैक्टिस क्षेत्र के अनुसार देखें')}</h2>
            <p className="text-navy-900/50 mt-1">{t('Find specialists for your specific legal need', 'अपनी कानूनी जरूरत के लिए विशेषज्ञ खोजें')}</p>
          </div>
          <Link to="/advocates" className="text-sm text-gold-600 hover:text-gold-500 font-medium flex items-center gap-1">
            {t('View all', 'सभी देखें')} <ChevronRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-stagger">
          {CATEGORY_KEYS.map(({ label, icon, color, q }) => (
            <Link
              key={label}
              to={`/advocates?specialization=${encodeURIComponent(q)}`}
              className={`flex flex-col items-center gap-3 p-5 rounded-2xl border-2 bg-white transition-all hover:shadow-md hover:-translate-y-0.5 ${color}`}
            >
              <span className="text-3xl">{icon}</span>
              <span className="text-sm font-semibold text-navy-900 text-center">{translateSpecialization(label, language)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title">{t('How yourvakeel Works', 'yourvakeel कैसे काम करता है')}</h2>
            <p className="text-navy-900/50 mt-2 max-w-lg mx-auto">
              {t('From your first question to full legal representation, we have you covered.', 'पहले सवाल से लेकर पूर्ण कानूनी प्रतिनिधित्व तक, हम आपके साथ हैं।')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {howItWorks.map(({ step, title, desc, icon: Icon }, index) => (
              <div key={step} className="relative flex flex-col items-center text-center">
                {index < howItWorks.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-1/2 w-full h-px bg-gradient-to-r from-gold-300/40 to-transparent" />
                )}
                <div className="w-16 h-16 navy-gradient rounded-2xl flex items-center justify-center mb-4 shadow-lg relative">
                  <Icon size={24} className="text-gold-400" />
                  <span className="absolute -top-2 -right-2 w-6 h-6 bg-gold-500 rounded-full text-navy-900 text-[10px] font-bold flex items-center justify-center">
                    {step}
                  </span>
                </div>
                <h3 className="font-display font-semibold text-navy-900 text-base mb-2">{title}</h3>
                <p className="text-navy-900/50 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 page-container">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="section-title">{t('Top Advocates', 'शीर्ष वकील')}</h2>
            <p className="text-navy-900/50 mt-1">{t('Highly rated professionals trusted by thousands', 'हजारों लोगों द्वारा भरोसेमंद उच्च रेटिंग वाले पेशेवर')}</p>
          </div>
          <Link to="/advocates?sort=rating" className="text-sm text-gold-600 hover:text-gold-500 font-medium flex items-center gap-1">
            {t('View all', 'सभी देखें')} <ChevronRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {loading
            ? Array(4).fill(0).map((_, index) => <SkeletonCard key={index} />)
            : featuredAdvocates.map((advocate) => <AdvocateCard key={advocate.id} advocate={advocate} />)
          }
        </div>
      </section>

      <section className="py-16 page-container">
        <div className="card-navy p-8 md:p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 hero-pattern opacity-20" />
          <div className="relative">
            <div className="w-16 h-16 bg-gold-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-gold-500/30">
              <Sparkles size={28} className="text-gold-400" />
            </div>
            <h2 className="font-display font-bold text-3xl text-white mb-3">
              {t('Not sure where to start?', 'शुरुआत कहां से करें?')}
            </h2>
            <p className="text-white/60 mb-8 max-w-lg mx-auto text-lg">
              {t('Our AI legal assistant can answer your questions instantly for free. No registration needed.', 'हमारा एआई कानूनी सहायक आपके सवालों का तुरंत मुफ्त जवाब दे सकता है। रजिस्ट्रेशन की जरूरत नहीं।')}
            </p>
            <button onClick={toggleAIChat} className="btn-primary px-8 py-3.5 text-base inline-flex items-center gap-2">
              <Sparkles size={18} />
              {t('Talk to yourvakeel Free', 'yourvakeel से मुफ्त बात करें')}
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white py-12 border-t border-navy-900/6">
        <div className="page-container">
          <div className="flex flex-wrap items-center justify-center gap-8 text-navy-900/40">
            {[
              t('🔒 256-bit Encryption', '🔒 256-बिट एन्क्रिप्शन'),
              t('⚖️ BCI Verified Advocates', '⚖️ बीसीआई सत्यापित वकील'),
              t('📱 Mobile First', '📱 मोबाइल फर्स्ट'),
              t('🇮🇳 Made for India', '🇮🇳 भारत के लिए बनाया गया'),
              t('💳 Secure Payments via Razorpay', '💳 Razorpay के जरिए सुरक्षित भुगतान'),
            ].map((item) => (
              <span key={item} className="text-sm font-medium">{item}</span>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

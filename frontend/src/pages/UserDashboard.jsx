import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Scale, Briefcase, MessageSquare, Wallet, Clock,
  Sparkles, Search, FileText, ChevronRight
} from 'lucide-react'
import { consultationAPI, caseAPI, walletAPI } from '../utils/api'
import { useAuthStore, useUIStore, useLanguageStore } from '../store'
import { formatCurrency, formatDate } from '../utils/helpers'
import { StatCard, StatusBadge, Avatar } from '../components/ui'
import { pickText } from '../utils/i18n'

export default function UserDashboard() {
  const { user } = useAuthStore()
  const { toggleAIChat } = useUIStore()
  const { language } = useLanguageStore()
  const [consultations, setConsultations] = useState([])
  const [cases, setCases] = useState([])
  const [walletBalance, setWalletBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    Promise.all([
      consultationAPI.list({ limit: 5 }),
      caseAPI.list(),
      walletAPI.balance(),
    ]).then(([consultationResponse, caseResponse, walletResponse]) => {
      setConsultations(consultationResponse.data.consultations || [])
      setCases(caseResponse.data.cases || [])
      setWalletBalance(walletResponse.data.balance || 0)
    }).finally(() => setLoading(false))
  }, [])

  const activeCases = cases.filter((item) => ['open', 'in_progress'].includes(item.status))
  const pendingConsultations = consultations.filter((item) => item.status === 'pending')

  return (
    <div className="page-container py-8">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-navy-900">
          {t('Welcome back,', 'वापसी पर स्वागत है,')} {user?.full_name?.split(' ')[0]}
        </h1>
        <p className="text-navy-900/50 mt-1">{t('Manage your consultations and legal cases', 'अपने परामर्श और कानूनी मामलों को संभालें')}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label={t('Wallet Balance', 'वॉलेट बैलेंस')} value={formatCurrency(walletBalance)} icon={Wallet} color="gold" />
        <StatCard label={t('Active Cases', 'सक्रिय केस')} value={activeCases.length} icon={Briefcase} color="navy" />
        <StatCard label={t('Consultations', 'परामर्श')} value={consultations.length} icon={MessageSquare} color="blue" />
        <StatCard label={t('Pending', 'लंबित')} value={pendingConsultations.length} icon={Clock} color="green" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: t('Ask yourvakeel', 'yourvakeel से पूछें'), icon: Sparkles, color: 'gold', action: toggleAIChat },
          { label: t('Find Advocate', 'वकील खोजें'), icon: Search, color: 'navy', to: '/advocates' },
          { label: t('My Cases', 'मेरे केस'), icon: Briefcase, color: 'blue', to: '/cases' },
          { label: t('Documents', 'दस्तावेज़'), icon: FileText, color: 'green', to: '/documents' },
        ].map(({ label, icon: Icon, color, action, to }) => {
          const colors = {
            gold: 'bg-gold-500/10 text-gold-600 hover:bg-gold-500/15',
            navy: 'bg-navy-900/8 text-navy-700 hover:bg-navy-900/12',
            blue: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
            green: 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100',
          }
          const Wrapper = to ? Link : 'button'
          return (
            <Wrapper
              key={label}
              to={to}
              onClick={action}
              className={`flex flex-col items-center gap-2.5 p-5 rounded-2xl transition-all text-center active:scale-95 ${colors[color]}`}
            >
              <Icon size={24} />
              <span className="text-sm font-semibold">{label}</span>
            </Wrapper>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-navy-900 text-lg">{t('Recent Consultations', 'हाल के परामर्श')}</h2>
            <Link to="/chat" className="text-xs text-gold-600 hover:text-gold-500 font-medium flex items-center gap-0.5">
              {t('View all', 'सभी देखें')} <ChevronRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">{Array(3).fill(0).map((_, index) => <div key={index} className="h-16 shimmer rounded-xl" />)}</div>
          ) : consultations.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare size={32} className="text-navy-900/20 mx-auto mb-2" />
              <p className="text-navy-900/40 text-sm">{t('No consultations yet', 'अभी तक कोई परामर्श नहीं')}</p>
              <Link to="/advocates" className="btn-primary text-xs mt-3 inline-flex">{t('Book Your First', 'पहला बुक करें')}</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {consultations.slice(0, 4).map((consultation) => (
                <Link key={consultation.id} to={`/consultations/${consultation.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-navy-900/4 transition-all">
                  <Avatar src={consultation.advocate?.user?.avatar_url} name={consultation.advocate?.user?.full_name} size={10} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-navy-900 text-sm truncate">{consultation.advocate?.user?.full_name}</div>
                    <div className="text-xs text-navy-900/50">{formatDate(consultation.created_at, language)}</div>
                  </div>
                  <StatusBadge status={consultation.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-navy-900 text-lg">{t('My Cases', 'मेरे केस')}</h2>
            <Link to="/cases" className="text-xs text-gold-600 hover:text-gold-500 font-medium flex items-center gap-0.5">
              {t('View all', 'सभी देखें')} <ChevronRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">{Array(3).fill(0).map((_, index) => <div key={index} className="h-16 shimmer rounded-xl" />)}</div>
          ) : cases.length === 0 ? (
            <div className="text-center py-8">
              <Briefcase size={32} className="text-navy-900/20 mx-auto mb-2" />
              <p className="text-navy-900/40 text-sm">{t('No active cases', 'कोई सक्रिय केस नहीं')}</p>
              <Link to="/advocates" className="btn-primary text-xs mt-3 inline-flex">{t('Hire an Advocate', 'वकील नियुक्त करें')}</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {cases.slice(0, 4).map((item) => (
                <Link key={item.id} to={`/cases/${item.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-navy-900/4 transition-all">
                  <div className="w-10 h-10 bg-gold-500/10 rounded-xl flex items-center justify-center shrink-0">
                    <Scale size={18} className="text-gold-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-navy-900 text-sm truncate">{item.title}</div>
                    <div className="text-xs text-navy-900/50">{item.case_type} • {item.advocate?.user?.full_name}</div>
                  </div>
                  <StatusBadge status={item.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card-navy p-6 mt-6 flex flex-col md:flex-row items-center gap-5">
        <div className="w-14 h-14 bg-gold-500/20 rounded-2xl flex items-center justify-center shrink-0">
          <Sparkles size={28} className="text-gold-400" />
        </div>
        <div className="flex-1 text-center md:text-left">
          <h3 className="font-display font-bold text-white text-lg">{t('Need Legal Guidance?', 'कानूनी मार्गदर्शन चाहिए?')}</h3>
          <p className="text-white/60 text-sm mt-1">{t('Ask yourvakeel anything about Indian law — free, instant, and confidential.', 'भारतीय कानून के बारे में yourvakeel से कुछ भी पूछें — मुफ्त, तुरंत और गोपनीय।')}</p>
        </div>
        <button onClick={toggleAIChat} className="btn-primary shrink-0 flex items-center gap-2">
          <Sparkles size={16} />{t('Ask yourvakeel', 'yourvakeel से पूछें')}
        </button>
      </div>
    </div>
  )
}

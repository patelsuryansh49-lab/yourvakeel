import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp, Users, Star, Briefcase, ToggleLeft, ToggleRight,
  ChevronRight, Clock, AlertCircle, Scale, Loader2
} from 'lucide-react'
import { advocateAPI } from '../utils/api'
import { useAuthStore, useLanguageStore } from '../store'
import { formatCurrency, formatDate } from '../utils/helpers'
import { StatCard, StatusBadge, Avatar } from '../components/ui'
import { setAdvocateOnline } from '../utils/socket'
import { pickText } from '../utils/i18n'
import toast from 'react-hot-toast'

export default function AdvocateDashboard() {
  const { user, advocate, updateAdvocate } = useAuthStore()
  const { language } = useLanguageStore()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    advocateAPI.dashboard()
      .then(({ data }) => setStats(data))
      .finally(() => setLoading(false))
  }, [])

  const toggleAvailability = async () => {
    setToggling(true)
    try {
      const nextValue = !stats?.stats?.is_available
      await advocateAPI.toggleAvailability(nextValue)
      setStats((current) => ({ ...current, stats: { ...current.stats, is_available: nextValue } }))
      updateAdvocate({ is_available: nextValue })
      if (nextValue) setAdvocateOnline()
      toast.success(nextValue ? t('You are now available', 'आप अब उपलब्ध हैं') : t('You are now offline', 'आप अब ऑफलाइन हैं'))
    } catch {
      toast.error(t('Failed to update status', 'स्थिति अपडेट नहीं हो सकी'))
    } finally {
      setToggling(false)
    }
  }

  const isVerified = advocate?.status === 'verified'
  const isPending = advocate?.status === 'pending'

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 size={32} className="animate-spin text-gold-500" /></div>

  return (
    <div className="page-container py-8">
      <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl text-navy-900">{user?.full_name?.split(' ')[0]} {t('Dashboard', 'डैशबोर्ड')}</h1>
          <p className="text-navy-900/50 mt-1">{t('Manage your practice and consultations', 'अपनी प्रैक्टिस और परामर्श संभालें')}</p>
        </div>

        <div className="flex items-center gap-3">
          {isPending && (
            <div className="flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-2 rounded-xl border border-amber-200 text-sm font-medium">
              <AlertCircle size={16} />{t('Verification Pending', 'सत्यापन लंबित')}
            </div>
          )}
          {isVerified && (
            <button onClick={toggleAvailability} disabled={toggling} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
              stats?.stats?.is_available ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-navy-900/8 text-navy-700 hover:bg-navy-900/12'
            }`}>
              {toggling ? <Loader2 size={16} className="animate-spin" /> : stats?.stats?.is_available ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
              {stats?.stats?.is_available ? t('Available', 'उपलब्ध') : t('Go Available', 'उपलब्ध हों')}
            </button>
          )}
        </div>
      </div>

      {isVerified && !advocate?.profile_complete && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-center gap-4">
          <AlertCircle size={22} className="text-amber-600 shrink-0" />
          <div className="flex-1">
            <div className="font-semibold text-amber-800 text-sm">{t('Complete your profile', 'अपनी प्रोफाइल पूरी करें')}</div>
            <div className="text-amber-700/80 text-xs">{t('A complete profile gets 3x more bookings', 'पूरी प्रोफाइल से 3 गुना अधिक बुकिंग मिलती है')}</div>
          </div>
          <Link to="/profile" className="text-sm font-medium text-amber-700 hover:text-amber-900 flex items-center gap-1">
            {t('Complete', 'पूरा करें')} <ChevronRight size={14} />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label={t('Total Earnings', 'कुल कमाई')} value={formatCurrency(stats?.stats?.total_earnings || 0)} icon={TrendingUp} color="gold" trend={`${t('This month:', 'इस महीने:')} ${formatCurrency(stats?.stats?.monthly_earnings || 0)}`} />
        <StatCard label={t('Consultations', 'परामर्श')} value={stats?.stats?.total_consultations || 0} icon={Users} color="navy" />
        <StatCard label={t('Rating', 'रेटिंग')} value={stats?.stats?.rating ? `${stats.stats.rating.toFixed(1)} ★` : '—'} icon={Star} color="blue" trend={`${stats?.stats?.rating_count || 0} ${t('reviews', 'रिव्यू')}`} />
        <StatCard label={t('Active Cases', 'सक्रिय केस')} value={stats?.stats?.active_cases || 0} icon={Briefcase} color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-navy-900 text-lg">
              {t('Pending Bookings', 'लंबित बुकिंग')}
              {stats?.stats?.pending_bookings > 0 && <span className="ml-2 badge bg-amber-100 text-amber-700 border-amber-200">{stats.stats.pending_bookings}</span>}
            </h2>
            <Link to="/dashboard?tab=bookings" className="text-xs text-gold-600 font-medium flex items-center gap-0.5">{t('View all', 'सभी देखें')} <ChevronRight size={14} /></Link>
          </div>

          {stats?.pending_bookings?.length === 0 ? (
            <div className="text-center py-8">
              <Clock size={32} className="text-navy-900/20 mx-auto mb-2" />
              <p className="text-navy-900/40 text-sm">{t('No pending bookings', 'कोई लंबित बुकिंग नहीं')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats?.pending_bookings?.slice(0, 4).map((booking) => (
                <div key={booking.id} className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-100">
                  <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center shrink-0">
                    <Clock size={18} className="text-amber-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-navy-900 text-sm">{booking.client?.full_name}</div>
                    <div className="text-xs text-navy-900/50">{booking.booking_type} • {formatDate(booking.scheduled_date, language)} {t('at', 'पर')} {booking.scheduled_time}</div>
                  </div>
                  <div className="text-xs font-bold text-amber-700">{formatCurrency(booking.amount)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-navy-900 text-lg">{t('Recent Consultations', 'हाल के परामर्श')}</h2>
            <Link to="/chat" className="text-xs text-gold-600 font-medium flex items-center gap-0.5">{t('View all', 'सभी देखें')} <ChevronRight size={14} /></Link>
          </div>

          {stats?.recent_consultations?.length === 0 ? (
            <div className="text-center py-8">
              <Users size={32} className="text-navy-900/20 mx-auto mb-2" />
              <p className="text-navy-900/40 text-sm">{t('No consultations yet', 'अभी तक कोई परामर्श नहीं')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats?.recent_consultations?.slice(0, 4).map((consultation) => (
                <Link key={consultation.id} to={`/consultations/${consultation.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-navy-900/4 transition-all">
                  <Avatar src={consultation.client?.avatar_url} name={consultation.client?.full_name} size={10} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-navy-900 text-sm truncate">{consultation.client?.full_name}</div>
                    <div className="text-xs text-navy-900/50">{formatDate(consultation.created_at, language)}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusBadge status={consultation.status} />
                    {consultation.total_amount && <div className="text-xs text-navy-900/50 mt-1">{formatCurrency(consultation.total_amount * 0.8)}</div>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: t('Edit Profile', 'प्रोफाइल संपादित करें'), desc: t('Update bio, rates and availability', 'बायो, फीस और उपलब्धता अपडेट करें'), to: '/profile', icon: Scale },
          { label: t('My Cases', 'मेरे केस'), desc: `${stats?.stats?.active_cases || 0} ${t('active cases', 'सक्रिय केस')}`, to: '/cases', icon: Briefcase },
          { label: t('All Chats', 'सभी चैट'), desc: t('View all client conversations', 'सभी क्लाइंट बातचीत देखें'), to: '/chat', icon: Users },
        ].map(({ label, desc, to, icon: Icon }) => (
          <Link key={label} to={to} className="card p-4 flex items-center gap-4 hover:shadow-md transition-all">
            <div className="w-11 h-11 bg-gold-500/10 rounded-xl flex items-center justify-center shrink-0">
              <Icon size={20} className="text-gold-600" />
            </div>
            <div>
              <div className="font-semibold text-navy-900 text-sm">{label}</div>
              <div className="text-xs text-navy-900/50">{desc}</div>
            </div>
            <ChevronRight size={16} className="text-navy-900/30 ml-auto shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, ChevronRight, Scale } from 'lucide-react'
import { caseAPI } from '../utils/api'
import { formatDate, formatCurrency } from '../utils/helpers'
import { StatusBadge, EmptyState } from '../components/ui'
import { useAuthStore, useLanguageStore } from '../store'
import { pickText } from '../utils/i18n'

export function CasesPage() {
  const { user } = useAuthStore()
  const { language } = useLanguageStore()
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    caseAPI.list(filter ? { status: filter } : {})
      .then(({ data }) => setCases(data.cases || []))
      .finally(() => setLoading(false))
  }, [filter])

  const statuses = [
    ['', t('All', 'सभी')],
    ['open', t('Open', 'खुला')],
    ['in_progress', t('In Progress', 'प्रगति पर')],
    ['on_hold', t('On Hold', 'रुका हुआ')],
    ['closed', t('Closed', 'बंद')],
    ['won', t('Won', 'जीता')],
    ['lost', t('Lost', 'हारा')],
  ]

  return (
    <div className="page-container py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">{t('My Cases', 'मेरे केस')}</h1>
          <p className="text-navy-900/50 mt-1">{cases.length} {t('total cases', 'कुल केस')}</p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-6 pb-1">
        {statuses.map(([value, label]) => (
          <button
            key={value || 'all'}
            onClick={() => setFilter(value)}
            className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filter === value ? 'bg-navy-900 text-white' : 'bg-white text-navy-700 border border-navy-900/10 hover:border-navy-900/30'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{Array(4).fill(0).map((_, index) => <div key={index} className="h-20 shimmer rounded-2xl" />)}</div>
      ) : cases.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t('No cases found', 'कोई केस नहीं मिला')}
          description={t('Your legal cases will appear here', 'आपके कानूनी केस यहां दिखाई देंगे')}
          action={<Link to="/advocates" className="btn-primary">{t('Hire an Advocate', 'वकील नियुक्त करें')}</Link>}
        />
      ) : (
        <div className="space-y-3">
          {cases.map((item) => (
            <Link key={item.id} to={`/cases/${item.id}`} className="card p-5 flex items-center gap-4 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-gold-500/10 rounded-xl flex items-center justify-center shrink-0">
                <Scale size={20} className="text-gold-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-navy-900 truncate">{item.title}</div>
                <div className="text-sm text-navy-900/50 mt-0.5">
                  {item.case_type} • {user.role === 'client' ? item.advocate?.user?.full_name : item.client?.full_name}
                </div>
                <div className="text-xs text-navy-900/40 mt-1">{formatDate(item.created_at, language)}</div>
              </div>
              <div className="text-right shrink-0">
                <StatusBadge status={item.status} />
                {item.agreed_fee && <div className="text-xs text-navy-900/50 mt-1">{formatCurrency(item.agreed_fee)}</div>}
              </div>
              <ChevronRight size={16} className="text-navy-900/30 shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default CasesPage

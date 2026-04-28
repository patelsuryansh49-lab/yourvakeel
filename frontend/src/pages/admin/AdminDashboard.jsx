import { useState, useEffect } from 'react'
import { Users, Scale, CreditCard, TrendingUp, CheckCircle, Loader2, XCircle } from 'lucide-react'
import { adminAPI } from '../../utils/api'
import { formatCurrency, timeAgo } from '../../utils/helpers'
import { StatCard } from '../../components/ui'
import { useLanguageStore } from '../../store'
import { pickText, translateSpecialization } from '../../utils/i18n'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
  const { language } = useLanguageStore()
  const [stats, setStats] = useState(null)
  const [pendingAdvocates, setPendingAdvocates] = useState([])
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(null)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    Promise.all([adminAPI.stats(), adminAPI.pendingAdvocates()])
      .then(([statsResponse, pendingResponse]) => {
        setStats(statsResponse.data)
        setPendingAdvocates(pendingResponse.data.advocates || [])
      }).finally(() => setLoading(false))
  }, [])

  const verifyAdvocate = async (id, action, reason = '') => {
    setVerifying(id)
    try {
      await adminAPI.verifyAdvocate(id, { action, reason })
      setPendingAdvocates((items) => items.filter((advocate) => advocate.id !== id))
      toast.success(action === 'approve' ? t('Advocate approved!', 'वकील स्वीकृत!') : t('Advocate rejected', 'वकील अस्वीकृत'))
    } catch {
      toast.error(t('Failed', 'विफल'))
    } finally {
      setVerifying(null)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-gold-500" /></div>

  return (
    <div>
      <h1 className="font-display font-bold text-3xl text-navy-900 mb-8">{t('Platform Overview', 'प्लेटफॉर्म अवलोकन')}</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label={t('Total Users', 'कुल यूजर्स')} value={stats?.total_users?.toLocaleString()} icon={Users} color="navy" trend={`+${stats?.new_users_this_month} ${t('this month', 'इस महीने')}`} />
        <StatCard label={t('Verified Advocates', 'सत्यापित वकील')} value={stats?.total_advocates?.toLocaleString()} icon={Scale} color="gold" />
        <StatCard label={t('Platform Revenue', 'प्लेटफॉर्म राजस्व')} value={formatCurrency(stats?.platform_revenue)} icon={TrendingUp} color="green" />
        <StatCard label={t('Total Consultations', 'कुल परामर्श')} value={stats?.total_consultations?.toLocaleString()} icon={CreditCard} color="blue" />
      </div>

      <div className="bg-white rounded-2xl border border-navy-900/8 p-6">
        <div className="flex items-center gap-2 mb-6">
          <h2 className="font-display font-semibold text-navy-900 text-xl">{t('Pending Advocate Verifications', 'लंबित वकील सत्यापन')}</h2>
          {pendingAdvocates.length > 0 && <span className="badge bg-amber-100 text-amber-700 border-amber-200">{pendingAdvocates.length}</span>}
        </div>

        {pendingAdvocates.length === 0 ? (
          <div className="text-center py-12 text-navy-900/40">
            <CheckCircle size={36} className="mx-auto mb-2 text-emerald-400" />
            <p>{t('All caught up! No pending verifications.', 'सब पूरा है! कोई लंबित सत्यापन नहीं।')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingAdvocates.map((advocate) => (
              <div key={advocate.id} className="flex flex-col md:flex-row md:items-center gap-4 p-5 rounded-xl border border-navy-900/8 bg-navy-900/2">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-12 h-12 navy-gradient rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0">
                    {advocate.user?.full_name?.[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-navy-900">{advocate.user?.full_name}</div>
                    <div className="text-sm text-navy-900/50">{advocate.user?.email}</div>
                    <div className="text-xs text-navy-900/40 mt-0.5">{t('Applied', 'आवेदन')} {timeAgo(advocate.created_at, language)}</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {advocate.specializations?.map((specialization) => (
                    <span key={specialization} className="badge-navy">{translateSpecialization(specialization, language)}</span>
                  ))}
                  {advocate.experience_years && (
                    <span className="badge-gold">{advocate.experience_years}{t('yr exp', ' वर्ष अनुभव')}</span>
                  )}
                </div>

                {advocate.documents?.length > 0 && (
                  <div className="flex gap-2">
                    {advocate.documents.map((document) => (
                      <a key={document.id} href={document.file_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                        📄 {document.doc_type?.replace(/_/g, ' ')}
                      </a>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 shrink-0">
                  <button onClick={() => verifyAdvocate(advocate.id, 'approve')} disabled={verifying === advocate.id} className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all">
                    {verifying === advocate.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                    {t('Approve', 'स्वीकृत')}
                  </button>
                  <button
                    onClick={() => {
                      const reason = prompt(t('Rejection reason:', 'अस्वीकृति का कारण:'))
                      if (reason !== null) verifyAdvocate(advocate.id, 'reject', reason)
                    }}
                    disabled={verifying === advocate.id}
                    className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all"
                  >
                    <XCircle size={14} />{t('Reject', 'अस्वीकृत')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

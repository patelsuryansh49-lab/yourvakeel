import { useState, useEffect } from 'react'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'
import { adminAPI } from '../../utils/api'
import { timeAgo } from '../../utils/helpers'
import { useLanguageStore } from '../../store'
import { pickText, translateSpecialization, translateState } from '../../utils/i18n'
import toast from 'react-hot-toast'

export default function AdminAdvocates() {
  const { language } = useLanguageStore()
  const [advocates, setAdvocates] = useState([])
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(null)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    adminAPI.pendingAdvocates()
      .then(({ data }) => setAdvocates(data.advocates || []))
      .finally(() => setLoading(false))
  }, [])

  const verify = async (id, action) => {
    setVerifying(id)
    try {
      const reason = action === 'reject' ? prompt(t('Reason for rejection:', 'अस्वीकृति का कारण:')) : ''
      if (action === 'reject' && reason === null) return
      await adminAPI.verifyAdvocate(id, { action, reason: reason || '' })
      setAdvocates((items) => items.filter((advocate) => advocate.id !== id))
      toast.success(action === 'approve' ? t('Approved!', 'स्वीकृत!') : t('Rejected', 'अस्वीकृत'))
    } catch {
      toast.error(t('Failed', 'विफल'))
    } finally {
      setVerifying(null)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={28} className="animate-spin text-gold-500" /></div>

  return (
    <div>
      <h1 className="font-display font-bold text-3xl text-navy-900 mb-6">
        {t('Pending Advocates', 'लंबित वकील')}
        {advocates.length > 0 && <span className="ml-3 badge bg-amber-100 text-amber-700 border-amber-200">{advocates.length}</span>}
      </h1>

      {advocates.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle size={40} className="text-emerald-400 mx-auto mb-3" />
          <p className="text-navy-900/50">{t('No pending verifications', 'कोई लंबित सत्यापन नहीं')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {advocates.map((advocate) => (
            <div key={advocate.id} className="bg-white rounded-2xl border border-navy-900/8 p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 navy-gradient rounded-2xl flex items-center justify-center text-white font-bold text-xl">
                  {advocate.user?.full_name?.[0]}
                </div>
                <div className="flex-1">
                  <div className="font-display font-bold text-navy-900 text-lg">{advocate.user?.full_name}</div>
                  <div className="text-navy-900/50 text-sm">{advocate.user?.email}</div>
                  <div className="text-xs text-navy-900/40 mt-0.5">{t('Registered', 'पंजीकृत')} {timeAgo(advocate.created_at, language)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4 text-sm">
                {advocate.experience_years && (
                  <div className="bg-navy-900/4 rounded-xl p-3">
                    <div className="text-xs text-navy-900/50 mb-0.5">{t('Experience', 'अनुभव')}</div>
                    <div className="font-medium text-navy-900">{advocate.experience_years} {t('years', 'वर्ष')}</div>
                  </div>
                )}
                {advocate.bar_council_number && (
                  <div className="bg-navy-900/4 rounded-xl p-3">
                    <div className="text-xs text-navy-900/50 mb-0.5">{t('Bar Council No.', 'बार काउंसिल नंबर')}</div>
                    <div className="font-medium text-navy-900">{advocate.bar_council_number}</div>
                  </div>
                )}
                {advocate.city && (
                  <div className="bg-navy-900/4 rounded-xl p-3">
                    <div className="text-xs text-navy-900/50 mb-0.5">{t('Location', 'स्थान')}</div>
                    <div className="font-medium text-navy-900">{advocate.city}, {translateState(advocate.state, language)}</div>
                  </div>
                )}
              </div>

              {advocate.specializations?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {advocate.specializations.map((specialization) => (
                    <span key={specialization} className="badge-gold text-xs">{translateSpecialization(specialization, language)}</span>
                  ))}
                </div>
              )}

              {advocate.documents?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {advocate.documents.map((document) => (
                    <a key={document.id} href={document.file_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs hover:bg-blue-100 transition-all">
                      📄 {document.doc_type?.replace(/_/g, ' ')}
                    </a>
                  ))}
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-navy-900/6">
                <button onClick={() => verify(advocate.id, 'approve')} disabled={verifying === advocate.id} className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-xl font-medium transition-all">
                  {verifying === advocate.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                  {t('Approve and Verify', 'स्वीकृत और सत्यापित करें')}
                </button>
                <button onClick={() => verify(advocate.id, 'reject')} disabled={verifying === advocate.id} className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-medium transition-all">
                  <XCircle size={16} />{t('Reject', 'अस्वीकृत')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

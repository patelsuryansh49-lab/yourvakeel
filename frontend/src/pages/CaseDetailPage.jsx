import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ChevronLeft, Scale, Plus, Loader2, FileText, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { caseAPI, aiAPI } from '../utils/api'
import { useAuthStore, useLanguageStore } from '../store'
import { formatDate, formatCurrency } from '../utils/helpers'
import { StatusBadge, Avatar } from '../components/ui'
import { pickText, translateUpdateType } from '../utils/i18n'

export default function CaseDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { language } = useLanguageStore()
  const [caseData, setCaseData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showUpdateForm, setShowUpdateForm] = useState(false)
  const [aiStrategy, setAiStrategy] = useState(null)
  const [gettingStrategy, setGettingStrategy] = useState(false)
  const [updateForm, setUpdateForm] = useState({ title: '', description: '', update_type: 'note', hearing_date: '' })
  const [submitting, setSubmitting] = useState(false)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    caseAPI.get(id)
      .then(({ data }) => {
        setCaseData(data.case)
        if (data.case.ai_strategy) setAiStrategy(data.case.ai_strategy)
      })
      .finally(() => setLoading(false))
  }, [id])

  const addUpdate = async () => {
    if (!updateForm.description.trim()) return toast.error(t('Description required', 'विवरण आवश्यक है'))
    setSubmitting(true)
    try {
      const { data } = await caseAPI.addUpdate(id, updateForm)
      setCaseData((current) => ({ ...current, updates: [data.update, ...(current.updates || [])] }))
      setShowUpdateForm(false)
      setUpdateForm({ title: '', description: '', update_type: 'note', hearing_date: '' })
      toast.success(t('Update added', 'अपडेट जोड़ दिया गया'))
    } catch {
      toast.error(t('Failed to add update', 'अपडेट जोड़ने में विफल'))
    } finally {
      setSubmitting(false)
    }
  }

  const getAIStrategy = async () => {
    setGettingStrategy(true)
    try {
      const { data } = await aiAPI.caseStrategy({
        case_id: id,
        brief: `${caseData.title}: ${caseData.description}`,
      })
      setAiStrategy(data.strategy)
    } catch {
      toast.error(t('AI strategy unavailable', 'एआई रणनीति उपलब्ध नहीं है'))
    } finally {
      setGettingStrategy(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-gold-500" /></div>
  if (!caseData) return <div className="page-container py-12 text-center text-navy-900/50">{t('Case not found', 'केस नहीं मिला')}</div>

  const otherParty = user.role === 'client' ? caseData.advocate?.user : caseData.client
  const isAdvocate = user.role === 'advocate'

  return (
    <div className="page-container py-8 max-w-3xl">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-navy-900/50 hover:text-navy-900 text-sm mb-6 transition-all">
        <ChevronLeft size={18} />{t('Back to Cases', 'केस पर वापस जाएं')}
      </button>

      <div className="card p-6 mb-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="font-display font-bold text-2xl text-navy-900 mb-1">{caseData.title}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-navy-900/50">
              <span>{caseData.case_type}</span>
              {caseData.court_name && <span>• {caseData.court_name}</span>}
              <span>• {t('Created', 'बनाया गया')} {formatDate(caseData.created_at, language)}</span>
            </div>
          </div>
          <StatusBadge status={caseData.status} className="shrink-0" />
        </div>

        {caseData.description && (
          <p className="text-navy-900/70 text-sm leading-relaxed mb-4">{caseData.description}</p>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-navy-900/6">
          <div>
            <div className="text-xs text-navy-900/40 mb-1">{isAdvocate ? t('Client', 'क्लाइंट') : t('Advocate', 'वकील')}</div>
            <div className="flex items-center gap-2">
              <Avatar src={otherParty?.avatar_url} name={otherParty?.full_name} size={7} />
              <span className="text-sm font-medium text-navy-900">{otherParty?.full_name}</span>
            </div>
          </div>
          {caseData.agreed_fee && (
            <div>
              <div className="text-xs text-navy-900/40 mb-1">{t('Agreed Fee', 'सहमति शुल्क')}</div>
              <div className="font-semibold text-navy-900">{formatCurrency(caseData.agreed_fee)}</div>
            </div>
          )}
          {caseData.next_hearing_date && (
            <div>
              <div className="text-xs text-navy-900/40 mb-1">{t('Next Hearing', 'अगली सुनवाई')}</div>
              <div className="font-semibold text-navy-900">{formatDate(caseData.next_hearing_date, language)}</div>
            </div>
          )}
        </div>
      </div>

      {!aiStrategy ? (
        <button onClick={getAIStrategy} disabled={gettingStrategy} className="w-full mb-5 p-4 rounded-2xl border-2 border-dashed border-gold-300/50 text-center hover:border-gold-400 hover:bg-gold-500/4 transition-all">
          {gettingStrategy
            ? <span className="flex items-center justify-center gap-2 text-sm text-navy-900/60"><Loader2 size={16} className="animate-spin" />{t('Generating AI Strategy…', 'एआई रणनीति बन रही है…')}</span>
            : <span className="text-sm text-gold-600 font-medium">✨ {t('Get AI Case Strategy Analysis', 'एआई केस रणनीति विश्लेषण प्राप्त करें')}</span>
          }
        </button>
      ) : (
        <div className="card p-5 mb-5 border-l-4 border-gold-500">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">✨</span>
            <h3 className="font-semibold text-navy-900">{t('AI Case Strategy', 'एआई केस रणनीति')}</h3>
          </div>
          <div className="text-sm text-navy-900/70 leading-relaxed whitespace-pre-line">{aiStrategy}</div>
        </div>
      )}

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-navy-900">{t('Case Updates', 'केस अपडेट')} ({caseData.updates?.length || 0})</h3>
          {isAdvocate && (
            <button onClick={() => setShowUpdateForm(!showUpdateForm)} className="flex items-center gap-1.5 text-sm text-gold-600 font-medium hover:text-gold-500 transition-all">
              <Plus size={16} />{t('Add Update', 'अपडेट जोड़ें')}
            </button>
          )}
        </div>

        {showUpdateForm && (
          <div className="bg-navy-900/4 rounded-xl p-4 mb-4 space-y-3">
            <select value={updateForm.update_type} onChange={(event) => setUpdateForm((current) => ({ ...current, update_type: event.target.value }))} className="input-field text-sm">
              {['note', 'hearing', 'filing', 'document'].map((type) => (
                <option key={type} value={type}>{translateUpdateType(type, language)}</option>
              ))}
            </select>
            <input value={updateForm.title} onChange={(event) => setUpdateForm((current) => ({ ...current, title: event.target.value }))} placeholder={t('Update title', 'अपडेट शीर्षक')} className="input-field text-sm" />
            <textarea value={updateForm.description} onChange={(event) => setUpdateForm((current) => ({ ...current, description: event.target.value }))} placeholder={t('Describe the update…', 'अपडेट का विवरण लिखें…')} rows={3} className="input-field text-sm resize-none" />
            {updateForm.update_type === 'hearing' && (
              <input type="date" value={updateForm.hearing_date} onChange={(event) => setUpdateForm((current) => ({ ...current, hearing_date: event.target.value }))} className="input-field text-sm" />
            )}
            <div className="flex gap-2">
              <button onClick={addUpdate} disabled={submitting} className="btn-primary text-sm py-2 flex-1">
                {submitting ? <Loader2 size={14} className="animate-spin mx-auto" /> : t('Add Update', 'अपडेट जोड़ें')}
              </button>
              <button onClick={() => setShowUpdateForm(false)} className="btn-outline text-sm py-2 flex-1">{t('Cancel', 'रद्द करें')}</button>
            </div>
          </div>
        )}

        {caseData.updates?.length === 0 ? (
          <div className="text-center py-8 text-navy-900/40 text-sm">{t('No updates yet', 'अभी तक कोई अपडेट नहीं')}</div>
        ) : (
          <div className="space-y-4">
            {caseData.updates?.map((update) => (
              <div key={update.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 bg-gold-500/10 rounded-xl flex items-center justify-center shrink-0">
                    {update.update_type === 'hearing'
                      ? <Clock size={14} className="text-gold-600" />
                      : update.update_type === 'document'
                        ? <FileText size={14} className="text-gold-600" />
                        : <Scale size={14} className="text-gold-600" />
                    }
                  </div>
                  <div className="w-px bg-navy-900/8 flex-1 mt-1" />
                </div>
                <div className="flex-1 pb-4">
                  {update.title && <div className="font-semibold text-navy-900 text-sm">{update.title}</div>}
                  <p className="text-navy-900/70 text-sm mt-0.5">{update.description}</p>
                  <div className="text-xs text-navy-900/40 mt-1.5">{formatDate(update.created_at, language)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { ChevronLeft, Calendar, Clock, CreditCard, Wallet, Loader2, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { advocateAPI, consultationAPI, paymentAPI, walletAPI } from '../utils/api'
import { useLanguageStore } from '../store'
import { formatCurrency, razorpayCheckout, CONSULTATION_TYPES } from '../utils/helpers'
import { Avatar } from '../components/ui'
import {
  pickText,
  translateCaseCategory,
  translateConsultationType,
  translateConsultationTypeDescription,
  translateSpecialization,
} from '../utils/i18n'

export default function BookingPage() {
  const { advocateId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { language } = useLanguageStore()

  const [advocate, setAdvocate] = useState(null)
  const [walletBalance, setWalletBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const t = (english, hindi) => pickText(language, english, hindi)

  const [form, setForm] = useState({
    type: searchParams.get('type') || 'chat',
    scheduled_date: '',
    scheduled_time: '',
    duration: 30,
    legal_issue_category: '',
    brief_description: '',
    paymentMethod: 'razorpay',
  })

  useEffect(() => {
    Promise.all([
      advocateAPI.get(advocateId),
      walletAPI.balance(),
    ]).then(([advocateResponse, walletResponse]) => {
      setAdvocate(advocateResponse.data.advocate)
      setWalletBalance(walletResponse.data.balance)
    }).finally(() => setLoading(false))
  }, [advocateId])

  const getRateForType = (type) => {
    if (!advocate) return 0
    const rates = {
      chat: advocate.chat_rate_per_min,
      audio: advocate.audio_rate_per_min,
      video: advocate.video_rate_per_min,
    }
    return rates[type] || 0
  }

  const getTotal = () => {
    if (!advocate) return 0
    const flat = advocate.consultation_flat_rate || 0
    const perMinute = getRateForType(form.type) * form.duration
    return flat || perMinute || 0
  }

  const total = getTotal()

  const handleBook = async () => {
    if (!form.legal_issue_category) return toast.error(t('Please select your legal issue category', 'कृपया कानूनी समस्या की श्रेणी चुनें'))
    if (!form.brief_description?.trim()) return toast.error(t('Please describe your legal issue briefly', 'कृपया अपनी कानूनी समस्या संक्षेप में लिखें'))

    setSubmitting(true)
    try {
      const { data: consultationData } = await consultationAPI.create({
        advocate_id: advocateId,
        type: form.type,
        scheduled_at: form.scheduled_date && form.scheduled_time
          ? new Date(`${form.scheduled_date}T${form.scheduled_time}`).toISOString()
          : null,
        legal_issue_category: form.legal_issue_category,
        brief_description: form.brief_description,
        flat_rate: total,
      })

      const consultation = consultationData.consultation

      if (total <= 0) {
        setSuccess(true)
        return
      }

      if (form.paymentMethod === 'wallet') {
        if (walletBalance < total) return toast.error(t('Insufficient wallet balance', 'वॉलेट बैलेंस पर्याप्त नहीं है'))
        await walletAPI.debit({
          amount: total,
          description: `Consultation with ${advocate.user?.full_name}`,
          reference_id: consultation.id,
          reference_type: 'consultation',
        })
        setSuccess(true)
        setTimeout(() => navigate(`/consultations/${consultation.id}`), 2000)
        return
      }

      const { data: order } = await paymentAPI.createOrder({
        amount: total,
        payment_type: 'consultation',
        consultation_id: consultation.id,
      })

      razorpayCheckout({
        orderId: order.order_id,
        amount: order.amount,
        description: `${t('Legal Consultation', 'कानूनी परामर्श')} - ${form.type}`,
        onSuccess: async (response) => {
          try {
            await paymentAPI.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              payment_db_id: order.payment_id,
            })
            setSuccess(true)
            setTimeout(() => navigate(`/consultations/${consultation.id}`), 2000)
          } catch {
            toast.error(t('Payment verification failed', 'भुगतान सत्यापन विफल'))
          }
        },
        onError: (message) => toast.error(message || t('Payment failed', 'भुगतान विफल')),
      })
    } catch (error) {
      toast.error(error.response?.data?.error || t('Booking failed', 'बुकिंग विफल'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 size={32} className="animate-spin text-gold-500" /></div>

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
          <CheckCircle size={36} className="text-emerald-500" />
        </div>
        <h2 className="font-display font-bold text-2xl text-navy-900 mb-2">{t('Consultation Booked!', 'परामर्श बुक हो गया!')}</h2>
        <p className="text-navy-900/50 mb-6">{t('Your consultation has been confirmed. Redirecting…', 'आपका परामर्श पुष्टि हो गया है। रीडायरेक्ट किया जा रहा है…')}</p>
        <button onClick={() => navigate('/dashboard')} className="btn-primary">{t('Go to Dashboard', 'डैशबोर्ड पर जाएं')}</button>
      </div>
    )
  }

  return (
    <div className="page-container py-8 max-w-2xl">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-navy-900/50 hover:text-navy-900 text-sm mb-6 transition-all">
        <ChevronLeft size={18} />{t('Back', 'वापस')}
      </button>

      <h1 className="section-title mb-2">{t('Book Consultation', 'परामर्श बुक करें')}</h1>
      <p className="text-navy-900/50 mb-6">{t('Fill in the details to confirm your booking', 'बुकिंग की पुष्टि के लिए विवरण भरें')}</p>

      <div className="card p-4 mb-6 flex items-center gap-4">
        <Avatar src={advocate?.user?.avatar_url} name={advocate?.user?.full_name} size={12} />
        <div>
          <div className="font-semibold text-navy-900">{advocate?.user?.full_name}</div>
          <div className="text-sm text-navy-900/50">
            {advocate?.specializations?.slice(0, 2).map((value) => translateSpecialization(value, language)).join(' • ')}
          </div>
        </div>
        <div className="ml-auto text-right">
          <div className="font-bold text-navy-900">{formatCurrency(advocate?.consultation_flat_rate)}</div>
          <div className="text-xs text-navy-900/40">{t('per consultation', 'प्रति परामर्श')}</div>
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <label className="text-sm font-semibold text-navy-900 mb-3 block">{t('Consultation Type', 'परामर्श का प्रकार')}</label>
          <div className="grid grid-cols-3 gap-3">
            {CONSULTATION_TYPES.map(({ value, icon }) => {
              const rate = getRateForType(value)
              return (
                <button key={value} onClick={() => setForm((current) => ({ ...current, type: value }))} className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                  form.type === value ? 'border-gold-500 bg-gold-500/6' : 'border-navy-900/10 bg-white hover:border-navy-900/25'
                }`}>
                  <span className="text-xl">{icon}</span>
                  <span className="text-sm font-medium text-navy-900">{translateConsultationType(value, language)}</span>
                  <span className="text-[11px] text-navy-900/50 text-center">{translateConsultationTypeDescription(value, language)}</span>
                  {rate > 0 && <span className="text-xs text-navy-900/50">{formatCurrency(rate)}/{t('min', 'मिनट')}</span>}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-semibold text-navy-900 mb-2 block"><Calendar size={14} className="inline mr-1" />{t('Preferred Date', 'पसंदीदा तारीख')}</label>
            <input type="date" value={form.scheduled_date} onChange={(event) => setForm((current) => ({ ...current, scheduled_date: event.target.value }))} min={new Date().toISOString().split('T')[0]} className="input-field" />
          </div>
          <div>
            <label className="text-sm font-semibold text-navy-900 mb-2 block"><Clock size={14} className="inline mr-1" />{t('Preferred Time', 'पसंदीदा समय')}</label>
            <input type="time" value={form.scheduled_time} onChange={(event) => setForm((current) => ({ ...current, scheduled_time: event.target.value }))} className="input-field" />
          </div>
        </div>

        <div>
          <label className="text-sm font-semibold text-navy-900 mb-2 block">{t('Legal Issue Category *', 'कानूनी समस्या श्रेणी *')}</label>
          <select value={form.legal_issue_category} onChange={(event) => setForm((current) => ({ ...current, legal_issue_category: event.target.value }))} className="input-field">
            <option value="">{t('Select category', 'श्रेणी चुनें')}</option>
            {['Criminal', 'Civil', 'Family', 'Property', 'Corporate', 'Labour', 'Consumer', 'Cyber', 'Other'].map((category) => (
              <option key={category} value={category}>{translateCaseCategory(category, language)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-semibold text-navy-900 mb-2 block">{t('Brief Description *', 'संक्षिप्त विवरण *')}</label>
          <textarea value={form.brief_description} onChange={(event) => setForm((current) => ({ ...current, brief_description: event.target.value }))} rows={3} placeholder={t('Briefly describe your legal issue…', 'अपनी कानूनी समस्या संक्षेप में लिखें…')} className="input-field resize-none" />
        </div>

        {total > 0 && (
          <div>
            <label className="text-sm font-semibold text-navy-900 mb-3 block">{t('Payment Method', 'भुगतान का तरीका')}</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'razorpay', label: t('Pay Online', 'ऑनलाइन भुगतान'), icon: CreditCard, desc: t('UPI, Card, Net Banking', 'UPI, कार्ड, नेट बैंकिंग') },
                { value: 'wallet', label: 'yourvakeel Wallet', icon: Wallet, desc: t(`Balance: ${formatCurrency(walletBalance)}`, `बैलेंस: ${formatCurrency(walletBalance)}`) },
              ].map(({ value, label, icon: Icon, desc }) => (
                <button key={value} onClick={() => setForm((current) => ({ ...current, paymentMethod: value }))} className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${
                  form.paymentMethod === value ? 'border-gold-500 bg-gold-500/6' : 'border-navy-900/10 bg-white hover:border-navy-900/25'
                }`}>
                  <Icon size={20} className="text-navy-900/60 shrink-0" />
                  <div>
                    <div className="font-medium text-navy-900 text-sm">{label}</div>
                    <div className="text-xs text-navy-900/50">{desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="bg-navy-900/4 rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-navy-900/60">{t('Consultation Fee', 'परामर्श शुल्क')}</span>
            <span className="font-medium">{formatCurrency(total)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-navy-900/60">{t('Platform Commission', 'प्लेटफॉर्म कमीशन')}</span>
            <span className="text-navy-900/60">{t('20% included', '20% शामिल')}</span>
          </div>
          <div className="flex justify-between font-bold text-navy-900 pt-2 border-t border-navy-900/10">
            <span>{t('Total', 'कुल')}</span>
            <span className="text-gold-600">{formatCurrency(total)}</span>
          </div>
        </div>

        <button onClick={handleBook} disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2 py-4 text-base">
          {submitting
            ? <><Loader2 size={18} className="animate-spin" />{t('Processing…', 'प्रोसेस हो रहा है…')}</>
            : <>{t('Confirm Booking', 'बुकिंग की पुष्टि करें')} — {formatCurrency(total)}</>
          }
        </button>
      </div>
    </div>
  )
}

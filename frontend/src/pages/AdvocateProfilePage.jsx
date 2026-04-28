import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Star, MapPin, CheckCircle2, Award, Users, ChevronLeft, Briefcase,
  BookOpen, Scale, Loader2
} from 'lucide-react'
import { advocateAPI } from '../utils/api'
import { useAuthStore, useLanguageStore } from '../store'
import { formatCurrency, formatDate, CONSULTATION_TYPES } from '../utils/helpers'
import { StarRating, Avatar } from '../components/ui'
import {
  pickText,
  translateConsultationType,
  translateConsultationTypeDescription,
  translateSpecialization,
  translateState,
} from '../utils/i18n'
import toast from 'react-hot-toast'

export default function AdvocateProfilePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuthStore()
  const { language } = useLanguageStore()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('about')
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    advocateAPI.get(id)
      .then(({ data: response }) => setData(response))
      .catch(() => toast.error(t('Advocate not found', 'वकील नहीं मिला')))
      .finally(() => setLoading(false))
  }, [id, language])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 size={32} className="animate-spin text-gold-500" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="page-container py-16 text-center">
        <Scale size={48} className="text-navy-900/20 mx-auto mb-4" />
        <h2 className="font-display font-bold text-2xl text-navy-900 mb-2">{t('Advocate Not Found', 'वकील नहीं मिला')}</h2>
        <Link to="/advocates" className="btn-primary mt-4 inline-flex">{t('Browse Advocates', 'वकील देखें')}</Link>
      </div>
    )
  }

  const { advocate, reviews, available_slots } = data
  const advocateUser = advocate.user

  const handleBookConsultation = (type) => {
    if (!isAuthenticated) {
      toast.error(t('Please login to book a consultation', 'परामर्श बुक करने के लिए लॉगिन करें'))
      navigate('/login')
      return
    }
    if (user?.role === 'advocate') {
      toast.error(t('Advocates cannot book consultations', 'वकील परामर्श बुक नहीं कर सकते'))
      return
    }
    navigate(`/book/${advocate.id}?type=${type}`)
  }

  const location = [advocate.city, advocate.state ? translateState(advocate.state, language) : null].filter(Boolean).join(', ')

  return (
    <div className="page-container py-6 md:py-10">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-navy-900/50 hover:text-navy-900 text-sm mb-6 transition-all">
        <ChevronLeft size={18} />
        {t('Back to Advocates', 'वकीलों पर वापस जाएं')}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="card p-6">
            <div className="flex gap-5">
              <div className="relative shrink-0">
                <Avatar src={advocateUser?.avatar_url} name={advocateUser?.full_name} size={20} />
                {advocate.is_online && (
                  <span className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="font-display font-bold text-2xl text-navy-900">{advocateUser?.full_name}</h1>
                      <CheckCircle2 size={18} className="text-gold-500 shrink-0" />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1">
                      <span className="text-navy-900/60 text-sm">{advocate.experience_years}+ {t('years experience', 'वर्ष अनुभव')}</span>
                      {location && (
                        <span className="flex items-center gap-1 text-navy-900/50 text-sm">
                          <MapPin size={13} />{location}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1.5 justify-end">
                      <Star size={18} className="text-gold-500 fill-gold-500" />
                      <span className="font-display font-bold text-xl text-navy-900">
                        {advocate.rating_average ? advocate.rating_average.toFixed(1) : '—'}
                      </span>
                    </div>
                    <p className="text-xs text-navy-900/40">{advocate.rating_count || 0} {t('reviews', 'रिव्यू')}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-3">
                  {advocate.specializations?.map((specialization) => (
                    <span key={specialization} className="badge-gold text-xs">{translateSpecialization(specialization, language)}</span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-navy-900/6">
                  <div className="flex items-center gap-1.5 text-sm text-navy-900/60">
                    <Users size={15} className="text-gold-500" />
                    {advocate.total_consultations || 0} {t('consultations', 'परामर्श')}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-navy-900/60">
                    <Briefcase size={15} className="text-gold-500" />
                    {advocate.total_cases || 0} {t('cases', 'केस')}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-navy-900/60">
                    <BookOpen size={15} className="text-gold-500" />
                    {advocate.languages_spoken?.join(', ')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-1 bg-white rounded-xl p-1.5 border border-navy-900/8 shadow-sm">
            {[
              { id: 'about', label: t('About', 'परिचय') },
              { id: 'reviews', label: `${t('Reviews', 'रिव्यू')} (${advocate.rating_count || 0})` },
              { id: 'availability', label: t('Availability', 'उपलब्धता') },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id ? 'bg-navy-900 text-white shadow-sm' : 'text-navy-700 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'about' && (
            <div className="card p-6 space-y-5">
              {advocate.bio && (
                <div>
                  <h3 className="font-semibold text-navy-900 mb-2">{t('About', 'परिचय')}</h3>
                  <p className="text-navy-900/70 text-sm leading-relaxed">{advocate.bio}</p>
                </div>
              )}
              {advocate.education && (
                <div>
                  <h3 className="font-semibold text-navy-900 mb-2 flex items-center gap-2">
                    <Award size={16} className="text-gold-500" />{t('Education', 'शिक्षा')}
                  </h3>
                  <p className="text-navy-900/70 text-sm">{advocate.education}</p>
                </div>
              )}
              {advocate.courts_practiced?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-navy-900 mb-2 flex items-center gap-2">
                    <Scale size={16} className="text-gold-500" />{t('Courts Practiced', 'अभ्यास किए गए न्यायालय')}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {advocate.courts_practiced.map((court) => (
                      <span key={court} className="badge-navy text-xs">{court}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-4">
              {reviews?.length === 0 ? (
                <div className="card p-8 text-center text-navy-900/40">{t('No reviews yet', 'अभी तक कोई रिव्यू नहीं')}</div>
              ) : (
                reviews?.map((review) => (
                  <div key={review.id} className="card p-5">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={review.client?.avatar_url} name={review.client?.full_name} size={9} />
                        <div>
                          <div className="font-semibold text-navy-900 text-sm">{review.client?.full_name}</div>
                          <div className="text-xs text-navy-900/40">{formatDate(review.created_at, language)}</div>
                        </div>
                      </div>
                      <StarRating rating={review.rating} size="sm" />
                    </div>
                    <p className="text-navy-900/70 text-sm leading-relaxed">{review.review_text}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'availability' && (
            <div className="card p-6">
              <h3 className="font-semibold text-navy-900 mb-4">{t('Available Slots', 'उपलब्ध स्लॉट')}</h3>
              {available_slots?.length === 0 ? (
                <p className="text-navy-900/40 text-sm">{t('No slots available. Book a custom consultation time.', 'कोई स्लॉट उपलब्ध नहीं है। कस्टम परामर्श समय बुक करें।')}</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {available_slots?.map((slot) => (
                    <div key={slot.id} className="p-3 rounded-xl border border-gold-300/40 bg-gold-500/4 text-center">
                      <div className="font-semibold text-navy-900 text-sm">{formatDate(slot.date, language)}</div>
                      <div className="text-xs text-navy-900/50 mt-0.5">{slot.start_time} - {slot.end_time}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5 sticky top-20">
            <h3 className="font-display font-semibold text-navy-900 text-lg mb-4">{t('Book Consultation', 'परामर्श बुक करें')}</h3>

            <div className="space-y-3">
              {CONSULTATION_TYPES.map(({ value, icon }) => {
                const rateMap = {
                  chat: advocate.chat_rate_per_min,
                  audio: advocate.audio_rate_per_min,
                  video: advocate.video_rate_per_min,
                }
                const rate = rateMap[value]

                return (
                  <button
                    key={value}
                    onClick={() => handleBookConsultation(value)}
                    className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-navy-900/8 hover:border-gold-300 hover:bg-gold-500/4 transition-all group text-left"
                  >
                    <span className="text-2xl">{icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-navy-900 text-sm">{translateConsultationType(value, language)}</div>
                      <div className="text-xs text-navy-900/50">{translateConsultationTypeDescription(value, language)}</div>
                    </div>
                    <div className="text-right shrink-0">
                      {rate > 0
                        ? <div className="font-bold text-navy-900 text-sm">{formatCurrency(rate)}<span className="font-normal text-navy-900/40">/{t('min', 'मिनट')}</span></div>
                        : <div className="font-bold text-navy-900 text-sm">{formatCurrency(advocate.consultation_flat_rate)}</div>
                      }
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-navy-900/8">
              <button onClick={() => handleBookConsultation('case')} className="w-full btn-secondary flex items-center justify-center gap-2 py-3">
                <Briefcase size={16} />
                {t('Hire for Case', 'केस के लिए नियुक्त करें')}
                {advocate.case_hire_starting_fee > 0 && (
                  <span className="text-white/60 text-xs">{t('from', 'शुरू')} {formatCurrency(advocate.case_hire_starting_fee)}</span>
                )}
              </button>
            </div>

            <div className={`mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium ${
              advocate.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}>
              <span className={`w-2 h-2 rounded-full ${advocate.is_available ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
              {advocate.is_available ? t('Available Now', 'अभी उपलब्ध') : t('Not Available Right Now', 'अभी उपलब्ध नहीं')}
            </div>

            {advocate.consultation_flat_rate > 0 && (
              <div className="mt-4 p-4 bg-navy-900/4 rounded-xl">
                <p className="text-xs font-medium text-navy-900/60 mb-2">{t('Pricing Summary', 'शुल्क सारांश')}</p>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-navy-900/60">{t('Consultation Fee', 'परामर्श शुल्क')}</span>
                    <span className="font-semibold">{formatCurrency(advocate.consultation_flat_rate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-900/60">{t('Platform Fee', 'प्लेटफॉर्म शुल्क')}</span>
                    <span className="text-emerald-600 text-xs font-medium">{t('Included', 'शामिल')}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

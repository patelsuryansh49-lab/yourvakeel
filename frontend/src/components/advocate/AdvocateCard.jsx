import { Link } from 'react-router-dom'
import { Star, MessageSquare, CheckCircle2 } from 'lucide-react'
import { formatCurrency } from '../../utils/helpers'
import { Avatar } from '../ui'
import { useLanguageStore } from '../../store'
import { pickText, translateSpecialization } from '../../utils/i18n'

export default function AdvocateCard({ advocate, compact = false }) {
  const { language } = useLanguageStore()
  const { user } = advocate
  const specs = advocate.specializations?.slice(0, 2) || []
  const t = (english, hindi) => pickText(language, english, hindi)

  return (
    <Link to={`/advocates/${advocate.id}`} className="card p-5 block hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      <div className="flex gap-4">
        <div className="relative shrink-0">
          <Avatar src={user?.avatar_url} name={user?.full_name} size={14} />
          {advocate.is_online && (
            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-white" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-display font-semibold text-navy-900 text-base leading-tight truncate">
                  {user?.full_name}
                </h3>
                <CheckCircle2 size={14} className="text-gold-500 shrink-0" />
              </div>
              <p className="text-xs text-navy-900/50 mt-0.5">
                {advocate.experience_years}+ {t('yrs', 'वर्ष')} • {advocate.city || t('India', 'भारत')}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="flex items-center gap-1 justify-end">
                <Star size={13} className="text-gold-500 fill-gold-500" />
                <span className="text-sm font-semibold text-navy-900">
                  {advocate.rating_average ? advocate.rating_average.toFixed(1) : '—'}
                </span>
              </div>
              <p className="text-[10px] text-navy-900/40">{advocate.rating_count || 0} {t('reviews', 'रिव्यू')}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 mt-2">
            {specs.map((specialization) => (
              <span key={specialization} className="badge-gold text-[10px] px-2 py-0.5">
                {translateSpecialization(specialization, language)}
              </span>
            ))}
            {advocate.specializations?.length > 2 && (
              <span className="badge-navy text-[10px] px-2 py-0.5">+{advocate.specializations.length - 2}</span>
            )}
          </div>

          {!compact && (
            <>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-navy-900/6">
                <div>
                  <span className="font-display font-bold text-navy-900 text-base">
                    {formatCurrency(advocate.consultation_flat_rate)}
                  </span>
                  <span className="text-navy-900/40 text-xs"> / {t('consultation', 'परामर्श')}</span>
                </div>
                <div className="flex items-center gap-2">
                  {advocate.chat_rate_per_min > 0 && (
                    <span className="text-xs text-navy-900/50 flex items-center gap-1">
                      <MessageSquare size={11} />{formatCurrency(advocate.chat_rate_per_min)}/{t('min', 'मिनट')}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 mt-3">
                <div className="btn-primary text-xs py-2 flex-1 text-center pointer-events-none">
                  {t('Book Consultation', 'परामर्श बुक करें')}
                </div>
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-navy-900/6 text-navy-700">
                  {advocate.is_available
                    ? <span className="text-xs font-medium text-emerald-600">{t('Available', 'उपलब्ध')}</span>
                    : <span className="text-xs text-navy-900/40">{t('Busy', 'व्यस्त')}</span>
                  }
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Link>
  )
}

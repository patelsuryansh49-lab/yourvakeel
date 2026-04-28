import { STATUS_COLORS, getInitials } from '../../utils/helpers'
import { useLanguageStore } from '../../store'
import { translateStatus } from '../../utils/i18n'

export function StarRating({ rating = 0, max = 5, size = 'sm', interactive = false, onChange }) {
  const sizes = { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg' }
  return (
    <div className={`star-rating ${sizes[size]}`}>
      {Array.from({ length: max }).map((_, index) => (
        <span
          key={index}
          className={`${index < Math.round(rating) ? 'star-filled' : 'star-empty'} ${interactive ? 'cursor-pointer' : ''}`}
          onClick={() => interactive && onChange?.(index + 1)}
        >
          ★
        </span>
      ))}
    </div>
  )
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`card p-5 space-y-4 ${className}`}>
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-2xl shimmer" />
        <div className="flex-1 space-y-2">
          <div className="h-4 shimmer rounded-lg w-3/4" />
          <div className="h-3 shimmer rounded-lg w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 shimmer rounded-lg" />
        <div className="h-3 shimmer rounded-lg w-4/5" />
      </div>
      <div className="flex gap-2">
        <div className="h-8 shimmer rounded-xl flex-1" />
        <div className="h-8 shimmer rounded-xl flex-1" />
      </div>
    </div>
  )
}

export function StatusBadge({ status, className = '' }) {
  const { language } = useLanguageStore()
  const color = STATUS_COLORS[status] || 'bg-gray-100 text-gray-600'
  return (
    <span className={`badge border ${color} ${className}`}>{translateStatus(status, language)}</span>
  )
}

export function Avatar({ src, name, size = 10, className = '' }) {
  const sizeClass = `w-${size} h-${size}`
  return src ? (
    <img src={src} alt={name} className={`avatar ${sizeClass} ${className}`} />
  ) : (
    <div
      className={`${sizeClass} navy-gradient rounded-full flex items-center justify-center text-white font-bold shrink-0 ${className}`}
      style={{ fontSize: `${size * 0.35}rem` }}
    >
      {getInitials(name)}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-16 h-16 bg-navy-900/6 rounded-2xl flex items-center justify-center mb-4">
        <Icon size={28} className="text-navy-900/30" />
      </div>
      <h3 className="font-display font-semibold text-navy-900 text-lg mb-1">{title}</h3>
      <p className="text-navy-900/50 text-sm max-w-xs mb-6">{description}</p>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, action, back }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        {back}
        <h1 className="section-title">{title}</h1>
        {subtitle && <p className="text-navy-900/50 mt-1 text-sm">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, icon: Icon, color = 'gold', trend, className = '' }) {
  const colors = {
    gold: 'bg-gold-500/10 text-gold-600',
    navy: 'bg-navy-900/8 text-navy-700',
    green: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    blue: 'bg-blue-50 text-blue-600',
  }

  return (
    <div className={`card p-5 ${className}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-navy-900/50 uppercase tracking-wide mb-1">{label}</p>
          <p className="font-display font-bold text-2xl text-navy-900">{value}</p>
          {trend && <p className="text-xs text-emerald-600 mt-1">{trend}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  )
}

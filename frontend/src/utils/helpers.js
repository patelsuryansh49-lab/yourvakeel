import {
  formatLocalizedDate,
  formatLocalizedDuration,
  formatLocalizedTime,
  formatLocalizedTimeAgo,
} from './i18n'

export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export const formatDate = (date, language = 'en') => formatLocalizedDate(date, language)
export const formatTime = (date, language = 'en') => formatLocalizedTime(date, language)
export const timeAgo = (date, language = 'en') => formatLocalizedTimeAgo(date, language)
export const formatDuration = (minutes, language = 'en') => formatLocalizedDuration(minutes, language)

export const getInitials = (name) => {
  if (!name) return '?'
  return name.split(' ').map((word) => word[0]).join('').toUpperCase().slice(0, 2)
}

export const truncate = (str, len = 80) => {
  if (!str) return ''
  return str.length > len ? `${str.slice(0, len)}…` : str
}

export const SPECIALIZATIONS = [
  'Criminal Law',
  'Civil Law',
  'Family Law',
  'Property Law',
  'Corporate Law',
  'Constitutional Law',
  'Consumer Law',
  'Labour Law',
  'Cyber Law',
  'Tax Law',
  'Immigration Law',
  'Intellectual Property',
  'Banking & Finance',
  'Arbitration & Mediation',
  'Environmental Law',
]

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal',
]

export const CONSULTATION_TYPES = [
  { value: 'chat', label: 'Chat', icon: '💬', desc: 'Text-based consultation' },
  { value: 'audio', label: 'Audio Call', icon: '📞', desc: 'Voice consultation' },
  { value: 'video', label: 'Video Call', icon: '📹', desc: 'Face-to-face video' },
]

export const STATUS_COLORS = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  ongoing: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-navy-900/8 text-navy-700',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  open: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  on_hold: 'bg-amber-50 text-amber-700 border-amber-200',
  closed: 'bg-gray-100 text-gray-600',
  won: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lost: 'bg-red-50 text-red-700 border-red-200',
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending_verification: 'bg-amber-50 text-amber-700 border-amber-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

export const razorpayCheckout = ({ orderId, amount, name, description, onSuccess, onError }) => {
  const options = {
    key: import.meta.env.VITE_RAZORPAY_KEY_ID,
    amount,
    currency: 'INR',
    name: name || 'yourvakeel',
    description,
    image: '/logo.svg',
    order_id: orderId,
    handler: onSuccess,
    prefill: {},
    theme: { color: '#c9872a' },
    modal: {
      ondismiss: () => onError?.('Payment cancelled'),
    },
  }

  const razorpay = new window.Razorpay(options)
  razorpay.on('payment.failed', (response) => onError?.(response.error.description))
  razorpay.open()
}

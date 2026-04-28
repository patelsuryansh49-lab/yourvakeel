import { isToday, isYesterday } from 'date-fns'

export const BRAND_NAME = 'yourvakeel'

export const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
]

const localeFor = (language) => language === 'hi' ? 'hi-IN' : 'en-IN'

const lookup = (map, key, language) => {
  if (!key) return ''
  const value = map[key]
  if (!value) return key
  return language === 'hi' ? value.hi : value.en
}

const titleize = (value) =>
  value?.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()) || ''

export const pickText = (language, english, hindi) => language === 'hi' ? hindi : english

export const getBrandLine = (language) =>
  pickText(language, 'Your Legal Partner', 'आपका कानूनी साथी')

export const getAIGreeting = (language = 'en') =>
  pickText(
    language,
    'Namaskar! I am yourvakeel, your AI legal assistant. I can help with questions on Indian law across criminal, civil, family, property, corporate and other matters.\n\nHow can I assist you today?',
    'नमस्कार! मैं yourvakeel हूं, आपका एआई कानूनी सहायक। मैं भारतीय कानून से जुड़े आपराधिक, दीवानी, पारिवारिक, संपत्ति, कॉर्पोरेट और अन्य मामलों में आपकी मदद कर सकता हूं।\n\nमैं आज आपकी कैसे सहायता करूं?'
  )

const SPECIALIZATION_LABELS = {
  'Criminal Law': { en: 'Criminal Law', hi: 'आपराधिक कानून' },
  'Civil Law': { en: 'Civil Law', hi: 'दीवानी कानून' },
  'Family Law': { en: 'Family Law', hi: 'पारिवारिक कानून' },
  'Property Law': { en: 'Property Law', hi: 'संपत्ति कानून' },
  'Corporate Law': { en: 'Corporate Law', hi: 'कॉर्पोरेट कानून' },
  'Constitutional Law': { en: 'Constitutional Law', hi: 'संवैधानिक कानून' },
  'Consumer Law': { en: 'Consumer Law', hi: 'उपभोक्ता कानून' },
  'Labour Law': { en: 'Labour Law', hi: 'श्रम कानून' },
  'Cyber Law': { en: 'Cyber Law', hi: 'साइबर कानून' },
  'Tax Law': { en: 'Tax Law', hi: 'कर कानून' },
  'Immigration Law': { en: 'Immigration Law', hi: 'आव्रजन कानून' },
  'Intellectual Property': { en: 'Intellectual Property', hi: 'बौद्धिक संपदा' },
  'Banking & Finance': { en: 'Banking & Finance', hi: 'बैंकिंग और वित्त' },
  'Arbitration & Mediation': { en: 'Arbitration & Mediation', hi: 'मध्यस्थता और सुलह' },
  'Environmental Law': { en: 'Environmental Law', hi: 'पर्यावरण कानून' },
}

const STATE_LABELS = {
  'Andhra Pradesh': { en: 'Andhra Pradesh', hi: 'आंध्र प्रदेश' },
  'Arunachal Pradesh': { en: 'Arunachal Pradesh', hi: 'अरुणाचल प्रदेश' },
  Assam: { en: 'Assam', hi: 'असम' },
  Bihar: { en: 'Bihar', hi: 'बिहार' },
  Chhattisgarh: { en: 'Chhattisgarh', hi: 'छत्तीसगढ़' },
  Delhi: { en: 'Delhi', hi: 'दिल्ली' },
  Goa: { en: 'Goa', hi: 'गोवा' },
  Gujarat: { en: 'Gujarat', hi: 'गुजरात' },
  Haryana: { en: 'Haryana', hi: 'हरियाणा' },
  'Himachal Pradesh': { en: 'Himachal Pradesh', hi: 'हिमाचल प्रदेश' },
  Jharkhand: { en: 'Jharkhand', hi: 'झारखंड' },
  Karnataka: { en: 'Karnataka', hi: 'कर्नाटक' },
  Kerala: { en: 'Kerala', hi: 'केरल' },
  'Madhya Pradesh': { en: 'Madhya Pradesh', hi: 'मध्य प्रदेश' },
  Maharashtra: { en: 'Maharashtra', hi: 'महाराष्ट्र' },
  Manipur: { en: 'Manipur', hi: 'मणिपुर' },
  Meghalaya: { en: 'Meghalaya', hi: 'मेघालय' },
  Mizoram: { en: 'Mizoram', hi: 'मिजोरम' },
  Nagaland: { en: 'Nagaland', hi: 'नागालैंड' },
  Odisha: { en: 'Odisha', hi: 'ओडिशा' },
  Punjab: { en: 'Punjab', hi: 'पंजाब' },
  Rajasthan: { en: 'Rajasthan', hi: 'राजस्थान' },
  Sikkim: { en: 'Sikkim', hi: 'सिक्किम' },
  'Tamil Nadu': { en: 'Tamil Nadu', hi: 'तमिलनाडु' },
  Telangana: { en: 'Telangana', hi: 'तेलंगाना' },
  Tripura: { en: 'Tripura', hi: 'त्रिपुरा' },
  'Uttar Pradesh': { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश' },
  Uttarakhand: { en: 'Uttarakhand', hi: 'उत्तराखंड' },
  'West Bengal': { en: 'West Bengal', hi: 'पश्चिम बंगाल' },
}

const STATUS_LABELS = {
  pending: { en: 'Pending', hi: 'लंबित' },
  confirmed: { en: 'Confirmed', hi: 'पुष्ट' },
  ongoing: { en: 'Ongoing', hi: 'जारी' },
  completed: { en: 'Completed', hi: 'पूर्ण' },
  cancelled: { en: 'Cancelled', hi: 'रद्द' },
  open: { en: 'Open', hi: 'खुला' },
  in_progress: { en: 'In Progress', hi: 'प्रगति पर' },
  on_hold: { en: 'On Hold', hi: 'रुका हुआ' },
  closed: { en: 'Closed', hi: 'बंद' },
  won: { en: 'Won', hi: 'जीता' },
  lost: { en: 'Lost', hi: 'हारा' },
  verified: { en: 'Verified', hi: 'सत्यापित' },
  pending_verification: { en: 'Pending Verification', hi: 'सत्यापन लंबित' },
  rejected: { en: 'Rejected', hi: 'अस्वीकृत' },
  success: { en: 'Success', hi: 'सफल' },
}

const ROLE_LABELS = {
  client: { en: 'Client', hi: 'क्लाइंट' },
  advocate: { en: 'Advocate', hi: 'वकील' },
  admin: { en: 'Administrator', hi: 'प्रशासक' },
}

const CONSULTATION_TYPE_LABELS = {
  chat: { en: 'Chat', hi: 'चैट' },
  audio: { en: 'Audio Call', hi: 'ऑडियो कॉल' },
  video: { en: 'Video Call', hi: 'वीडियो कॉल' },
  case: { en: 'Case Hire', hi: 'केस हायर' },
}

const CONSULTATION_TYPE_DESCRIPTIONS = {
  chat: { en: 'Text-based consultation', hi: 'टेक्स्ट आधारित परामर्श' },
  audio: { en: 'Voice consultation', hi: 'आवाज परामर्श' },
  video: { en: 'Face-to-face video', hi: 'वीडियो परामर्श' },
}

const CASE_CATEGORY_LABELS = {
  Criminal: { en: 'Criminal', hi: 'आपराधिक' },
  Civil: { en: 'Civil', hi: 'दीवानी' },
  Family: { en: 'Family', hi: 'पारिवारिक' },
  Property: { en: 'Property', hi: 'संपत्ति' },
  Corporate: { en: 'Corporate', hi: 'कॉर्पोरेट' },
  Labour: { en: 'Labour', hi: 'श्रम' },
  Consumer: { en: 'Consumer', hi: 'उपभोक्ता' },
  Cyber: { en: 'Cyber', hi: 'साइबर' },
  Other: { en: 'Other', hi: 'अन्य' },
}

const UPDATE_TYPE_LABELS = {
  note: { en: 'Note', hi: 'नोट' },
  hearing: { en: 'Hearing', hi: 'सुनवाई' },
  filing: { en: 'Filing', hi: 'फाइलिंग' },
  document: { en: 'Document', hi: 'दस्तावेज़' },
}

const PAYMENT_TYPE_LABELS = {
  consultation: { en: 'Consultation', hi: 'परामर्श' },
  wallet_topup: { en: 'Wallet Top-up', hi: 'वॉलेट टॉप-अप' },
  wallet: { en: 'Wallet', hi: 'वॉलेट' },
}

export const translateSpecialization = (value, language = 'en') => lookup(SPECIALIZATION_LABELS, value, language)
export const translateState = (value, language = 'en') => lookup(STATE_LABELS, value, language)
export const translateStatus = (value, language = 'en') => lookup(STATUS_LABELS, value, language) || titleize(value)
export const translateRole = (value, language = 'en') => lookup(ROLE_LABELS, value, language) || titleize(value)
export const translateConsultationType = (value, language = 'en') => lookup(CONSULTATION_TYPE_LABELS, value, language) || titleize(value)
export const translateConsultationTypeDescription = (value, language = 'en') => lookup(CONSULTATION_TYPE_DESCRIPTIONS, value, language)
export const translateCaseCategory = (value, language = 'en') => lookup(CASE_CATEGORY_LABELS, value, language) || value
export const translateUpdateType = (value, language = 'en') => lookup(UPDATE_TYPE_LABELS, value, language) || titleize(value)
export const translatePaymentType = (value, language = 'en') => lookup(PAYMENT_TYPE_LABELS, value, language) || titleize(value)

export const formatLocalizedDate = (date, language = 'en') => {
  if (!date) return '—'
  const currentDate = new Date(date)
  const timeLabel = new Intl.DateTimeFormat(localeFor(language), {
    hour: 'numeric',
    minute: '2-digit',
  }).format(currentDate)

  if (isToday(currentDate)) {
    return pickText(language, `Today ${timeLabel}`, `आज ${timeLabel}`)
  }

  if (isYesterday(currentDate)) {
    return pickText(language, `Yesterday ${timeLabel}`, `कल ${timeLabel}`)
  }

  return new Intl.DateTimeFormat(localeFor(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(currentDate)
}

export const formatLocalizedTime = (date, language = 'en') => {
  if (!date) return ''
  return new Intl.DateTimeFormat(localeFor(language), {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(date))
}

export const formatLocalizedTimeAgo = (date, language = 'en') => {
  if (!date) return ''
  const diffSeconds = Math.round((new Date(date).getTime() - Date.now()) / 1000)
  const divisions = [
    { amount: 60, unit: 'second' },
    { amount: 60, unit: 'minute' },
    { amount: 24, unit: 'hour' },
    { amount: 7, unit: 'day' },
    { amount: 4.34524, unit: 'week' },
    { amount: 12, unit: 'month' },
    { amount: Number.POSITIVE_INFINITY, unit: 'year' },
  ]

  let duration = diffSeconds
  let unit = 'second'

  for (const division of divisions) {
    if (Math.abs(duration) < division.amount) {
      unit = division.unit
      break
    }
    duration /= division.amount
  }

  const formatter = new Intl.RelativeTimeFormat(language === 'hi' ? 'hi' : 'en', {
    numeric: 'auto',
  })

  return formatter.format(Math.round(duration), unit)
}

export const formatLocalizedDuration = (minutes, language = 'en') => {
  if (!minutes) {
    return pickText(language, '0 min', '0 मिनट')
  }

  if (minutes < 60) {
    return pickText(language, `${minutes} min`, `${minutes} मिनट`)
  }

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (!remainingMinutes) {
    return pickText(language, `${hours} hr`, `${hours} घंटा`)
  }

  return pickText(language, `${hours} hr ${remainingMinutes} min`, `${hours} घंटा ${remainingMinutes} मिनट`)
}

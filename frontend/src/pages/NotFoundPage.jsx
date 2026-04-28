import { Link } from 'react-router-dom'
import { Scale, Home } from 'lucide-react'
import { useLanguageStore } from '../store'
import { pickText } from '../utils/i18n'

export function NotFoundPage() {
  const { language } = useLanguageStore()
  const t = (english, hindi) => pickText(language, english, hindi)

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-6">
      <div className="w-20 h-20 navy-gradient rounded-3xl flex items-center justify-center mb-6">
        <Scale size={36} className="text-gold-400" />
      </div>
      <h1 className="font-display font-bold text-5xl text-navy-900 mb-2">404</h1>
      <p className="text-navy-900/60 text-lg mb-8">{t('Page not found', 'पेज नहीं मिला')}</p>
      <Link to="/" className="btn-primary flex items-center gap-2">
        <Home size={16} />{t('Back to Home', 'होम पर वापस जाएं')}
      </Link>
    </div>
  )
}

export default NotFoundPage

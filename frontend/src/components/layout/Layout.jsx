import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  Home, Search, MessageSquare, Briefcase, Wallet, User,
  Bell, Menu, X, LogOut, Scale, Sparkles, BookOpen
} from 'lucide-react'
import { useAuthStore, useUIStore, useLanguageStore } from '../../store'
import { notificationAPI } from '../../utils/api'
import { LANGUAGE_OPTIONS, pickText } from '../../utils/i18n'
import AIChat from '../ai/AIChat'
import NotificationsPanel from '../ui/NotificationsPanel'

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isAuthenticated, logout } = useAuthStore()
  const { language, setLanguage } = useLanguageStore()
  const {
    aiChatOpen,
    toggleAIChat,
    unreadNotifications,
    setUnreadNotifications,
    notificationsOpen,
    toggleNotifications,
  } = useUIStore()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      notificationAPI.list().then(({ data }) => {
        setUnreadNotifications(data.unread_count || 0)
      }).catch(() => {})
    }
  }, [isAuthenticated, setUnreadNotifications])

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(`${path}/`)
  const t = (english, hindi) => pickText(language, english, hindi)

  const navItems = isAuthenticated ? [
    { path: '/', label: t('Home', 'होम'), icon: Home, exact: true },
    { path: '/advocates', label: t('Advocates', 'वकील'), icon: Search },
    { path: '/cases', label: t('Cases', 'केस'), icon: Briefcase },
    { path: '/chat', label: t('Chat', 'चैट'), icon: MessageSquare },
    { path: '/dashboard', label: t('Dashboard', 'डैशबोर्ड'), icon: user?.role === 'advocate' ? Scale : BookOpen },
  ] : [
    { path: '/', label: t('Home', 'होम'), icon: Home, exact: true },
    { path: '/advocates', label: t('Find Advocates', 'वकील खोजें'), icon: Search },
  ]

  return (
    <div className="min-h-screen bg-[#f8f7f4]">
      <nav className="sticky top-0 z-40 glass border-b border-navy-900/8">
        <div className="page-container">
          <div className="flex items-center justify-between h-16 gap-3">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="w-9 h-9 navy-gradient rounded-xl flex items-center justify-center shadow-sm">
                <Scale size={18} className="text-gold-400" />
              </div>
              <div className="hidden sm:block">
                <span className="font-display font-bold text-xl text-navy-900">your</span>
                <span className="font-display font-bold text-xl text-gold-500">vakeel</span>
              </div>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {navItems.map(({ path, label, icon: Icon, exact }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    (exact ? location.pathname === path : isActive(path))
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'text-navy-700/70 hover:text-navy-900 hover:bg-navy-900/6'
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center rounded-xl bg-white border border-navy-900/10 p-1 shadow-sm">
                {LANGUAGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setLanguage(option.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      language === option.value
                        ? 'bg-navy-900 text-white'
                        : 'text-navy-700 hover:bg-navy-900/6'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <button
                onClick={toggleAIChat}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  aiChatOpen
                    ? 'bg-gold-500 text-navy-900'
                    : 'bg-gold-500/10 text-gold-600 hover:bg-gold-500/20 border border-gold-300/40'
                }`}
              >
                <Sparkles size={15} />
                {t('AI Assist', 'एआई सहायक')}
              </button>

              {isAuthenticated ? (
                <>
                  <button
                    onClick={toggleNotifications}
                    className="relative p-2 rounded-xl text-navy-700 hover:bg-navy-900/6 transition-all"
                    aria-label={t('Notifications', 'सूचनाएं')}
                  >
                    <Bell size={20} />
                    {unreadNotifications > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold">
                        {unreadNotifications > 9 ? '9+' : unreadNotifications}
                      </span>
                    )}
                  </button>

                  <Link to="/profile" className="flex items-center gap-2 pl-1">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="avatar w-8 h-8" />
                    ) : (
                      <div className="w-8 h-8 navy-gradient rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {user?.full_name?.[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                  </Link>
                </>
              ) : (
                <Link to="/login" className="btn-primary text-sm py-2">
                  {t('Login / Register', 'लॉगिन / रजिस्टर')}
                </Link>
              )}

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-xl text-navy-700 hover:bg-navy-900/6"
                aria-label={t('Menu', 'मेन्यू')}
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-navy-900/8 py-2">
            <div className="px-4 space-y-1">
              <div className="flex items-center rounded-xl bg-navy-900/4 p-1 mb-2">
                {LANGUAGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setLanguage(option.value)}
                    className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      language === option.value
                        ? 'bg-navy-900 text-white'
                        : 'text-navy-700'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              {navItems.map(({ path, label, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive(path) ? 'bg-navy-900 text-white' : 'text-navy-700 hover:bg-navy-900/6'
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              ))}

              <button
                onClick={() => { toggleAIChat(); setMobileMenuOpen(false) }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gold-600 hover:bg-gold-500/8"
              >
                <Sparkles size={18} />
                {t('AI Legal Assistant', 'एआई कानूनी सहायक')}
              </button>

              {isAuthenticated ? (
                <>
                  <Link
                    to="/wallet"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-navy-700 hover:bg-navy-900/6"
                  >
                    <Wallet size={18} />
                    {t('Wallet', 'वॉलेट')}
                  </Link>
                  <button
                    onClick={() => { logout(); navigate('/'); setMobileMenuOpen(false) }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={18} />
                    {t('Logout', 'लॉगआउट')}
                  </button>
                </>
              ) : null}
            </div>
          </div>
        )}
      </nav>

      <main className="pb-20 md:pb-0">
        <Outlet />
      </main>

      {isAuthenticated && (
        <nav className="mobile-bottom-nav">
          {[
            { path: '/', icon: Home, label: t('Home', 'होम'), exact: true },
            { path: '/advocates', icon: Search, label: t('Find', 'खोजें') },
            { path: '/cases', icon: Briefcase, label: t('Cases', 'केस') },
            { path: '/chat', icon: MessageSquare, label: t('Chat', 'चैट') },
            { path: '/profile', icon: User, label: t('Me', 'मैं') },
          ].map(({ path, icon: Icon, label, exact }) => {
            const active = exact ? location.pathname === path : isActive(path)
            return (
              <Link
                key={path}
                to={path}
                className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all"
              >
                <Icon size={22} className={active ? 'text-gold-500' : 'text-navy-900/40'} />
                <span className={`text-[10px] font-medium ${active ? 'text-gold-500' : 'text-navy-900/40'}`}>
                  {label}
                </span>
              </Link>
            )
          })}
        </nav>
      )}

      {aiChatOpen && <AIChat />}
      {notificationsOpen && <NotificationsPanel />}
    </div>
  )
}

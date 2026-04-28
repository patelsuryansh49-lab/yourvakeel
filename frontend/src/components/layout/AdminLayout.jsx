import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, Scale, CreditCard, LogOut } from 'lucide-react'
import { useAuthStore, useLanguageStore } from '../../store'
import { LANGUAGE_OPTIONS, pickText, translateRole } from '../../utils/i18n'

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { language, setLanguage } = useLanguageStore()
  const t = (english, hindi) => pickText(language, english, hindi)

  const links = [
    { path: '/admin', label: t('Dashboard', 'डैशबोर्ड'), icon: LayoutDashboard, exact: true },
    { path: '/admin/users', label: t('Users', 'यूजर्स'), icon: Users },
    { path: '/admin/advocates', label: t('Advocates', 'वकील'), icon: Scale },
    { path: '/admin/transactions', label: t('Transactions', 'लेनदेन'), icon: CreditCard },
  ]

  return (
    <div className="flex min-h-screen bg-[#f8f7f4]">
      <aside className="w-64 navy-gradient min-h-screen fixed left-0 top-0 z-50 flex flex-col">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gold-500 rounded-lg flex items-center justify-center">
              <Scale size={16} className="text-navy-900" />
            </div>
            <div>
              <div className="font-display font-bold text-white text-lg leading-tight">yourvakeel</div>
              <div className="text-white/40 text-xs">{t('Admin Panel', 'एडमिन पैनल')}</div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-4">
          <div className="flex items-center rounded-xl bg-white/10 p-1">
            {LANGUAGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                onClick={() => setLanguage(option.value)}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  language === option.value
                    ? 'bg-white text-navy-900'
                    : 'text-white/70'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {links.map(({ path, label, icon: Icon, exact }) => {
            const active = exact ? location.pathname === path : location.pathname.startsWith(path)
            return (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  active ? 'bg-gold-500 text-navy-900' : 'text-white/60 hover:text-white hover:bg-white/8'
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 bg-gold-500/20 rounded-full flex items-center justify-center text-gold-400 text-xs font-bold">
              {user?.full_name?.[0]}
            </div>
            <div>
              <div className="text-white text-sm font-medium truncate w-32">{user?.full_name}</div>
              <div className="text-white/40 text-xs">{translateRole(user?.role, language)}</div>
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate('/login') }}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-red-400 hover:bg-red-500/10 text-sm transition-all"
          >
            <LogOut size={16} />
            {t('Logout', 'लॉगआउट')}
          </button>
        </div>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <Outlet />
      </main>
    </div>
  )
}

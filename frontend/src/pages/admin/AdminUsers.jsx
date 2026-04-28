import { useState, useEffect } from 'react'
import { Search, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react'
import { adminAPI } from '../../utils/api'
import { formatDate } from '../../utils/helpers'
import { useLanguageStore } from '../../store'
import { pickText, translateRole } from '../../utils/i18n'
import toast from 'react-hot-toast'

export default function AdminUsers() {
  const { language } = useLanguageStore()
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page] = useState(1)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    setLoading(true)
    adminAPI.users({ page, search, limit: 20 })
      .then(({ data }) => {
        setUsers(data.users || [])
        setTotal(data.total || 0)
      })
      .finally(() => setLoading(false))
  }, [page, search])

  const toggleUser = async (id, isActive) => {
    try {
      await adminAPI.updateUser(id, { is_active: !isActive })
      setUsers((items) => items.map((user) => user.id === id ? { ...user, is_active: !isActive } : user))
      toast.success(isActive ? t('User suspended', 'यूजर निलंबित') : t('User activated', 'यूजर सक्रिय'))
    } catch {
      toast.error(t('Failed', 'विफल'))
    }
  }

  return (
    <div>
      <h1 className="font-display font-bold text-3xl text-navy-900 mb-6">{t('Users', 'यूजर्स')} ({total})</h1>
      <div className="flex items-center gap-3 bg-white border border-navy-900/10 rounded-xl px-4 py-2.5 mb-6 shadow-sm">
        <Search size={18} className="text-navy-900/30" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('Search by name or email…', 'नाम या ईमेल से खोजें…')} className="flex-1 bg-transparent text-navy-900 text-sm placeholder-navy-900/30 focus:outline-none" />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 size={28} className="animate-spin text-gold-500" /></div>
      ) : (
        <div className="bg-white rounded-2xl border border-navy-900/8 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-navy-900/4 border-b border-navy-900/8">
              <tr>
                {[t('Name', 'नाम'), t('Email/Phone', 'ईमेल/फोन'), t('Role', 'भूमिका'), t('Joined', 'जुड़ा'), t('Status', 'स्थिति'), t('Action', 'कार्यवाही')].map((heading) => (
                  <th key={heading} className="text-left px-4 py-3 text-xs font-semibold text-navy-900/60 uppercase tracking-wide">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-navy-900/4 hover:bg-navy-900/2 transition-all">
                  <td className="px-4 py-3 font-medium text-navy-900">{user.full_name}</td>
                  <td className="px-4 py-3 text-navy-900/60">{user.email || user.phone}</td>
                  <td className="px-4 py-3">
                    <span className={`badge text-xs ${user.role === 'advocate' ? 'badge-gold' : 'badge-navy'}`}>{translateRole(user.role, language)}</span>
                  </td>
                  <td className="px-4 py-3 text-navy-900/50">{formatDate(user.created_at, language)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge text-xs ${user.is_active ? 'badge-green' : 'badge-red'}`}>{user.is_active ? t('Active', 'सक्रिय') : t('Suspended', 'निलंबित')}</span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleUser(user.id, user.is_active)} className={`p-1.5 rounded-lg transition-all ${user.is_active ? 'text-emerald-600 hover:bg-emerald-50' : 'text-red-600 hover:bg-red-50'}`}>
                      {user.is_active ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

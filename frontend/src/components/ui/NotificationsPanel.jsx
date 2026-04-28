import { useEffect, useState } from 'react'
import { X, Bell, CheckCheck } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore, useLanguageStore } from '../../store'
import { notificationAPI } from '../../utils/api'
import { timeAgo } from '../../utils/helpers'
import { pickText } from '../../utils/i18n'

const NOTIF_ICONS = {
  booking: '📅',
  payment: '💳',
  case_update: '⚖️',
  chat: '💬',
  system: '🔔',
  review: '⭐',
}

export default function NotificationsPanel() {
  const { toggleNotifications, setUnreadNotifications } = useUIStore()
  const { language } = useLanguageStore()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    notificationAPI.list()
      .then(({ data }) => setNotifications(data.notifications || []))
      .finally(() => setLoading(false))
  }, [])

  const markAllRead = async () => {
    await notificationAPI.readAll()
    setNotifications((items) => items.map((item) => ({ ...item, is_read: true })))
    setUnreadNotifications(0)
  }

  const markRead = async (id) => {
    await notificationAPI.read(id)
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, is_read: true } : item))
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.97 }}
        className="fixed top-16 right-4 md:right-6 z-50 w-80 bg-white rounded-2xl shadow-xl border border-navy-900/10 overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-navy-900/8">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-navy-900/60" />
            <span className="font-semibold text-navy-900 text-sm">{t('Notifications', 'सूचनाएं')}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={markAllRead}
              className="p-1.5 text-navy-900/40 hover:text-gold-600 rounded-lg hover:bg-gold-50 transition-all"
              title={t('Mark all read', 'सब पढ़ा हुआ चिन्हित करें')}
            >
              <CheckCheck size={15} />
            </button>
            <button
              onClick={toggleNotifications}
              className="p-1.5 text-navy-900/40 hover:text-navy-900 rounded-lg hover:bg-navy-900/6 transition-all"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto scrollbar-hide">
          {loading ? (
            <div className="p-6 text-center text-sm text-navy-900/40">{t('Loading…', 'लोड हो रहा है…')}</div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell size={28} className="text-navy-900/20 mx-auto mb-2" />
              <p className="text-sm text-navy-900/40">{t('No notifications yet', 'अभी तक कोई सूचना नहीं')}</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <button
                key={notification.id}
                onClick={() => markRead(notification.id)}
                className={`w-full flex gap-3 px-4 py-3 text-left hover:bg-navy-900/3 transition-all border-b border-navy-900/4 last:border-0 ${
                  !notification.is_read ? 'bg-gold-500/4' : ''
                }`}
              >
                <span className="text-xl mt-0.5 shrink-0">{NOTIF_ICONS[notification.type] || '🔔'}</span>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium text-navy-900 leading-tight ${!notification.is_read ? 'font-semibold' : ''}`}>
                    {notification.title}
                  </div>
                  <div className="text-xs text-navy-900/50 mt-0.5 leading-relaxed">{notification.body}</div>
                  <div className="text-[10px] text-navy-900/30 mt-1">{timeAgo(notification.created_at, language)}</div>
                </div>
                {!notification.is_read && (
                  <span className="w-2 h-2 bg-gold-500 rounded-full mt-1.5 shrink-0" />
                )}
              </button>
            ))
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

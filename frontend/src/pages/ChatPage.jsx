import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare, ChevronRight, Loader2 } from 'lucide-react'
import { chatAPI } from '../utils/api'
import { useAuthStore, useLanguageStore } from '../store'
import { formatDate } from '../utils/helpers'
import { Avatar, StatusBadge, EmptyState } from '../components/ui'
import { pickText } from '../utils/i18n'

export function ChatPage() {
  const { user } = useAuthStore()
  const { language } = useLanguageStore()
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    chatAPI.conversations()
      .then(({ data }) => setConversations(data.conversations || []))
      .finally(() => setLoading(false))
  }, [])

  const getOtherParty = (conversation) => user.role === 'client' ? conversation.advocate?.user : conversation.client

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-gold-500" /></div>

  return (
    <div className="page-container py-8 max-w-2xl">
      <h1 className="section-title mb-6">{t('Conversations', 'बातचीत')}</h1>

      {conversations.length === 0 ? (
        <EmptyState icon={MessageSquare} title={t('No conversations', 'कोई बातचीत नहीं')} description={t('Your consultations will appear here', 'आपके परामर्श यहां दिखाई देंगे')} action={<Link to="/advocates" className="btn-primary">{t('Find Advocates', 'वकील खोजें')}</Link>} />
      ) : (
        <div className="space-y-2">
          {conversations.map((conversation) => {
            const other = getOtherParty(conversation)
            return (
              <Link key={conversation.id} to={`/consultations/${conversation.id}`} className="card p-4 flex items-center gap-4 hover:shadow-md transition-all">
                <Avatar src={other?.avatar_url} name={other?.full_name} size={11} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-navy-900">{other?.full_name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <StatusBadge status={conversation.status} />
                    <span className="text-xs text-navy-900/40 capitalize">{conversation.type}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-navy-900/40">{formatDate(conversation.created_at, language)}</div>
                  <ChevronRight size={16} className="text-navy-900/30 mt-1 ml-auto" />
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ChatPage

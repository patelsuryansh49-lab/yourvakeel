import { useState, useRef, useEffect } from 'react'
import { X, Send, Sparkles, RotateCcw, ChevronRight, Loader2, User, Scale } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore, useAIStore, useAuthStore, useLanguageStore } from '../../store'
import { aiAPI } from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import { Link } from 'react-router-dom'
import { pickText } from '../../utils/i18n'

export default function AIChat() {
  const { closeAIChat } = useUIStore()
  const { user } = useAuthStore()
  const { language } = useLanguageStore()
  const { messages, isLoading, suggestedAdvocates, sessionId, addUserMessage, addAIMessage, setLoading, resetSession } = useAIStore()
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading) return

    setInput('')
    addUserMessage(text)
    setLoading(true)

    try {
      const history = messages.slice(-8).map((message) => ({ role: message.role, content: message.content }))
      const { data } = await aiAPI.chat({
        message: text,
        session_id: sessionId,
        messages: history,
      })
      addAIMessage(data.response, data.category, data.suggested_advocates)
    } catch {
      addAIMessage(
        t(
          'Sorry, I am having trouble connecting right now. Please try again in a moment.',
          'क्षमा करें, अभी कनेक्शन में दिक्कत आ रही है। कृपया थोड़ी देर बाद फिर कोशिश करें।'
        ),
        null,
        []
      )
    }
  }

  const quickPrompts = language === 'hi'
    ? [
        'एफआईआर कैसे दर्ज करें?',
        'मकान मालिक जमा राशि वापस नहीं कर रहा',
        'भारत में तलाक की प्रक्रिया',
        'स्टार्टअप कैसे रजिस्टर करें?',
      ]
    : [
        'How do I file an FIR?',
        'My landlord is not returning deposit',
        'Divorce procedure in India',
        'How to register a startup?',
      ]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 w-[calc(100vw-2rem)] md:w-96 max-h-[80vh] flex flex-col"
      >
        <div className="bg-white rounded-2xl shadow-2xl border border-navy-900/10 flex flex-col overflow-hidden" style={{ maxHeight: '80vh' }}>
          <div className="navy-gradient px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gold-500/20 rounded-xl flex items-center justify-center">
                <Sparkles size={16} className="text-gold-400" />
              </div>
              <div>
                <div className="text-white font-semibold text-sm font-display">yourvakeel Assistant</div>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                  <span className="text-white/50 text-xs">
                    {t('AI-Powered • Indian Law Expert', 'एआई संचालित • भारतीय कानून विशेषज्ञ')}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={resetSession}
                className="p-1.5 text-white/40 hover:text-white/80 hover:bg-white/10 rounded-lg transition-all"
                title={t('New conversation', 'नई बातचीत')}
              >
                <RotateCcw size={14} />
              </button>
              <button
                onClick={closeAIChat}
                className="p-1.5 text-white/40 hover:text-white/80 hover:bg-white/10 rounded-lg transition-all"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
            {messages.map((message, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-2 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                    message.role === 'user'
                      ? 'navy-gradient text-white'
                      : 'bg-gold-500/15 text-gold-600'
                  }`}
                >
                  {message.role === 'user'
                    ? (user?.full_name?.[0] || <User size={12} />)
                    : <Scale size={12} />
                  }
                </div>

                <div className={`${message.role === 'user' ? 'chat-bubble-self' : 'chat-bubble-ai'} text-sm leading-relaxed whitespace-pre-wrap`}>
                  {message.content}
                </div>
              </motion.div>
            ))}

            {isLoading && (
              <div className="flex gap-2">
                <div className="w-7 h-7 rounded-full bg-gold-500/15 flex items-center justify-center shrink-0">
                  <Scale size={12} className="text-gold-600" />
                </div>
                <div className="chat-bubble-ai flex items-center gap-1.5">
                  {[0, 1, 2].map((index) => (
                    <span
                      key={index}
                      className="w-1.5 h-1.5 bg-gold-500/60 rounded-full"
                      style={{ animation: `bounce 1s ease-in-out ${index * 0.15}s infinite` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs text-navy-900/40 font-medium">{t('Try asking:', 'यह पूछकर देखें:')}</p>
                {quickPrompts.map((prompt, index) => (
                  <button
                    key={index}
                    onClick={() => { setInput(prompt); setTimeout(() => inputRef.current?.focus(), 50) }}
                    className="block w-full text-left text-xs px-3 py-2 rounded-xl bg-navy-900/4 hover:bg-gold-500/10 text-navy-700 hover:text-gold-700 transition-all border border-transparent hover:border-gold-300/30"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {suggestedAdvocates?.length > 0 && !isLoading && (
              <div className="mt-2 p-3 rounded-xl bg-navy-900/4 border border-navy-900/8">
                <p className="text-xs font-semibold text-navy-900/60 mb-2">{t('Suggested Advocates', 'सुझाए गए वकील')}</p>
                <div className="space-y-2">
                  {suggestedAdvocates.slice(0, 3).map((advocate) => (
                    <Link
                      key={advocate.id}
                      to={`/advocates/${advocate.id}`}
                      onClick={closeAIChat}
                      className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white transition-all"
                    >
                      {advocate.user?.avatar_url ? (
                        <img src={advocate.user.avatar_url} className="w-8 h-8 rounded-full object-cover" alt="" />
                      ) : (
                        <div className="w-8 h-8 navy-gradient rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {advocate.user?.full_name?.[0]}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-navy-900 truncate">{advocate.user?.full_name}</div>
                        <div className="text-[10px] text-navy-900/50">
                          ★ {advocate.rating_average || '—'} • {formatCurrency(advocate.consultation_flat_rate)}
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-navy-900/30 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 border-t border-navy-900/8 shrink-0">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && !event.shiftKey && handleSend()}
                placeholder={t('Ask any legal question…', 'कोई भी कानूनी सवाल पूछें…')}
                className="flex-1 bg-navy-900/4 border border-navy-900/10 rounded-xl px-3 py-2.5 text-sm text-navy-900 placeholder-navy-900/30 focus:outline-none focus:border-gold-500/60 focus:bg-white transition-all"
                disabled={isLoading}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="w-10 h-10 navy-gradient rounded-xl flex items-center justify-center text-white disabled:opacity-40 hover:opacity-90 active:scale-95 transition-all shrink-0"
              >
                {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
            <p className="text-center text-[10px] text-navy-900/30 mt-2">
              {t('General legal info only • Not a substitute for professional advice', 'सिर्फ सामान्य कानूनी जानकारी • पेशेवर सलाह का विकल्प नहीं')}
            </p>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

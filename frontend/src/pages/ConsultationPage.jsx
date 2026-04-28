import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Send, Phone, Video, PhoneOff, Mic, MicOff, VideoOff, Paperclip,
  Star, ChevronLeft, Loader2, MessageSquare, X
} from 'lucide-react'
import toast from 'react-hot-toast'
import { consultationAPI, chatAPI, documentAPI } from '../utils/api'
import { useAuthStore, useChatStore, useLanguageStore } from '../store'
import {
  joinConsultation, sendMessage, emitTypingStart, emitTypingStop,
  sendCallOffer, sendCallAnswer, sendIceCandidate, endCall
} from '../utils/socket'
import { formatTime, formatDuration } from '../utils/helpers'
import { Avatar, StatusBadge } from '../components/ui'
import { pickText, translateConsultationType } from '../utils/i18n'

export default function ConsultationPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { language } = useLanguageStore()
  const { messages, setMessages, addMessage, typingUsers } = useChatStore()

  const [consultation, setConsultation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [callActive, setCallActive] = useState(false)
  const [callConnecting, setCallConnecting] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [showReview, setShowReview] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const messagesEndRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const peerConnectionRef = useRef(null)
  const localStreamRef = useRef(null)
  const callTimerRef = useRef(null)
  const typingTimerRef = useRef(null)
  const fileInputRef = useRef(null)

  const consultationMessages = messages[id] || []
  const isTyping = Object.keys(typingUsers[id] || {}).length > 0
  const t = (english, hindi) => pickText(language, english, hindi)

  const otherParty = consultation
    ? (user.role === 'client' ? consultation.advocate?.user : consultation.client)
    : null

  useEffect(() => {
    Promise.all([
      consultationAPI.list({ status: '' }),
      chatAPI.getMessages(id),
    ]).then(([consultationResponse, messageResponse]) => {
      const currentConsultation = consultationResponse.data.consultations?.find((item) => item.id === id)
      setConsultation(currentConsultation)
      setMessages(id, messageResponse.data.messages || [])
    }).catch(() => toast.error(t('Failed to load consultation', 'परामर्श लोड नहीं हो सका')))
      .finally(() => setLoading(false))
  }, [id, setMessages])

  useEffect(() => {
    joinConsultation(id)

    const handleIncomingCall = async (event) => {
      const { from, offer } = event.detail
      if (!window.confirm(t(`Incoming ${consultation?.type} call. Accept?`, `${translateConsultationType(consultation?.type, language)} कॉल आ रही है। स्वीकार करें?`))) return
      await startPeerConnection(false)
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(offer))
      const answer = await peerConnectionRef.current.createAnswer()
      await peerConnectionRef.current.setLocalDescription(answer)
      sendCallAnswer(from, answer)
      setCallActive(true)
    }

    const handleCallAnswered = async (event) => {
      const { answer } = event.detail
      await peerConnectionRef.current?.setRemoteDescription(new RTCSessionDescription(answer))
    }

    const handleIceCandidate = async (event) => {
      const { candidate } = event.detail
      await peerConnectionRef.current?.addIceCandidate(new RTCIceCandidate(candidate))
    }

    const handleCallEnded = () => {
      cleanupCall()
      toast(t('Call ended', 'कॉल समाप्त'))
    }

    window.addEventListener('incoming-call', handleIncomingCall)
    window.addEventListener('call-answered', handleCallAnswered)
    window.addEventListener('ice-candidate', handleIceCandidate)
    window.addEventListener('call-ended', handleCallEnded)

    return () => {
      window.removeEventListener('incoming-call', handleIncomingCall)
      window.removeEventListener('call-answered', handleCallAnswered)
      window.removeEventListener('ice-candidate', handleIceCandidate)
      window.removeEventListener('call-ended', handleCallEnded)
      cleanupCall()
    }
  }, [id, consultation, language])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [consultationMessages, isTyping])

  const startPeerConnection = async (isInitiator) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: consultation?.type === 'video',
    })
    localStreamRef.current = stream
    if (localVideoRef.current) localVideoRef.current.srcObject = stream

    const peerConnection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    })
    peerConnectionRef.current = peerConnection

    stream.getTracks().forEach((track) => peerConnection.addTrack(track, stream))

    peerConnection.ontrack = (event) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0]
    }

    peerConnection.onicecandidate = (event) => {
      if (event.candidate && otherParty) {
        sendIceCandidate(otherParty.id, event.candidate)
      }
    }

    if (isInitiator) {
      const offer = await peerConnection.createOffer()
      await peerConnection.setLocalDescription(offer)
      sendCallOffer(otherParty?.id, offer, id)
    }
  }

  const startCall = async () => {
    if (!otherParty) return
    setCallConnecting(true)
    try {
      await startPeerConnection(true)
      setCallActive(true)
      callTimerRef.current = setInterval(() => setCallDuration((value) => value + 1), 1000)
      await consultationAPI.start(id)
    } catch {
      toast.error(t('Failed to start call. Check permissions.', 'कॉल शुरू नहीं हो सकी। अनुमतियां जांचें।'))
      cleanupCall()
    } finally {
      setCallConnecting(false)
    }
  }

  const cleanupCall = () => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop())
    peerConnectionRef.current?.close()
    peerConnectionRef.current = null
    localStreamRef.current = null
    setCallActive(false)
    setCallConnecting(false)
    clearInterval(callTimerRef.current)
    setCallDuration(0)
  }

  const handleEndCall = async () => {
    if (otherParty) endCall(otherParty.id, id)
    cleanupCall()
    try { await consultationAPI.end(id) } catch {}
    toast.success(t('Call ended', 'कॉल समाप्त'))
  }

  const handleSend = useCallback(() => {
    const text = input.trim()
    if (!text || sending) return
    setInput('')

    const tempMessage = {
      id: `temp_${Date.now()}`,
      sender_id: user.id,
      content: text,
      message_type: 'text',
      created_at: new Date().toISOString(),
      sender: { id: user.id, full_name: user.full_name, avatar_url: user.avatar_url },
    }

    addMessage(id, tempMessage)
    sendMessage({
      consultationId: id,
      receiverId: otherParty?.id,
      content: text,
      messageType: 'text',
    })
    emitTypingStop(`consultation:${id}`)
    setSending(false)
  }, [input, sending, user, id, otherParty, addMessage])

  const handleTyping = (event) => {
    setInput(event.target.value)
    emitTypingStart(`consultation:${id}`)
    clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => emitTypingStop(`consultation:${id}`), 2000)
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    formData.append('doc_type', 'case_document')
    try {
      const { data } = await documentAPI.upload(formData)
      sendMessage({
        consultationId: id,
        receiverId: otherParty?.id,
        content: file.name,
        messageType: 'document',
        fileUrl: data.document.file_url,
      })
      toast.success(t('File sent', 'फाइल भेजी गई'))
    } catch {
      toast.error(t('Upload failed', 'अपलोड विफल'))
    }
  }

  const submitReview = async () => {
    setSubmittingReview(true)
    try {
      await consultationAPI.review(id, { rating: reviewRating, review_text: reviewText })
      toast.success(t('Review submitted!', 'रिव्यू जमा हो गया!'))
      setShowReview(false)
    } catch {
      toast.error(t('Failed to submit review', 'रिव्यू जमा नहीं हो सका'))
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 size={32} className="animate-spin text-gold-500" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] page-container py-4 max-w-4xl">
      <div className="flex items-center gap-4 mb-4 shrink-0">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-navy-900/6 transition-all">
          <ChevronLeft size={20} className="text-navy-900/60" />
        </button>
        {otherParty && (
          <div className="flex items-center gap-3 flex-1">
            <div className="relative">
              <Avatar src={otherParty.avatar_url} name={otherParty.full_name} size={10} />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white" />
            </div>
            <div>
              <div className="font-semibold text-navy-900">{otherParty.full_name}</div>
              <div className="flex items-center gap-2">
                {consultation?.status && <StatusBadge status={consultation.status} />}
                <span className="text-xs text-navy-900/40 capitalize">{translateConsultationType(consultation?.type, language)}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {consultation?.type !== 'chat' && !callActive && (
            <button onClick={startCall} disabled={callConnecting} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all">
              {callConnecting
                ? <Loader2 size={16} className="animate-spin" />
                : consultation?.type === 'video' ? <Video size={16} /> : <Phone size={16} />
              }
              {callConnecting ? t('Connecting…', 'कनेक्ट हो रहा है…') : t('Start Call', 'कॉल शुरू करें')}
            </button>
          )}

          {callActive && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">
                {formatDuration(Math.floor(callDuration / 60), language)} {callDuration % 60}s
              </span>
              <button onClick={() => setIsMuted(!isMuted)} className={`p-2 rounded-xl transition-all ${isMuted ? 'bg-red-100 text-red-500' : 'bg-navy-900/6 text-navy-700'}`}>
                {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              {consultation?.type === 'video' && (
                <button onClick={() => setIsVideoOff(!isVideoOff)} className={`p-2 rounded-xl transition-all ${isVideoOff ? 'bg-red-100 text-red-500' : 'bg-navy-900/6 text-navy-700'}`}>
                  {isVideoOff ? <VideoOff size={18} /> : <Video size={18} />}
                </button>
              )}
              <button onClick={handleEndCall} className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-sm transition-all">
                <PhoneOff size={16} />{t('End', 'समाप्त')}
              </button>
            </div>
          )}

          {consultation?.status === 'completed' && !consultation?.rating && user.role === 'client' && (
            <button onClick={() => setShowReview(true)} className="flex items-center gap-1.5 bg-gold-500/10 text-gold-600 border border-gold-300/40 px-3 py-2 rounded-xl text-sm font-medium hover:bg-gold-500/20 transition-all">
              <Star size={15} />{t('Rate', 'रेट करें')}
            </button>
          )}
        </div>
      </div>

      {callActive && consultation?.type === 'video' && (
        <div className="relative mb-4 bg-navy-950 rounded-2xl overflow-hidden aspect-video shrink-0">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <video ref={localVideoRef} autoPlay playsInline muted className="absolute bottom-3 right-3 w-32 aspect-video rounded-xl object-cover border-2 border-white/20" />
        </div>
      )}

      {callActive && consultation?.type === 'audio' && (
        <div className="bg-navy-900 rounded-2xl p-6 mb-4 flex items-center justify-center gap-6 shrink-0">
          <Avatar src={otherParty?.avatar_url} name={otherParty?.full_name} size={16} />
          <div className="text-center">
            <div className="text-white font-semibold">{otherParty?.full_name}</div>
            <div className="text-emerald-400 text-sm animate-pulse">{t('On Call', 'कॉल पर')} • {Math.floor(callDuration / 60)}:{String(callDuration % 60).padStart(2, '0')}</div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
        {consultationMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <MessageSquare size={36} className="text-navy-900/20 mb-3" />
            <p className="text-navy-900/40 text-sm">{t('No messages yet. Start the conversation!', 'अभी तक कोई संदेश नहीं। बातचीत शुरू करें!')}</p>
          </div>
        )}

        {consultationMessages.map((message) => {
          const isSelf = message.sender_id === user.id
          return (
            <div key={message.id} className={`flex gap-2 ${isSelf ? 'flex-row-reverse' : 'flex-row'}`}>
              <Avatar src={message.sender?.avatar_url} name={message.sender?.full_name} size={8} className="shrink-0 mt-0.5" />
              <div className={`max-w-xs md:max-w-md ${isSelf ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                {message.message_type === 'document' ? (
                  <a
                    href={message.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center gap-2 px-4 py-3 rounded-2xl border text-sm ${
                      isSelf ? 'bg-navy-900 text-white border-navy-800' : 'bg-white border-navy-900/10 text-navy-900'
                    }`}
                  >
                    <Paperclip size={14} />
                    {message.content}
                  </a>
                ) : (
                  <div className={isSelf ? 'chat-bubble-self' : 'chat-bubble-other'}>
                    {message.content}
                  </div>
                )}
                <span className="text-[10px] text-navy-900/30 px-1">{formatTime(message.created_at, language)}</span>
              </div>
            </div>
          )
        })}

        {isTyping && (
          <div className="flex gap-2">
            <Avatar src={otherParty?.avatar_url} name={otherParty?.full_name} size={8} className="shrink-0" />
            <div className="chat-bubble-other flex items-center gap-1.5 py-3">
              {[0, 1, 2].map((index) => (
                <span key={index} className="w-1.5 h-1.5 bg-navy-900/30 rounded-full" style={{ animation: `bounce 1s ease-in-out ${index * 0.15}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {consultation?.status !== 'cancelled' && (
        <div className="pt-3 border-t border-navy-900/8 shrink-0">
          <div className="flex items-end gap-2">
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
            <button onClick={() => fileInputRef.current?.click()} className="p-2.5 text-navy-900/40 hover:text-navy-900 hover:bg-navy-900/6 rounded-xl transition-all shrink-0">
              <Paperclip size={20} />
            </button>
            <textarea
              value={input}
              onChange={handleTyping}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  handleSend()
                }
              }}
              placeholder={t('Type a message…', 'संदेश लिखें…')}
              rows={1}
              className="flex-1 input-field resize-none py-2.5 text-sm leading-relaxed"
              style={{ minHeight: '44px', maxHeight: '120px' }}
            />
            <button onClick={handleSend} disabled={!input.trim()} className="p-2.5 navy-gradient text-white rounded-xl disabled:opacity-40 hover:opacity-90 active:scale-95 transition-all shrink-0">
              <Send size={18} />
            </button>
          </div>
        </div>
      )}

      {showReview && (
        <div className="fixed inset-0 bg-navy-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-bold text-xl text-navy-900">{t('Rate Your Experience', 'अपने अनुभव को रेट करें')}</h3>
              <button onClick={() => setShowReview(false)} className="p-2 hover:bg-navy-900/6 rounded-xl transition-all">
                <X size={18} />
              </button>
            </div>
            <div className="text-center mb-6">
              <p className="text-navy-900/60 text-sm mb-4">{t(`How was your consultation with ${otherParty?.full_name}?`, `${otherParty?.full_name} के साथ आपका परामर्श कैसा रहा?`)}</p>
              <div className="flex justify-center gap-2 text-3xl">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button key={value} onClick={() => setReviewRating(value)} className={`transition-transform hover:scale-125 ${value <= reviewRating ? 'text-gold-500' : 'text-navy-900/20'}`}>
                    ★
                  </button>
                ))}
              </div>
            </div>
            <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder={t('Share your experience (optional)…', 'अपना अनुभव साझा करें (वैकल्पिक)…')} rows={3} className="input-field resize-none mb-4" />
            <button onClick={submitReview} disabled={submittingReview} className="btn-primary w-full flex items-center justify-center gap-2">
              {submittingReview ? <Loader2 size={16} className="animate-spin" /> : t('Submit Review', 'रिव्यू जमा करें')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

import { useState, useEffect, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { FileText, Upload, Trash2, Eye, Sparkles, Loader2 } from 'lucide-react'
import { documentAPI, aiAPI } from '../utils/api'
import { formatDate } from '../utils/helpers'
import { EmptyState } from '../components/ui'
import { useLanguageStore } from '../store'
import { pickText } from '../utils/i18n'
import toast from 'react-hot-toast'

export function DocumentsPage() {
  const { language } = useLanguageStore()
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(null)
  const [analysis, setAnalysis] = useState({})
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    documentAPI.list()
      .then(({ data }) => setDocuments(data.documents || []))
      .finally(() => setLoading(false))
  }, [])

  const onDrop = useCallback(async (acceptedFiles) => {
    setUploading(true)
    for (const file of acceptedFiles) {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('doc_type', 'case_document')
      try {
        const { data } = await documentAPI.upload(formData)
        setDocuments((items) => [data.document, ...items])
        toast.success(t(`${file.name} uploaded`, `${file.name} अपलोड हो गया`))
      } catch {
        toast.error(t(`Failed to upload ${file.name}`, `${file.name} अपलोड नहीं हो सका`))
      }
    }
    setUploading(false)
  }, [language])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': [], 'image/*': [], 'application/msword': [] },
    maxSize: 25 * 1024 * 1024,
  })

  const analyzeDocument = async (document) => {
    setAnalyzing(document.id)
    try {
      const { data } = await aiAPI.analyzeDocument({ document_id: document.id })
      setAnalysis((items) => ({ ...items, [document.id]: data.summary }))
    } catch {
      toast.error(t('Analysis failed', 'विश्लेषण विफल'))
    } finally {
      setAnalyzing(null)
    }
  }

  const deleteDoc = async (id) => {
    if (!confirm(t('Delete this document?', 'क्या यह दस्तावेज़ हटाना है?'))) return
    try {
      await documentAPI.delete(id)
      setDocuments((items) => items.filter((document) => document.id !== id))
      toast.success(t('Deleted', 'हटा दिया गया'))
    } catch {
      toast.error(t('Failed to delete', 'हटाने में विफल'))
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-gold-500" /></div>

  return (
    <div className="page-container py-8">
      <h1 className="section-title mb-6">{t('Documents', 'दस्तावेज़')}</h1>

      <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all mb-6 ${
        isDragActive ? 'border-gold-500 bg-gold-500/6' : 'border-navy-900/15 hover:border-gold-400 hover:bg-gold-500/4'
      }`}>
        <input {...getInputProps()} />
        {uploading ? (
          <div className="flex items-center justify-center gap-2 text-navy-900/60">
            <Loader2 size={20} className="animate-spin" />{t('Uploading…', 'अपलोड हो रहा है…')}
          </div>
        ) : (
          <>
            <Upload size={32} className="text-navy-900/30 mx-auto mb-3" />
            <p className="text-navy-900/70 font-medium">{t('Drop files here or click to upload', 'फाइल यहां छोड़ें या अपलोड करने के लिए क्लिक करें')}</p>
            <p className="text-xs text-navy-900/40 mt-1">{t('PDF, Images, Word — up to 25MB', 'PDF, इमेज, Word — 25MB तक')}</p>
          </>
        )}
      </div>

      {documents.length === 0 ? (
        <EmptyState icon={FileText} title={t('No documents', 'कोई दस्तावेज़ नहीं')} description={t('Upload legal documents for AI analysis and case management', 'एआई विश्लेषण और केस प्रबंधन के लिए कानूनी दस्तावेज़ अपलोड करें')} />
      ) : (
        <div className="space-y-3">
          {documents.map((document) => (
            <div key={document.id} className="card p-4">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-navy-900/6 rounded-xl flex items-center justify-center shrink-0">
                  <FileText size={20} className="text-navy-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-navy-900 text-sm truncate">{document.file_name}</div>
                  <div className="text-xs text-navy-900/40">{formatDate(document.created_at, language)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <a href={document.file_url} target="_blank" rel="noreferrer" className="p-2 hover:bg-navy-900/6 rounded-xl transition-all text-navy-900/50 hover:text-navy-900">
                    <Eye size={16} />
                  </a>
                  <button onClick={() => analyzeDocument(document)} disabled={!!analyzing} className="p-2 hover:bg-gold-500/10 rounded-xl transition-all text-navy-900/50 hover:text-gold-600">
                    {analyzing === document.id ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  </button>
                  <button onClick={() => deleteDoc(document.id)} className="p-2 hover:bg-red-50 rounded-xl transition-all text-navy-900/50 hover:text-red-600">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {(analysis[document.id] || document.ai_summary) && (
                <div className="mt-3 p-3 bg-gold-500/6 rounded-xl border border-gold-300/30">
                  <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-gold-700">
                    <Sparkles size={12} />{t('AI Analysis', 'एआई विश्लेषण')}
                  </div>
                  <p className="text-xs text-navy-900/70 leading-relaxed whitespace-pre-line">{analysis[document.id] || document.ai_summary}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default DocumentsPage

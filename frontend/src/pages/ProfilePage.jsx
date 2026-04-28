import { useState } from 'react'
import { Camera, Save, Loader2, LogOut } from 'lucide-react'
import { userAPI, advocateAPI } from '../utils/api'
import { useAuthStore, useLanguageStore } from '../store'
import { useNavigate } from 'react-router-dom'
import { INDIAN_STATES } from '../utils/helpers'
import { pickText, translateRole, translateState } from '../utils/i18n'
import toast from 'react-hot-toast'

export function ProfilePage() {
  const { user, advocate, updateUser, logout } = useAuthStore()
  const { language } = useLanguageStore()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    city: user?.city || '',
    state: user?.state || '',
  })
  const [advForm, setAdvForm] = useState({
    bio: advocate?.bio || '',
    experience_years: advocate?.experience_years || 0,
    specializations: advocate?.specializations || [],
    consultation_flat_rate: advocate?.consultation_flat_rate || 0,
    chat_rate_per_min: advocate?.chat_rate_per_min || 0,
    education: advocate?.education || '',
  })
  const t = (english, hindi) => pickText(language, english, hindi)

  const saveProfile = async () => {
    setSaving(true)
    try {
      await userAPI.update(form)
      if (user?.role === 'advocate') await advocateAPI.updateProfile(advForm)
      updateUser(form)
      toast.success(t('Profile updated', 'प्रोफाइल अपडेट हो गया'))
    } catch {
      toast.error(t('Failed to save', 'सेव नहीं हो सका'))
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    const formData = new FormData()
    formData.append('avatar', file)
    try {
      const { data } = await userAPI.uploadAvatar(formData)
      updateUser({ avatar_url: data.avatar_url })
      toast.success(t('Avatar updated', 'फोटो अपडेट हो गई'))
    } catch {
      toast.error(t('Upload failed', 'अपलोड विफल'))
    }
  }

  return (
    <div className="page-container py-8 max-w-2xl">
      <h1 className="section-title mb-6">{t('My Profile', 'मेरी प्रोफाइल')}</h1>

      <div className="card p-6 mb-5 flex items-center gap-5">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-navy-900">
            {user?.avatar_url
              ? <img src={user.avatar_url} className="w-full h-full object-cover" alt="" />
              : <div className="w-full h-full flex items-center justify-center text-white font-bold text-2xl font-display">{user?.full_name?.[0]}</div>
            }
          </div>
          <label className="absolute -bottom-1 -right-1 w-8 h-8 bg-gold-500 rounded-xl flex items-center justify-center cursor-pointer hover:bg-gold-400 transition-all">
            <Camera size={14} className="text-navy-900" />
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </label>
        </div>
        <div>
          <div className="font-display font-bold text-navy-900 text-xl">{user?.full_name}</div>
          <div className="text-navy-900/50 text-sm">{user?.email || user?.phone}</div>
          <div className="badge-gold text-xs mt-1">{translateRole(user?.role, language)}</div>
        </div>
      </div>

      <div className="card p-6 space-y-4 mb-5">
        <h3 className="font-semibold text-navy-900 mb-2">{t('Personal Info', 'व्यक्तिगत जानकारी')}</h3>
        <div>
          <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Full Name', 'पूरा नाम')}</label>
          <input value={form.full_name} onChange={(event) => setForm((current) => ({ ...current, full_name: event.target.value }))} className="input-field" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('City', 'शहर')}</label>
            <input value={form.city} onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))} className="input-field" placeholder={t('Mumbai', 'मुंबई')} />
          </div>
          <div>
            <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('State', 'राज्य')}</label>
            <select value={form.state} onChange={(event) => setForm((current) => ({ ...current, state: event.target.value }))} className="input-field">
              <option value="">{t('Select State', 'राज्य चुनें')}</option>
              {INDIAN_STATES.map((state) => <option key={state} value={state}>{translateState(state, language)}</option>)}
            </select>
          </div>
        </div>
      </div>

      {user?.role === 'advocate' && (
        <div className="card p-6 space-y-4 mb-5">
          <h3 className="font-semibold text-navy-900 mb-2">{t('Professional Info', 'पेशेवर जानकारी')}</h3>
          <div>
            <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Bio', 'परिचय')}</label>
            <textarea value={advForm.bio} onChange={(event) => setAdvForm((current) => ({ ...current, bio: event.target.value }))} rows={3} className="input-field resize-none" placeholder={t('Tell clients about your expertise…', 'अपनी विशेषज्ञता के बारे में लिखें…')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Experience (years)', 'अनुभव (वर्ष)')}</label>
              <input type="number" value={advForm.experience_years} onChange={(event) => setAdvForm((current) => ({ ...current, experience_years: parseInt(event.target.value, 10) || 0 }))} className="input-field" />
            </div>
            <div>
              <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Consultation Rate (₹)', 'परामर्श फीस (₹)')}</label>
              <input type="number" value={advForm.consultation_flat_rate} onChange={(event) => setAdvForm((current) => ({ ...current, consultation_flat_rate: parseFloat(event.target.value) || 0 }))} className="input-field" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Education', 'शिक्षा')}</label>
            <input value={advForm.education} onChange={(event) => setAdvForm((current) => ({ ...current, education: event.target.value }))} className="input-field" placeholder={t('LLB, Supreme Court of India', 'एलएलबी, सुप्रीम कोर्ट ऑफ इंडिया')} />
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={saveProfile} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 py-3">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <><Save size={16} />{t('Save Changes', 'बदलाव सेव करें')}</>}
        </button>
        <button onClick={() => { logout(); navigate('/') }} className="btn-outline flex items-center gap-2 px-5 py-3 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300">
          <LogOut size={16} />{t('Logout', 'लॉगआउट')}
        </button>
      </div>
    </div>
  )
}

export default ProfilePage

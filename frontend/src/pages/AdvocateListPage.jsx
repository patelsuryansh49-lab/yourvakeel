import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react'
import { advocateAPI } from '../utils/api'
import AdvocateCard from '../components/advocate/AdvocateCard'
import { SkeletonCard, EmptyState } from '../components/ui'
import { SPECIALIZATIONS, INDIAN_STATES } from '../utils/helpers'
import { useLanguageStore } from '../store'
import { pickText, translateSpecialization, translateState } from '../utils/i18n'

const SORT_OPTIONS = {
  rating: { en: 'Top Rated', hi: 'उच्च रेटिंग' },
  experience: { en: 'Most Experienced', hi: 'सबसे अनुभवी' },
  price_low: { en: 'Price: Low to High', hi: 'फीस: कम से अधिक' },
  price_high: { en: 'Price: High to Low', hi: 'फीस: अधिक से कम' },
  consultations: { en: 'Most Consultations', hi: 'सबसे अधिक परामर्श' },
}

export default function AdvocateListPage() {
  const [searchParams] = useSearchParams()
  const { language } = useLanguageStore()
  const [advocates, setAdvocates] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const t = (english, hindi) => pickText(language, english, hindi)

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    specialization: searchParams.get('specialization') || '',
    state: '',
    min_rating: '',
    max_rate: '',
    min_experience: '',
    sort: 'rating',
    page: 1,
  })

  const fetchAdvocates = useCallback(async () => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))
      const { data } = await advocateAPI.list(params)
      setAdvocates(data.advocates || [])
      setTotal(data.total || 0)
      setPages(data.pages || 1)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchAdvocates()
  }, [fetchAdvocates])

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: 1 }))
  const clearFilters = () => setFilters((current) => ({ ...current, specialization: '', state: '', min_rating: '', max_rate: '', min_experience: '', page: 1 }))

  const activeFiltersCount = [filters.specialization, filters.state, filters.min_rating, filters.max_rate, filters.min_experience].filter(Boolean).length

  return (
    <div className="page-container py-8">
      <div className="mb-6">
        <h1 className="section-title">{t('Find Advocates', 'वकील खोजें')}</h1>
        <p className="text-navy-900/50 mt-1">{total} {t('verified advocates across India', 'भारत भर के सत्यापित वकील')}</p>
      </div>

      <div className="flex gap-3 mb-4">
        <div className="flex-1 flex items-center gap-3 bg-white rounded-xl px-4 py-2.5 border border-navy-900/10 shadow-sm">
          <Search size={18} className="text-navy-900/30 shrink-0" />
          <input
            value={filters.search}
            onChange={(event) => updateFilter('search', event.target.value)}
            placeholder={t('Search name, specialization…', 'नाम या विशेषज्ञता खोजें…')}
            className="flex-1 bg-transparent text-navy-900 placeholder-navy-900/30 focus:outline-none text-sm"
          />
          {filters.search && (
            <button onClick={() => updateFilter('search', '')} className="text-navy-900/30 hover:text-navy-900">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="relative">
          <select
            value={filters.sort}
            onChange={(event) => updateFilter('sort', event.target.value)}
            className="appearance-none bg-white border border-navy-900/10 rounded-xl px-4 py-2.5 pr-8 text-sm font-medium text-navy-900 focus:outline-none focus:border-gold-500 cursor-pointer shadow-sm"
          >
            {Object.entries(SORT_OPTIONS).map(([value, copy]) => (
              <option key={value} value={value}>{copy[language]}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-navy-900/40 pointer-events-none" />
        </div>

        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
            activeFiltersCount > 0
              ? 'bg-gold-500 text-navy-900 border-gold-500'
              : 'bg-white text-navy-700 border-navy-900/10'
          }`}
        >
          <SlidersHorizontal size={16} />
          <span className="hidden sm:inline">{t('Filters', 'फिल्टर')}</span>
          {activeFiltersCount > 0 && (
            <span className="w-5 h-5 bg-navy-900/20 rounded-full text-xs flex items-center justify-center font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {filtersOpen && (
        <div className="bg-white rounded-2xl border border-navy-900/10 p-5 mb-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-navy-900 text-sm">{t('Filters', 'फिल्टर')}</h3>
            {activeFiltersCount > 0 && (
              <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-600 font-medium">
                {t('Clear all', 'सभी हटाएं')}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="col-span-2 md:col-span-1">
              <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Practice Area', 'प्रैक्टिस क्षेत्र')}</label>
              <select value={filters.specialization} onChange={(event) => updateFilter('specialization', event.target.value)} className="w-full input-field text-sm py-2">
                <option value="">{t('All Areas', 'सभी क्षेत्र')}</option>
                {SPECIALIZATIONS.map((specialization) => (
                  <option key={specialization} value={specialization}>{translateSpecialization(specialization, language)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('State', 'राज्य')}</label>
              <select value={filters.state} onChange={(event) => updateFilter('state', event.target.value)} className="w-full input-field text-sm py-2">
                <option value="">{t('All States', 'सभी राज्य')}</option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>{translateState(state, language)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Min Rating', 'न्यूनतम रेटिंग')}</label>
              <select value={filters.min_rating} onChange={(event) => updateFilter('min_rating', event.target.value)} className="w-full input-field text-sm py-2">
                <option value="">{t('Any', 'कोई भी')}</option>
                {[4.5, 4, 3.5, 3].map((rating) => <option key={rating} value={rating}>{rating}+ ★</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Max Fee (₹)', 'अधिकतम फीस (₹)')}</label>
              <select value={filters.max_rate} onChange={(event) => updateFilter('max_rate', event.target.value)} className="w-full input-field text-sm py-2">
                <option value="">{t('Any', 'कोई भी')}</option>
                {[500, 1000, 2000, 5000, 10000].map((amount) => (
                  <option key={amount} value={amount}>{t(`Under ₹${amount}`, `₹${amount} से कम`)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-navy-900/60 mb-1.5 block">{t('Experience', 'अनुभव')}</label>
              <select value={filters.min_experience} onChange={(event) => updateFilter('min_experience', event.target.value)} className="w-full input-field text-sm py-2">
                <option value="">{t('Any', 'कोई भी')}</option>
                {[2, 5, 10, 15, 20].map((years) => <option key={years} value={years}>{years}+ {t('years', 'वर्ष')}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-6 pb-1">
        {['', ...SPECIALIZATIONS.slice(0, 8)].map((specialization) => (
          <button
            key={specialization || 'all'}
            onClick={() => updateFilter('specialization', specialization)}
            className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filters.specialization === specialization
                ? 'bg-navy-900 text-white'
                : 'bg-white text-navy-700 border border-navy-900/10 hover:border-navy-900/30'
            }`}
          >
            {specialization ? translateSpecialization(specialization, language) : t('All Areas', 'सभी क्षेत्र')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, index) => <SkeletonCard key={index} />)}
        </div>
      ) : advocates.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t('No advocates found', 'कोई वकील नहीं मिला')}
          description={t('Try adjusting your filters or search query.', 'अपने फिल्टर या खोज को बदलकर देखें।')}
          action={<button onClick={clearFilters} className="btn-outline">{t('Clear filters', 'फिल्टर हटाएं')}</button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {advocates.map((advocate) => <AdvocateCard key={advocate.id} advocate={advocate} />)}
          </div>

          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: pages }).map((_, index) => (
                <button
                  key={index}
                  onClick={() => setFilters((current) => ({ ...current, page: index + 1 }))}
                  className={`w-10 h-10 rounded-xl text-sm font-medium transition-all ${
                    filters.page === index + 1
                      ? 'bg-navy-900 text-white'
                      : 'bg-white text-navy-700 border border-navy-900/10 hover:border-navy-900/30'
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

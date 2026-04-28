import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { adminAPI } from '../../utils/api'
import { useLanguageStore } from '../../store'
import { pickText, translatePaymentType, translateStatus } from '../../utils/i18n'

export default function AdminTransactions() {
  const { language } = useLanguageStore()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalRevenue, setTotalRevenue] = useState(0)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    adminAPI.transactions()
      .then(({ data }) => {
        setTransactions(data.transactions || [])
        const revenue = (data.transactions || [])
          .filter((transaction) => transaction.status === 'success')
          .reduce((sum, transaction) => sum + (transaction.platform_fee || transaction.amount * 0.2), 0)
        setTotalRevenue(revenue)
      }).finally(() => setLoading(false))
  }, [])

  const formatAmount = (value) => `₹${(value || 0).toLocaleString('en-IN')}`

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={28} className="animate-spin text-gold-500" /></div>

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <h1 className="font-display font-bold text-3xl text-navy-900">{t('Transactions', 'लेनदेन')}</h1>
        <div className="bg-white border border-navy-900/8 rounded-2xl px-5 py-3 text-right">
          <div className="text-xs text-navy-900/50">{t('Platform Revenue', 'प्लेटफॉर्म राजस्व')}</div>
          <div className="font-display font-bold text-xl text-gold-600">{formatAmount(totalRevenue)}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-navy-900/8 overflow-auto">
        <table className="w-full text-sm min-w-max">
          <thead className="bg-navy-900/4 border-b border-navy-900/8">
            <tr>
              {[t('User', 'यूजर'), t('Type', 'प्रकार'), t('Total', 'कुल'), t('Platform Fee', 'प्लेटफॉर्म शुल्क'), t('Advocate', 'वकील'), t('Status', 'स्थिति'), t('Date', 'तारीख')].map((heading) => (
                <th key={heading} className="text-left px-4 py-3 text-xs font-semibold text-navy-900/60 uppercase tracking-wide whitespace-nowrap">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => (
              <tr key={transaction.id} className="border-b border-navy-900/4 hover:bg-navy-900/2 transition-all">
                <td className="px-4 py-3">
                  <div className="font-medium text-navy-900">{transaction.user?.full_name || '—'}</div>
                  <div className="text-xs text-navy-900/40">{transaction.user?.email}</div>
                </td>
                <td className="px-4 py-3 text-navy-900/60 capitalize whitespace-nowrap">
                  {translatePaymentType(transaction.payment_type, language)}
                </td>
                <td className="px-4 py-3 font-semibold text-navy-900 whitespace-nowrap">
                  {formatAmount(transaction.amount)}
                </td>
                <td className="px-4 py-3 text-emerald-700 font-medium whitespace-nowrap">
                  {formatAmount(transaction.platform_fee)}
                </td>
                <td className="px-4 py-3 text-navy-900/60 whitespace-nowrap">
                  {formatAmount(transaction.advocate_amount)}
                </td>
                <td className="px-4 py-3">
                  <span className={`badge text-xs border ${
                    transaction.status === 'success'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : transaction.status === 'pending'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    {translateStatus(transaction.status, language)}
                  </span>
                </td>
                <td className="px-4 py-3 text-navy-900/50 whitespace-nowrap">
                  {new Date(transaction.created_at).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {transactions.length === 0 && (
          <div className="text-center py-12 text-navy-900/40">{t('No transactions found', 'कोई लेनदेन नहीं मिला')}</div>
        )}
      </div>
    </div>
  )
}

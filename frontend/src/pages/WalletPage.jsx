import { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, Plus, Loader2 } from 'lucide-react'
import { walletAPI, paymentAPI } from '../utils/api'
import { useLanguageStore } from '../store'
import { formatCurrency, formatDate, razorpayCheckout } from '../utils/helpers'
import { pickText } from '../utils/i18n'
import toast from 'react-hot-toast'

export function WalletPage() {
  const { language } = useLanguageStore()
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [topupAmount, setTopupAmount] = useState('')
  const [topping, setTopping] = useState(false)
  const t = (english, hindi) => pickText(language, english, hindi)

  useEffect(() => {
    Promise.all([walletAPI.balance(), walletAPI.transactions()])
      .then(([balanceResponse, transactionResponse]) => {
        setBalance(balanceResponse.data.balance)
        setTransactions(transactionResponse.data.transactions || [])
      }).finally(() => setLoading(false))
  }, [])

  const handleTopup = async () => {
    const amount = parseFloat(topupAmount)
    if (!amount || amount < 100) return toast.error(t('Minimum top-up ₹100', 'न्यूनतम टॉप-अप ₹100'))
    setTopping(true)
    try {
      const { data } = await paymentAPI.walletTopup(amount)
      razorpayCheckout({
        orderId: data.order_id,
        amount: data.amount,
        description: 'yourvakeel Wallet Top-up',
        onSuccess: async (response) => {
          const { data: verifyData } = await paymentAPI.walletVerify(response)
          setBalance(verifyData.new_balance)
          toast.success(t(`₹${amount} added to wallet!`, `₹${amount} वॉलेट में जुड़ गया!`))
          setTopupAmount('')
        },
        onError: (message) => toast.error(message),
      })
    } catch {
      toast.error(t('Failed to initiate top-up', 'टॉप-अप शुरू नहीं हो सका'))
    } finally {
      setTopping(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-gold-500" /></div>

  return (
    <div className="page-container py-8 max-w-2xl">
      <h1 className="section-title mb-6">{t('My Wallet', 'मेरा वॉलेट')}</h1>

      <div className="card-navy p-8 text-center mb-6">
        <div className="text-white/60 text-sm mb-2">{t('Available Balance', 'उपलब्ध बैलेंस')}</div>
        <div className="font-display font-bold text-4xl text-white mb-1">{formatCurrency(balance)}</div>
        <div className="text-gold-400/60 text-sm">yourvakeel Wallet</div>
      </div>

      <div className="card p-5 mb-6">
        <h3 className="font-semibold text-navy-900 mb-4">{t('Add Money', 'पैसे जोड़ें')}</h3>
        <div className="flex flex-wrap gap-2 mb-4">
          {[200, 500, 1000, 2000].map((amount) => (
            <button key={amount} onClick={() => setTopupAmount(String(amount))} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              topupAmount == amount ? 'bg-gold-500 text-navy-900' : 'bg-navy-900/6 text-navy-700 hover:bg-navy-900/10'
            }`}>
              ₹{amount}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <input type="number" value={topupAmount} onChange={(event) => setTopupAmount(event.target.value)} placeholder={t('Enter amount (min ₹100)', 'राशि दर्ज करें (न्यूनतम ₹100)')} className="input-field flex-1" />
          <button onClick={handleTopup} disabled={topping} className="btn-primary flex items-center gap-2">
            {topping ? <Loader2 size={16} className="animate-spin" /> : <><Plus size={16} />{t('Add', 'जोड़ें')}</>}
          </button>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-navy-900 mb-4">{t('Transactions', 'लेनदेन')}</h3>
        {transactions.length === 0 ? (
          <div className="text-center py-8 text-navy-900/40 text-sm">{t('No transactions yet', 'अभी तक कोई लेनदेन नहीं')}</div>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center gap-3 py-3 border-b border-navy-900/6 last:border-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  transaction.type === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                }`}>
                  {transaction.type === 'credit' ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-navy-900 text-sm">{transaction.description}</div>
                  <div className="text-xs text-navy-900/40">{formatDate(transaction.created_at, language)}</div>
                </div>
                <div className={`font-bold text-sm ${transaction.type === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>
                  {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default WalletPage

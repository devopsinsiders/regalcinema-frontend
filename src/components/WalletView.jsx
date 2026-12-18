import { useEffect, useMemo, useState } from 'react';
import { Wallet, PlusCircle, ArrowDownLeft, ArrowUpRight, RotateCcw, CreditCard, Smartphone, Landmark, CheckCircle2, Loader2 } from 'lucide-react';
import { WALLET_API, apiFetch } from '../api';

const QUICK_AMOUNTS = [100, 250, 500, 1000];
const METHODS = [
  { id: 'MOCK_UPI', label: 'UPI', icon: Smartphone },
  { id: 'MOCK_CARD', label: 'Card', icon: CreditCard },
  { id: 'MOCK_NETBANKING', label: 'NetBanking', icon: Landmark },
];

export default function WalletView({ walletBalance, onBalanceChange }) {
  const [amount, setAmount] = useState('500');
  const [method, setMethod] = useState('MOCK_UPI');
  const [transactions, setTransactions] = useState([]);
  const [txFilter, setTxFilter] = useState('ALL'); // ALL | TOPUP | BOOKING_DEBIT | REFUND
  const [loadingTx, setLoadingTx] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [displayBalance, setDisplayBalance] = useState(Number(walletBalance ?? 0));
  const [shimmerKey, setShimmerKey] = useState(0);

  useEffect(() => {
    const target = Number(walletBalance ?? 0);
    const start = displayBalance;
    if (start === target) return;
    const duration = 550;
    const startTime = performance.now();
    let rafId;
    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayBalance(start + (target - start) * eased);
      if (progress < 1) rafId = requestAnimationFrame(step);
    }
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [walletBalance]);

  async function loadTransactions() {
    setLoadingTx(true);
    try {
      const [balData, txData] = await Promise.all([
        apiFetch(`${WALLET_API}/api/wallet/balance`),
        apiFetch(`${WALLET_API}/api/wallet/transactions`),
      ]);
      onBalanceChange(balData.balance_inr);
      setTransactions(txData.transactions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTx(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  async function handleTopup(e) {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!num || num <= 0) {
      setError('Please enter a valid amount in ₹');
      return;
    }
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const data = await apiFetch(`${WALLET_API}/api/wallet/topup`, {
        method: 'POST',
        body: JSON.stringify({ amount_inr: num, method }),
      });
      onBalanceChange(data.balance_inr);
      setShimmerKey((k) => k + 1);
      setTransactions((prev) => [data.transaction, ...prev]);
      setSuccessMsg(`₹${num.toFixed(2)} added to your Regal Wallet!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'ALL') return transactions;
    return transactions.filter((t) => t.tx_type === txFilter);
  }, [transactions, txFilter]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="font-marquee text-2xl font-bold tracking-wider text-amber-300 sm:text-3xl">
          Regal Wallet
        </h1>
        <p className="mt-1 text-sm text-amber-100/70">
          Add money to your Regal Wallet and book tickets in one tap.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border-2 border-amber-400/50 bg-gradient-to-br from-[#3B151D] via-[#260E13] to-[#140709] p-6 shadow-xl">
            {shimmerKey > 0 && (
              <div
                key={shimmerKey}
                className="animate-gold-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-amber-300/25 to-transparent"
              />
            )}
            <div className="flex items-center justify-between">
              <span className="font-marquee text-xs font-bold uppercase tracking-widest text-amber-300">
                Available Balance
              </span>
              <Wallet className="h-5 w-5 text-amber-400" />
            </div>
            <div className="mt-3 text-4xl font-black text-amber-50">
              ₹{displayBalance.toFixed(2)}
            </div>
            <p className="mt-2 text-xs text-amber-100/65">
              Cancelled ticket refunds are credited back here immediately.
            </p>
          </div>

          <form onSubmit={handleTopup} className="rounded-2xl border border-amber-500/30 bg-[#260E13] p-6">
            <div className="mb-4 flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-amber-400" />
              <h2 className="font-marquee text-base font-bold text-amber-200">
                Add Money to Wallet
              </h2>
            </div>

            {successMsg && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-3.5 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {successMsg}
              </div>
            )}
            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <label className="mb-1.5 block text-xs font-semibold text-amber-200/80">Amount (INR)</label>
            <div className="relative mb-3">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-amber-400">₹</span>
              <input
                type="number"
                min="10"
                max="25000"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-amber-500/30 bg-[#140709] py-2.5 pl-8 pr-4 text-base font-bold text-amber-50 outline-none focus:border-amber-400"
              />
            </div>

            <div className="mb-5 flex flex-wrap gap-2">
              {QUICK_AMOUNTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(String(q))}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    Number(amount) === q
                      ? 'border-amber-300 bg-amber-400 text-[#1A0B0E]'
                      : 'border-amber-500/30 bg-[#140709] text-amber-200 hover:border-amber-400/60'
                  }`}
                >
                  +₹{q}
                </button>
              ))}
            </div>

            <label className="mb-2 block text-xs font-semibold text-amber-200/80">
              Payment Method
            </label>
            <div className="mb-5 grid grid-cols-3 gap-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                        : 'border-amber-500/20 bg-[#140709] text-amber-100/60 hover:border-amber-500/40'
                    }`}
                  >
                    <Icon className="mb-1 h-4 w-4" />
                    <span className="text-[11px] font-bold">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-bold text-[#1A0B0E] shadow-[0_0_20px_rgba(251,191,36,0.25)] transition hover:brightness-110 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Add ₹{amount || 0} to Wallet
            </button>
          </form>
        </div>

        {/* Right: Compact Scrollable & Filterable Passbook */}
        <div className="flex flex-col rounded-2xl border border-amber-500/30 bg-[#260E13] p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-marquee text-base font-bold text-amber-200">
              Transaction Passbook
            </h2>
            <div className="flex flex-wrap gap-1 rounded-lg border border-amber-500/20 bg-[#140709] p-1">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'TOPUP', label: 'Added' },
                { id: 'BOOKING_DEBIT', label: 'Tickets' },
                { id: 'REFUND', label: 'Refunds' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTxFilter(f.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                    txFilter === f.id
                      ? 'bg-amber-400 text-[#1A0B0E]'
                      : 'text-amber-200/70 hover:text-amber-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loadingTx ? (
            <div className="flex items-center justify-center py-12 text-amber-300">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-amber-500/30 py-12 text-center text-sm text-amber-200/60">
              No transactions in this category.
            </div>
          ) : (
            <div className="max-h-[430px] space-y-2.5 overflow-y-auto pr-1.5">
              {filteredTransactions.map((tx) => {
                const isCredit = tx.tx_type === 'TOPUP' || tx.tx_type === 'REFUND';
                const cleanDesc = tx.description.replace(/MOCK[ _]/gi, '');
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-[#140709]/80 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          tx.tx_type === 'TOPUP'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : tx.tx_type === 'REFUND'
                            ? 'bg-sky-500/15 text-sky-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {tx.tx_type === 'TOPUP' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : tx.tx_type === 'REFUND' ? (
                          <RotateCcw className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-amber-50" title={cleanDesc}>
                          {cleanDesc}
                        </div>
                        <div className="text-[11px] text-amber-200/55">
                          {new Date(tx.created_at).toLocaleString('en-IN')} • Ref: {tx.reference_id}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`shrink-0 whitespace-nowrap text-sm font-bold ${
                        isCredit ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isCredit ? '+' : '-'}₹{Number(tx.amount_inr).toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

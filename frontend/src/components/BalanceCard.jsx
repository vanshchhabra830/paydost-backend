import { ArrowUpRight, ShieldCheck, Wallet } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function BalanceCard({ balance, email, onSendMoney }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900 p-6 text-white shadow-card-hover sm:p-7">
      {/* Subtle decorative accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand-500/20 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-brand-400/10 blur-2xl"
      />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-navy-200">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10">
              <Wallet className="h-4 w-4 text-brand-400" />
            </div>
            <span className="text-sm font-medium">Available Wallet Balance</span>
          </div>

          <p className="text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
            {formatCurrency(balance)}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-navy-300">
            <span className="inline-flex items-center gap-1 text-brand-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Active Wallet
            </span>
            <span className="h-1 w-1 rounded-full bg-navy-500" />
            <span className="truncate">{email}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onSendMoney}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600 active:bg-brand-700 focus-ring sm:shrink-0"
        >
          <span>Send Money</span>
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

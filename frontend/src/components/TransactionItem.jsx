import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import Badge from './ui/Badge';
import {
  formatCurrency,
  formatDateTime,
  getTransactionMeta,
} from '../utils/formatters';

export default function TransactionItem({ transaction, currentUserId }) {
  const { isOutgoing, isIncoming, isFailed, counterparty } = getTransactionMeta(
    transaction,
    currentUserId
  );

  return (
    <div className="flex items-center justify-between gap-4 py-3.5 transition-colors first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-3.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isFailed
              ? 'bg-red-50 text-red-600'
              : isIncoming
              ? 'bg-brand-50 text-brand-600'
              : 'bg-navy-50 text-navy-700'
          }`}
        >
          {isIncoming ? (
            <ArrowDownLeft className="h-5 w-5" />
          ) : (
            <ArrowUpRight className="h-5 w-5" />
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-navy-900">
            {isOutgoing ? `To: ${counterparty}` : `From: ${counterparty}`}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatDateTime(transaction.timestamp)}
          </p>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={`text-sm font-bold tabular-nums ${
            isFailed
              ? 'text-slate-400 line-through'
              : isIncoming
              ? 'text-brand-600'
              : 'text-navy-900'
          }`}
        >
          {isIncoming ? '+' : '-'}
          {formatCurrency(transaction.amount)}
        </p>
        <div className="mt-1">
          <Badge variant={isFailed ? 'failed' : 'success'}>
            {transaction.status}
          </Badge>
        </div>
      </div>
    </div>
  );
}

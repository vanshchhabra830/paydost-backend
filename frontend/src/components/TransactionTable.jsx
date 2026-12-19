import { ArrowDownLeft, ArrowUpRight, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import Badge from './ui/Badge';
import {
  formatCurrency,
  formatDateTime,
  formatShortReference,
  getTransactionMeta,
} from '../utils/formatters';

function ReferenceCell({ referenceId }) {
  const [copied, setCopied] = useState(false);

  if (!referenceId) return <span className="text-slate-400">—</span>;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referenceId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy reference ID: ${referenceId}`}
      className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600 transition-colors hover:bg-slate-200 hover:text-navy-900"
    >
      <span>{formatShortReference(referenceId)}</span>
      {copied ? (
        <Check className="h-3 w-3 text-brand-600" />
      ) : (
        <Copy className="h-3 w-3 text-slate-400" />
      )}
    </button>
  );
}

export default function TransactionTable({ transactions, currentUserId }) {
  if (!transactions.length) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm font-semibold text-navy-800">No transactions found</p>
        <p className="mt-1 text-xs text-slate-500">
          Try switching the filter or send a new transfer.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3.5">Type &amp; Party</th>
              <th className="px-5 py-3.5">Date</th>
              <th className="px-5 py-3.5">Reference ID</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.map((txn) => {
              const { isIncoming, isFailed, counterparty } = getTransactionMeta(
                txn,
                currentUserId
              );

              return (
                <tr key={txn.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isFailed
                            ? 'bg-red-50 text-red-600'
                            : isIncoming
                            ? 'bg-brand-50 text-brand-600'
                            : 'bg-navy-50 text-navy-700'
                        }`}
                      >
                        {isIncoming ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-navy-900">
                          {counterparty}
                        </p>
                        <p className="text-xs text-slate-500">
                          {isIncoming ? 'Received from' : 'Sent to'}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {formatDateTime(txn.timestamp)}
                  </td>

                  <td className="px-5 py-4">
                    <ReferenceCell referenceId={txn.referenceId} />
                  </td>

                  <td className="px-5 py-4">
                    <Badge variant={isFailed ? 'failed' : 'success'}>
                      {txn.status}
                    </Badge>
                  </td>

                  <td
                    className={`whitespace-nowrap px-5 py-4 text-right font-bold tabular-nums ${
                      isFailed
                        ? 'text-slate-400 line-through'
                        : isIncoming
                        ? 'text-brand-600'
                        : 'text-navy-900'
                    }`}
                  >
                    {isIncoming ? '+' : '-'}
                    {formatCurrency(txn.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="divide-y divide-slate-100 md:hidden">
        {transactions.map((txn) => {
          const { isOutgoing, isIncoming, isFailed, counterparty } =
            getTransactionMeta(txn, currentUserId);

          return (
            <div key={txn.id} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isFailed
                        ? 'bg-red-50 text-red-600'
                        : isIncoming
                        ? 'bg-brand-50 text-brand-600'
                        : 'bg-navy-50 text-navy-700'
                    }`}
                  >
                    {isIncoming ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">
                      {isOutgoing ? `To: ${counterparty}` : `From: ${counterparty}`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(txn.timestamp)}
                    </p>
                  </div>
                </div>

                <p
                  className={`shrink-0 text-sm font-bold tabular-nums ${
                    isFailed
                      ? 'text-slate-400 line-through'
                      : isIncoming
                      ? 'text-brand-600'
                      : 'text-navy-900'
                  }`}
                >
                  {isIncoming ? '+' : '-'}
                  {formatCurrency(txn.amount)}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pl-12">
                <ReferenceCell referenceId={txn.referenceId} />
                <Badge variant={isFailed ? 'failed' : 'success'}>
                  {txn.status}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

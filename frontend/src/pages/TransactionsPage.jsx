import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Loader2, SendHorizontal } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import TransactionTable from '../components/TransactionTable';
import { useAuth } from '../context/AuthContext';
import { getTransactionHistory } from '../api/transactionService';
import { extractApiError } from '../api/apiClient';

const FILTER_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'INCOMING', label: 'Incoming' },
  { key: 'OUTGOING', label: 'Outgoing' },
];

const PAGE_SIZE = 10;

export default function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTransactions = useCallback(async (targetPage) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getTransactionHistory({
        page: targetPage,
        size: PAGE_SIZE,
      });
      setTransactions(data.transactions || []);
      setPage(data.currentPage ?? targetPage);
      setTotalPages(data.totalPages ?? 0);
      setTotalItems(data.totalItems ?? 0);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to load transaction history.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions(page);
  }, [fetchTransactions, page]);

  const filteredTransactions =
    filter === 'ALL'
      ? transactions
      : transactions.filter((txn) =>
          filter === 'OUTGOING'
            ? txn.senderId === user?.id
            : txn.receiverId === user?.id
        );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Transaction History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View incoming and outgoing transfers along with status and reference IDs.
          </p>
        </div>

        <Link to="/send-money" className="w-fit">
          <Button>
            <SendHorizontal className="h-4 w-4" />
            <span>Send Money</span>
          </Button>
        </Link>
      </div>

      {error && (
        <Alert variant="error" title="Could not load transactions">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={() => fetchTransactions(page)}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {/* Filter bar + Table card */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {FILTER_TABS.map(({ key, label }) => {
              const isActive = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-slate-500">
            {totalItems} total {totalItems === 1 ? 'transaction' : 'transactions'}
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-14 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            <span className="ml-2 text-sm">Loading transaction history…</span>
          </div>
        ) : (
          <TransactionTable
            transactions={filteredTransactions}
            currentUserId={user?.id}
          />
        )}

        {/* Pagination footer */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-5 py-3.5">
            <p className="text-xs text-slate-600">
              Page <span className="font-semibold text-navy-900">{page + 1}</span> of{' '}
              <span className="font-semibold text-navy-900">{totalPages}</span>
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

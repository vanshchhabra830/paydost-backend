import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Activity,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import BalanceCard from '../components/BalanceCard';
import TransactionItem from '../components/TransactionItem';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { getTransactionHistory } from '../api/transactionService';
import { extractApiError } from '../api/apiClient';
import { formatCurrency } from '../utils/formatters';

export default function DashboardPage() {
  const { user, walletBalance, refreshWallet } = useAuth();
  const navigate = useNavigate();

  const [recentTransactions, setRecentTransactions] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [, historyData] = await Promise.all([
        refreshWallet(),
        getTransactionHistory({ page: 0, size: 5 }),
      ]);
      setRecentTransactions(historyData.transactions || []);
      setTotalItems(historyData.totalItems ?? 0);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to load dashboard data.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [refreshWallet]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const totalReceivedRecent = recentTransactions
    .filter((t) => t.receiverId === user?.id && t.status === 'SUCCESS')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalSentRecent = recentTransactions
    .filter((t) => t.senderId === user?.id && t.status === 'SUCCESS')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const firstName = user?.fullName?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Good to see you, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here is your wallet balance and recent transfer activity.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadDashboardData}
          disabled={loading}
          className="w-fit"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {error && (
        <Alert variant="error" title="Could not refresh dashboard">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadDashboardData}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {/* Wallet balance hero card */}
      <BalanceCard
        balance={walletBalance}
        email={user?.email}
        onSendMoney={() => navigate('/send-money')}
      />

      {/* Quick summary metrics from loaded backend data */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card padding="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Recent Received
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-xl font-bold text-navy-900 tabular-nums">
            {formatCurrency(totalReceivedRecent)}
          </p>
          <p className="mt-1 text-xs text-slate-500">From latest 5 entries</p>
        </Card>

        <Card padding="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Recent Sent
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-xl font-bold text-navy-900 tabular-nums">
            {formatCurrency(totalSentRecent)}
          </p>
          <p className="mt-1 text-xs text-slate-500">From latest 5 entries</p>
        </Card>

        <Card padding="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Transactions
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-navy-700">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-xl font-bold text-navy-900 tabular-nums">
            {totalItems}
          </p>
          <p className="mt-1 text-xs text-slate-500">Recorded in your wallet</p>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Recent Transactions</h2>
            <p className="text-xs text-slate-500">
              Latest incoming and outgoing activity
            </p>
          </div>

          <Link
            to="/transactions"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            <span>View all</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            <span className="ml-2 text-sm">Loading transactions…</span>
          </div>
        ) : recentTransactions.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {recentTransactions.map((txn) => (
              <TransactionItem
                key={txn.id}
                transaction={txn}
                currentUserId={user?.id}
              />
            ))}
          </div>
        ) : (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-navy-800">No transactions yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Your recent transfers will appear here.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

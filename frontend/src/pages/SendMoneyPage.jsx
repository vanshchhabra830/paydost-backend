import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  SendHorizontal,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import { useAuth } from '../context/AuthContext';
import { transferMoney } from '../api/transactionService';
import { extractApiError } from '../api/apiClient';
import { formatCurrency, generateReferenceId } from '../utils/formatters';

export default function SendMoneyPage() {
  const { user, walletBalance, refreshWallet } = useAuth();

  const [receiverEmail, setReceiverEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [referenceId, setReferenceId] = useState(() => generateReferenceId());
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState('form'); // 'form' | 'confirm'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = receiverEmail.trim();
    const numericAmount = Number(amount);

    if (!trimmedEmail) {
      nextErrors.receiverEmail = 'Recipient email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.receiverEmail = 'Please provide a valid recipient email.';
    } else if (user && trimmedEmail.toLowerCase() === user.email.toLowerCase()) {
      nextErrors.receiverEmail = 'Cannot transfer money to yourself.';
    }

    if (!amount) {
      nextErrors.amount = 'Amount is required.';
    } else if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) {
      nextErrors.amount = 'Enter a valid amount with up to 2 decimal places.';
    } else if (Number.isNaN(numericAmount) || numericAmount < 0.01) {
      nextErrors.amount = 'Amount must be at least ₹0.01.';
    } else if (numericAmount > walletBalance) {
      nextErrors.amount = `Insufficient balance. Available: ${formatCurrency(walletBalance)}.`;
    }

    return nextErrors;
  };

  const handleReceiverChange = (e) => {
    setReceiverEmail(e.target.value);
    if (errors.receiverEmail) {
      setErrors((prev) => ({ ...prev, receiverEmail: '' }));
    }
    if (feedback) setFeedback(null);
  };

  const handleAmountChange = (e) => {
    setAmount(e.target.value);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: '' }));
    }
    if (feedback) setFeedback(null);
  };

  const handleReview = (e) => {
    e.preventDefault();
    setFeedback(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setStep('confirm');
  };

  const handleConfirmTransfer = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const txn = await transferMoney({
        receiverEmail: receiverEmail.trim(),
        amount: Number(amount),
        referenceId,
      });

      // Refresh wallet balance after backend confirms transfer
      await refreshWallet().catch(() => {});

      setFeedback({
        type: 'success',
        title: 'Transfer completed successfully',
        message: `${formatCurrency(txn.amount)} sent to ${txn.receiverEmail || receiverEmail.trim()}.`,
        txn,
      });

      // Reset form and generate a fresh referenceId for the next transfer
      setReceiverEmail('');
      setAmount('');
      setReferenceId(generateReferenceId());
      setStep('form');
    } catch (error) {
      const parsed = extractApiError(error, 'Transfer could not be completed.');

      if (parsed.isNetworkUncertain) {
        // Do NOT automatically retry or assume failure; keep same referenceId if user checks history or retries manually
        setFeedback({
          type: 'error',
          title: 'Transfer outcome uncertain',
          message:
            `${parsed.message} Do not initiate a new transfer immediately—check your Transaction History first. ` +
            `Your idempotency reference ID (${referenceId}) is preserved to prevent duplicate debits.`,
        });
      } else {
        setFeedback({
          type: 'error',
          title: 'Transfer failed',
          message: parsed.message,
        });
        setStep('form');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
          Send Money
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Transfer money instantly to another registered PayDost user by email.
        </p>
      </div>

      {/* Feedback area (Success / Error) */}
      {feedback && (
        <Alert variant={feedback.type} title={feedback.title}>
          <p>{feedback.message}</p>
          {feedback.txn && (
            <div className="mt-3 rounded-lg bg-white/80 p-3 text-xs text-navy-800 ring-1 ring-brand-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">Reference ID:</span>
                <span className="font-mono break-all">{feedback.txn.referenceId}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-semibold">Status:</span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {feedback.txn.status}
                </span>
              </div>
              <div className="mt-3 border-t border-brand-100 pt-2">
                <Link
                  to="/transactions"
                  className="font-semibold text-brand-700 hover:underline"
                >
                  View in Transaction History →
                </Link>
              </div>
            </div>
          )}
        </Alert>
      )}

      {/* Available balance banner */}
      <div className="flex items-center justify-between rounded-2xl border border-navy-100 bg-navy-900 px-5 py-4 text-white">
        <span className="text-sm font-medium text-navy-200">Available Balance</span>
        <span className="text-xl font-bold tabular-nums text-brand-300">
          {formatCurrency(walletBalance)}
        </span>
      </div>

      {step === 'form' ? (
        <Card>
          <form onSubmit={handleReview} className="space-y-5" noValidate>
            <Input
              id="receiver-email"
              name="receiverEmail"
              type="email"
              label="Recipient email"
              placeholder="friend@example.com"
              icon={Mail}
              value={receiverEmail}
              onChange={handleReceiverChange}
              error={errors.receiverEmail}
              hint="Must belong to an existing PayDost account."
            />

            <Input
              id="transfer-amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              label="Amount (INR)"
              placeholder="0.00"
              prefix="₹"
              value={amount}
              onChange={handleAmountChange}
              error={errors.amount}
              className="text-lg font-semibold tabular-nums"
            />

            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <div className="space-y-1">
                <p className="font-semibold text-navy-800">
                  Idempotency protection enabled
                </p>
                <p>
                  This transfer uses client-generated reference ID{' '}
                  <span className="font-mono break-all text-navy-700">
                    {referenceId}
                  </span>{' '}
                  to prevent duplicate debits.
                </p>
              </div>
            </div>

            <Button type="submit" fullWidth size="lg">
              <span>Continue to Confirmation</span>
              <SendHorizontal className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      ) : (
        <Card>
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Confirm Transfer</h2>
              <p className="mt-1 text-sm text-slate-500">
                Please verify the transfer details before confirming.
              </p>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="text-slate-500">From</span>
                <span className="break-all font-medium text-navy-900">
                  {user?.email}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="text-slate-500">To</span>
                <span className="break-all font-semibold text-navy-900">
                  {receiverEmail.trim()}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="text-slate-500">Amount</span>
                <span className="text-lg font-bold tabular-nums text-brand-700">
                  {formatCurrency(amount)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <span className="text-slate-500">Reference ID</span>
                <span className="break-all text-right font-mono text-slate-700">
                  {referenceId}
                </span>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                variant="outline"
                fullWidth
                disabled={isSubmitting}
                onClick={() => setStep('form')}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Edit Details</span>
              </Button>
              <Button
                fullWidth
                disabled={isSubmitting}
                onClick={handleConfirmTransfer}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing transfer…</span>
                  </>
                ) : (
                  <>
                    <SendHorizontal className="h-4 w-4" />
                    <span>Confirm &amp; Send {formatCurrency(amount)}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

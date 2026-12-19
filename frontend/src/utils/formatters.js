/**
 * Formatting helpers used across PayDost UI.
 * All monetary formatting uses Indian Rupee (INR / ₹) to match backend error messages.
 */

export function formatCurrency(amount) {
  const numericAmount = Number(amount);
  if (Number.isNaN(numericAmount)) return '₹0.00';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericAmount);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortReference(referenceId) {
  if (!referenceId) return '—';
  if (referenceId.length <= 16) return referenceId;
  return `${referenceId.slice(0, 8)}…${referenceId.slice(-4)}`;
}

/**
 * Generates a UUID v4 for transfer idempotency (referenceId).
 * Sent as TransferRequestDto.referenceId during API transfers.
 */
export function generateReferenceId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

/**
 * Normalizes direction, counterparty label, and status flags for a transaction row.
 */
export function getTransactionMeta(transaction, currentUserId) {
  const isOutgoing = transaction.senderId === currentUserId;
  const isIncoming = !isOutgoing;
  const isFailed = transaction.status === 'FAILED';
  const counterparty = isOutgoing
    ? transaction.receiverEmail || `User #${transaction.receiverId}`
    : transaction.senderEmail || `User #${transaction.senderId}`;

  return {
    isOutgoing,
    isIncoming,
    isFailed,
    counterparty,
  };
}

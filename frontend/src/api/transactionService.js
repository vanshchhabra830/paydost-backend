import apiClient from './apiClient';

/**
 * POST /api/transactions/transfer
 * Executes an atomic, idempotent transfer using a client-generated referenceId UUID.
 */
export async function transferMoney({ receiverEmail, amount, referenceId }) {
  const response = await apiClient.post('/api/transactions/transfer', {
    receiverEmail,
    amount,
    referenceId,
  });
  return response.data;
}

/**
 * GET /api/transactions/history?page=0&size=10
 * Returns paginated transaction history { transactions, currentPage, totalItems, totalPages }.
 */
export async function getTransactionHistory({ page = 0, size = 10 } = {}) {
  const response = await apiClient.get('/api/transactions/history', {
    params: { page, size },
  });
  return response.data;
}

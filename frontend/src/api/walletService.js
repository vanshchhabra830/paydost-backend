import apiClient from './apiClient';

/**
 * GET /api/wallet/balance
 * Returns { userId, fullName, email, balance } for the authenticated user.
 */
export async function getWalletBalance() {
  const response = await apiClient.get('/api/wallet/balance');
  return response.data;
}

/**
 * POST /api/wallet/add-money
 * Adds funds to the authenticated user's wallet.
 */
export async function addMoney(amount) {
  const response = await apiClient.post('/api/wallet/add-money', { amount });
  return response.data;
}

import apiClient from './apiClient';

/**
 * POST /api/auth/register
 * Creates a new user + 0.00 balance wallet. Does NOT issue a JWT token.
 */
export async function registerUser({ fullName, email, password }) {
  const response = await apiClient.post('/api/auth/register', {
    fullName,
    email,
    password,
  });
  return response.data;
}

/**
 * POST /api/auth/login
 * Authenticates user and returns { message, email, token }.
 * Rate-limited by Redis (max 5 failed attempts per 60s -> 429).
 */
export async function loginUser({ email, password }) {
  const response = await apiClient.post('/api/auth/login', {
    email,
    password,
  });
  return response.data;
}

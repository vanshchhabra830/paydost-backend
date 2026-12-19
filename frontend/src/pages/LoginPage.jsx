import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../api/apiClient';

export default function LoginPage() {
  const { isAuthenticated, isInitializing, login, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isInitializing && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (feedback) setFeedback(null);
    if (sessionExpired) clearSessionExpired();
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please provide a valid email address.';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    clearSessionExpired();

    try {
      await login({
        email: form.email.trim(),
        password: form.password,
      });

      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to sign in. Please try again.');
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setErrors(parsed.fieldErrors);
      }

      const title =
        parsed.status === 429
          ? 'Too many login attempts'
          : parsed.status === 401
          ? 'Invalid credentials'
          : 'Sign in failed';

      setFeedback({
        type: 'error',
        title,
        message: parsed.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your PayDost wallet and transactions."
      footer={
        <p className="text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Create one
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {sessionExpired && !feedback && (
          <Alert variant="info" title="Session expired">
            Your session has expired. Please sign in again to continue.
          </Alert>
        )}

        {feedback && (
          <Alert variant={feedback.type} title={feedback.title}>
            {feedback.message}
          </Alert>
        )}

        <Input
          id="login-email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          icon={Mail}
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          disabled={isSubmitting}
          autoComplete="email"
        />

        <Input
          id="login-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Enter your password"
          icon={Lock}
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          disabled={isSubmitting}
          autoComplete="current-password"
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          disabled={isSubmitting}
          className="mt-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing in…</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}

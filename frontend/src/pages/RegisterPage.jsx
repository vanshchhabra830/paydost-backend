import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../api/apiClient';

export default function RegisterPage() {
  const { isAuthenticated, isInitializing, register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
  });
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
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please provide a valid email address.';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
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

    try {
      const response = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      setFeedback({
        type: 'success',
        title: response.message || 'Account created successfully',
        email: response.email || form.email.trim(),
      });
      setForm({ fullName: '', email: '', password: '' });
    } catch (error) {
      const parsed = extractApiError(error, 'Registration failed. Please try again.');
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setErrors(parsed.fieldErrors);
      }

      setFeedback({
        type: 'error',
        title: parsed.status === 409 ? 'Email already registered' : 'Registration failed',
        message: parsed.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Open a free PayDost wallet and start transferring money in seconds."
      footer={
        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {feedback?.type === 'success' && (
          <Alert variant="success" title={feedback.title}>
            Your wallet for <strong>{feedback.email}</strong> is ready.{' '}
            <Link to="/login" className="font-semibold underline">
              Sign in now
            </Link>{' '}
            to access your account.
          </Alert>
        )}

        {feedback?.type === 'error' && (
          <Alert variant="error" title={feedback.title}>
            {feedback.message}
          </Alert>
        )}

        <Input
          id="register-fullname"
          name="fullName"
          type="text"
          label="Full name"
          placeholder="Aarav Mehta"
          icon={User}
          value={form.fullName}
          onChange={handleChange}
          error={errors.fullName}
          disabled={isSubmitting}
          autoComplete="name"
        />

        <Input
          id="register-email"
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
          id="register-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Minimum 6 characters"
          icon={Lock}
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          hint="Must be at least 6 characters long."
          disabled={isSubmitting}
          autoComplete="new-password"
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
              <span>Creating account…</span>
            </>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}

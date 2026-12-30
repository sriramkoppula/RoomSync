import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { validateEmail, validatePassword } from '../utils/validators';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailErr = validateEmail(form.email);
    const passwordErr = validatePassword(form.password, 1);

    if (emailErr || passwordErr) {
      setErrors({ email: emailErr, password: passwordErr });
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      await login({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back to RoomSync!', 'Signed In');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setApiError(err.formattedMessage || err.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-card-header">
        <h2>Welcome back</h2>
        <p>Sign in to manage your household, expenses, and tasks.</p>
      </div>

      {apiError && (
        <div className="alert alert-danger mb-4" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="alert-content">{apiError}</div>
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="login-email" className="form-label">
            Email Address <span className="required">*</span>
          </label>
          <div className="input-with-icon">
            <span className="input-icon-left">
              <Mail size={16} />
            </span>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className={`form-input pad-left ${errors.email ? 'has-error' : ''}`}
              value={form.email}
              onChange={handleChange('email')}
              disabled={submitting}
            />
          </div>
          {errors.email && <span className="form-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="login-password" className="form-label">
            Password <span className="required">*</span>
          </label>
          <div className="input-with-icon">
            <span className="input-icon-left">
              <Lock size={16} />
            </span>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              className={`form-input pad-left pad-right ${errors.password ? 'has-error' : ''}`}
              value={form.password}
              onChange={handleChange('password')}
              disabled={submitting}
            />
            <button
              type="button"
              className="input-icon-right"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && <span className="form-error">{errors.password}</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block mt-2" disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner spinner-sm" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <div className="auth-switch">
        New to RoomSync? <Link to="/register">Create an account</Link>
      </div>
    </AuthLayout>
  );
}

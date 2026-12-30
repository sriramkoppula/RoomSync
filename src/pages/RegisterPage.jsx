import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { validateEmail, validateName, validatePassword } from '../utils/validators';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password, 8),
      confirmPassword:
        form.confirmPassword !== form.password ? 'Passwords do not match.' : '',
    };

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      const result = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      if (result?.token || result?.accessToken || result?.jwt) {
        toast.success('Account created! Welcome to RoomSync.', 'Registration Complete');
        navigate('/dashboard', { replace: true });
      } else {
        toast.success('Account created! Please sign in.', 'Registration Complete');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setApiError(err.formattedMessage || err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-card-header">
        <h2>Create your account</h2>
        <p>Start managing shared expenses, tasks, and settlements with your roommates.</p>
      </div>

      {apiError && (
        <div className="alert alert-danger mb-4" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="alert-content">{apiError}</div>
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="reg-name" className="form-label">
            Full Name <span className="required">*</span>
          </label>
          <div className="input-with-icon">
            <span className="input-icon-left">
              <User size={16} />
            </span>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Aarav Sharma"
              className={`form-input pad-left ${errors.name ? 'has-error' : ''}`}
              value={form.name}
              onChange={handleChange('name')}
              disabled={submitting}
            />
          </div>
          {errors.name && <span className="form-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="reg-email" className="form-label">
            Email Address <span className="required">*</span>
          </label>
          <div className="input-with-icon">
            <span className="input-icon-left">
              <Mail size={16} />
            </span>
            <input
              id="reg-email"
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
          <label htmlFor="reg-password" className="form-label">
            Password <span className="required">*</span>
          </label>
          <div className="input-with-icon">
            <span className="input-icon-left">
              <Lock size={16} />
            </span>
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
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
          {errors.password ? (
            <span className="form-error">{errors.password}</span>
          ) : (
            <span className="form-hint">Password must be at least 8 characters</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="reg-confirm" className="form-label">
            Confirm Password <span className="required">*</span>
          </label>
          <div className="input-with-icon">
            <span className="input-icon-left">
              <Lock size={16} />
            </span>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              className={`form-input pad-left ${errors.confirmPassword ? 'has-error' : ''}`}
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              disabled={submitting}
            />
          </div>
          {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block mt-2" disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner spinner-sm" />
              Creating account...
            </>
          ) : (
            <>
              Create Account
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <div className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </div>
    </AuthLayout>
  );
}

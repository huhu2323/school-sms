import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await register({ name, email, password });
      navigate('/dashboard');
    } catch {
      setError('Could not create account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-mark">
            <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>
              school
            </span>
          </div>
          <h1>EduManager</h1>
        </div>
        <h2>Create an Account</h2>
        <p>Set up admin access for the institution.</p>
        {error && <p className="form-error">{error}</p>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Name
            <div className="input-icon-field">
              <span className="material-symbols-outlined">person</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required />
            </div>
          </label>
          <label>
            Email
            <div className="input-icon-field">
              <span className="material-symbols-outlined">mail</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. admin@school.edu"
                required
              />
            </div>
          </label>
          <label>
            Password
            <div className="input-icon-field">
              <span className="material-symbols-outlined">lock</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                minLength={8}
              />
            </div>
          </label>
          <button type="submit" className="button-block" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Register'}
          </button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

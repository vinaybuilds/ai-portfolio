import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AuthPage.css';

interface Props {
  mode: 'login' | 'register';
}

export default function AuthPage({ mode }: Props) {
  const { login, register, loginWithProvider } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const isRegister = mode === 'register';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }
    try {
      if (isRegister) {
        if (!name.trim()) {
          setError('Please enter your name.');
          return;
        }
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Auth failed');
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-bg" aria-hidden />
      <div className="auth-panel fade-up">
        <div className="auth-brand">
          <div className="auth-logo" aria-hidden>
            ON
          </div>
          <h1>OutNow AI</h1>
          <p>Outbound agent that researches, finds leads, and runs campaigns.</p>
        </div>

        <div className="auth-card">
          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="auth-sub">
            {isRegister ? 'Start on Free — upgrade anytime.' : 'Log in to continue your campaigns.'}
          </p>

          <div className="oauth-row">
            <button
              type="button"
              className="oauth-btn"
              onClick={() => {
                void loginWithProvider('google').catch((err) =>
                  setError(err instanceof Error ? err.message : 'OAuth failed'),
                );
              }}
            >
              <GoogleIcon />
              Continue with Google
            </button>
            <button
              type="button"
              className="oauth-btn"
              onClick={() => {
                void loginWithProvider('apple').catch((err) =>
                  setError(err instanceof Error ? err.message : 'OAuth failed'),
                );
              }}
            >
              <AppleIcon />
              Continue with Apple
            </button>
          </div>

          <div className="auth-divider">
            <span>or</span>
          </div>

          <form className="auth-form" onSubmit={onSubmit}>
            {isRegister && (
              <label>
                <span>Full name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  autoComplete="name"
                />
              </label>
            )}
            <label>
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
              />
            </label>
            {error && <p className="auth-error">{error}</p>}
            <button type="submit" className="auth-primary">
              {isRegister ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? (
              <>
                Already have an account? <Link to="/login">Log in</Link>
              </>
            ) : (
              <>
                New here? <Link to="/register">Create account</Link>
              </>
            )}
          </p>
        </div>

        <p className="auth-foot">
          Need help? Helpline <a href="tel:+18886689669">+1 (888) 668-9669</a>
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path
        fill="#EA4335"
        d="M9 7.2v3.5h4.9c-.2 1.1-1.5 3.3-4.9 3.3-3 0-5.4-2.5-5.4-5.5S6 3 9 3c1.7 0 2.8.7 3.5 1.3l2.4-2.3C13.5.8 11.4 0 9 0 4 0 0 4 0 9s4 9 9 9c5.2 0 8.6-3.6 8.6-8.8 0-.6-.1-1-.1-1.5H9z"
      />
      <path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1-.1-1.5H9v3.5h4.9c-.4 1.8-1.7 3-3.6 3.8l2.9 2.2c1.7-1.6 2.7-4 2.7-6.8.1-.4.1-.8.1-1.2z" opacity=".0" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="16" height="18" viewBox="0 0 16 18" fill="currentColor" aria-hidden>
      <path d="M13.2 9.4c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.7 0-1.7-.7-2.8-.7-1.4 0-2.8.9-3.5 2.2-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.6.7 2.8.7 1.2 0 1.9-1 2.6-2 .8-1.2 1.1-2.3 1.1-2.4-.1 0-2.2-.9-2.5-3.7zM10.8 2.8c.6-.7 1-1.7.9-2.8-1 0-2.1.6-2.8 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2.1-.5 2.9-1.3z" />
    </svg>
  );
}

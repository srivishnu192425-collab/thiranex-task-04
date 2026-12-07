import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthModal({ initialMode = 'login', onClose, onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const loggedUser = await login(identifier, password);
        onSuccess?.(`Welcome back, @${loggedUser.username}!`);
      } else {
        const createdUser = await register({ username, email, password, bio });
        onSuccess?.(`Account created! Welcome, @${createdUser.username}.`);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = (demoEmail) => {
    setMode('login');
    setIdentifier(demoEmail);
    setPassword('demo1234');
    setError('');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="modal-card">
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close authentication modal"
        >
          <X size={18} />
        </button>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        <h2 id="auth-title" className="modal-heading">
          {mode === 'login' ? 'Welcome back to Inkwell' : 'Join the Inkwell community'}
        </h2>
        <p className="modal-subheading">
          {mode === 'login'
            ? 'Sign in to publish posts, edit your articles, and join discussions.'
            : 'Create your writer profile to publish stories and comment on posts.'}
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack-form">
          {mode === 'register' ? (
            <>
              <label className="field">
                <span>Username</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  placeholder="e.g. sri_writes"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>

              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </>
          ) : (
            <label className="field">
              <span>Email or Username</span>
              <input
                type="text"
                required
                placeholder="arjun@inkwell.dev or arjun_mehta"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </label>
          )}

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {mode === 'register' && (
            <label className="field">
              <span>Short Bio (optional)</span>
              <input
                type="text"
                maxLength={240}
                placeholder="Tell readers what you write about..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </label>
          )}

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="demo-box">
          <div className="demo-box-header">
            <Sparkles size={14} />
            <span>Quick Demo Accounts (password: demo1234)</span>
          </div>
          <div className="demo-box-actions">
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => fillDemoCredentials('arjun@inkwell.dev')}
            >
              Use @arjun_mehta
            </button>
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => fillDemoCredentials('maya@inkwell.dev')}
            >
              Use @maya_lin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

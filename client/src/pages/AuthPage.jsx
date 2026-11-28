import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Code2, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/client.js';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function change(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (isRegister && values.password !== values.confirm) {
      setError('Your passwords don’t match.');
      return;
    }
    if (values.password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      if (isRegister) await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      else await login({ email: values.email.trim(), password: values.password });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="auth-brand"><div className="brand-mark"><Code2 size={18} /></div><span>code<span style={{ color: 'var(--lime)' }}>recall</span></span></div>
        <div className="auth-hero">
          <span className="auth-hero-kicker">THE SPACE BETWEEN SOLVING & MASTERY</span>
          <h1>Make what you<br />learn <em>last.</em></h1>
          <p>A considered workspace for your DSA journey. Keep your solutions close, and let spaced repetition do the remembering.</p>
        </div>
        <div className="auth-quote">“It’s not what you know. It’s what you can recall.” <span>— your future self</span></div>
      </section>
      <section className="auth-card-wrap">
        <div className="auth-card">
          <span className="eyebrow">{isRegister ? 'START YOUR PRACTICE' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? 'Create your account' : 'Sign in to CodeRecall'}</h2>
          <p>{isRegister ? 'Build a habit of remembering what matters.' : 'Pick up right where your practice left off.'}</p>
          <form className="auth-form" onSubmit={submit}>
            {isRegister && <div className="form-field"><label htmlFor="name">Your name</label><input id="name" name="name" className="input-field" value={values.name} onChange={change} autoComplete="name" required minLength={2} maxLength={80} /></div>}
            <div className="form-field"><label htmlFor="email">Email address</label><input id="email" name="email" className="input-field" type="email" value={values.email} onChange={change} autoComplete="email" required /></div>
            <div className="form-field"><label htmlFor="password">Password</label><input id="password" name="password" className="input-field" type="password" value={values.password} onChange={change} autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={8} /></div>
            {isRegister && <div className="form-field"><label htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" className="input-field" type="password" value={values.confirm} onChange={change} autoComplete="new-password" required /></div>}
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button type="submit" className="primary-button auth-submit" disabled={submitting}>{submitting && <LoaderCircle size={14} className="spin" />}{isRegister ? 'Create account' : 'Sign in'} <span aria-hidden="true">→</span></button>
          </form>
          <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to CodeRecall?'}<Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></div>
        </div>
      </section>
    </div>
  );
}

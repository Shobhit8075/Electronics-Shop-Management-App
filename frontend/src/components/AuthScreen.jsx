import { useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, LockKeyhole, Mail, ShoppingBag, UserRound } from 'lucide-react';
import api from '../api';
import { Spinner } from './LoadingState';

const AuthScreen = ({ initialError, onAuthenticated }) => {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const { data } = await api.post('/auth/login', { email, password });
        localStorage.setItem('chaurasia_electronics_token', data.token);
        onAuthenticated(data.user);
      } else if (mode === 'register') {
        const { data } = await api.post('/auth/register', { name, email, password });
        localStorage.setItem('chaurasia_electronics_token', data.token);
        onAuthenticated(data.user);
      } else if (mode === 'forgot') {
        const { data } = await api.post('/auth/password/request-code', { email });
        setMode('reset');
        setMessage(data.message);
      } else {
        const { data } = await api.post('/auth/password/reset', { email, code, password });
        setMode('login');
        setPassword('');
        setCode('');
        setMessage(data.message);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Sign in failed. Check the shop server and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <section className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark brand-mark-large"><ShoppingBag size={25} /></span>
          <div><strong>Chaurasia</strong><span>Electronics</span></div>
        </div>
        <p className="eyebrow">YOUR STORE, IN CONTROL</p>
        <h1>{mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Enter reset code'}</h1>
        <p className="auth-intro">
          {mode === 'login' && 'Sign in to manage your shop account.'}
          {mode === 'register' && 'Create a separate account for your shop data.'}
          {mode === 'forgot' && 'Enter the email address linked to your account.'}
          {mode === 'reset' && `Enter the code sent to ${email} and choose a new password.`}
        </p>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && (
            <label className="field">
              <span>Your name</span>
              <span className="input-wrap"><UserRound size={17} /><input autoComplete="name" required minLength={2} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Rahul Chaurasia" /></span>
            </label>
          )}
          {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
            <label className="field">
              <span>Email address</span>
              <span className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@gmail.com" /></span>
            </label>
          )}
          {mode === 'login' && (
            <label className="field">
              <span>Password</span>
              <span className="input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></span>
            </label>
          )}
          {mode === 'register' && (
            <label className="field">
              <span>Password</span>
              <span className="input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></span>
            </label>
          )}
          {mode === 'reset' && (
            <label className="field">
              <span>Email reset code</span>
              <span className="input-wrap"><KeyRound size={17} /><input inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} placeholder="6-digit code" /></span>
            </label>
          )}
          {mode === 'reset' && (
            <label className="field">
              <span>New password</span>
              <span className="input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></span>
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="button button-primary auth-submit" disabled={busy} aria-busy={busy}>
            {busy ? <><Spinner /> Please wait...</> : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset code' : 'Reset password'}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>
        <div className="auth-links">
          {mode === 'login' && <><button type="button" onClick={() => { setMode('forgot'); setError(''); setMessage(''); }}>Forgot password?</button><button type="button" onClick={() => { setMode('register'); setError(''); setMessage(''); }}>Create account</button></>}
          {mode !== 'login' && <button type="button" onClick={() => { setMode(mode === 'reset' ? 'forgot' : 'login'); setError(''); setMessage(''); }}><ArrowLeft size={14} /> Back</button>}
        </div>
        <div className="auth-footnote"><KeyRound size={15} /> Your shop data is protected by your account.</div>
      </section>
    </main>
  );
};

export default AuthScreen;

import { useState } from 'react';
import { ArrowRight, KeyRound, LockKeyhole, Mail, ShoppingBag, UserRound } from 'lucide-react';
import api from '../api';
import { Spinner } from './LoadingState';

const AuthScreen = ({ setupComplete, initialError, onAuthenticated }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post(setupComplete ? '/auth/login' : '/auth/setup', {
        name,
        email,
        password,
      });
      localStorage.setItem('chaurasia_electronics_token', data.token);
      onAuthenticated(data.user);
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
        <h1>{setupComplete ? 'Welcome back' : 'Set up your shop'}</h1>
        <p className="auth-intro">
          {setupComplete
            ? 'Sign in to manage products, sales and service.'
            : 'Create the first admin account to get your store ready.'}
        </p>
        <form className="auth-form" onSubmit={submit}>
          {!setupComplete && (
            <label className="field">
              <span>Your name</span>
              <span className="input-wrap"><UserRound size={17} /><input autoComplete="name" required minLength={2} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Rahul Chaurasia" /></span>
            </label>
          )}
          <label className="field">
            <span>Email address</span>
            <span className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@shop.com" /></span>
          </label>
          <label className="field">
            <span>Password</span>
            <span className="input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete={setupComplete ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" disabled={busy} aria-busy={busy}>
            {busy ? <><Spinner /> Please wait...</> : setupComplete ? 'Sign in' : 'Create shop admin'}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>
        <div className="auth-footnote"><KeyRound size={15} /> Your shop data is protected by your account.</div>
      </section>
    </main>
  );
};

export default AuthScreen;

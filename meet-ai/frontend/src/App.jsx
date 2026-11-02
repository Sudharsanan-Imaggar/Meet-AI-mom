import React, { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import UploadMeeting from './pages/UploadMeeting.jsx';
import MeetingDetails from './pages/MeetingDetails.jsx';
import Tasks from './pages/Tasks.jsx';
import api, { getError } from './api.js';
import './auth.css';

const nav = [
  { to: '/', label: 'Dashboard', icon: '▦' },
  { to: '/upload', label: 'Upload meeting', icon: '＋' },
  { to: '/tasks', label: 'All tasks', icon: '☑' }
];

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(undefined);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [authError, setAuthError] = useState('');
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        setDisclaimerAccepted(data.disclaimerAccepted);
      })
      .catch(error => {
        setUser(null);
        if (error?.response?.status !== 401) setAuthError(getError(error));
      });
  }, []);

  async function submitAuth(values) {
    try {
      const { data } = await api.post(`/auth/${location.pathname === '/signup' ? 'signup' : 'signin'}`, values);
      setUser(data.user);
      setDisclaimerAccepted(false);
      setAuthError('');
      navigate('/disclaimer', { replace: true });
    } catch (error) {
      setAuthError(getError(error));
    }
  }

  async function signOut() {
    try {
      await api.post('/auth/signout');
      setUser(null);
      setDisclaimerAccepted(false);
      setAuthError('');
      navigate('/login', { replace: true });
    } catch (error) {
      setAuthError(getError(error));
    }
  }

  async function acceptDisclaimer() {
    try {
      await api.post('/auth/accept-disclaimer');
      setDisclaimerAccepted(true);
      setAuthError('');
      navigate('/', { replace: true });
    } catch (error) {
      setAuthError(getError(error));
    }
  }

  if (user === undefined) {
    return <div className="auth-page"><div className="auth-loading">Loading your workspace…</div></div>;
  }

  if (!user) {
    const mode = location.pathname === '/signup' ? 'signup' : 'signin';
    return <div className="auth-page">
      <div className="auth-welcome">
        <NavLink to="/login" className="brand auth-brand"><span className="brand-mark">M</span><span>Meet<span className="brand-ai">AI</span><small>MEETING WORKSPACE</small></span></NavLink>
        <h1>Your meetings, organized.</h1>
        <p>Sign in or create an account to manage your meeting notes and action items.</p>
        <AuthDialog key={mode} mode={mode} error={authError} onSwitch={nextMode => { setAuthError(''); navigate(nextMode === 'signup' ? '/signup' : '/login'); }} onSubmit={submitAuth} />
      </div>
    </div>;
  }

  if (!disclaimerAccepted) {
    if (location.pathname !== '/disclaimer') return <Navigate to="/disclaimer" replace />;
    return <Disclaimer error={authError} onAccept={acceptDisclaimer} onLogout={signOut} />;
  }

  if (location.pathname === '/disclaimer') return <Navigate to="/" replace />;
  if (location.pathname === '/login' || location.pathname === '/signup') return <Navigate to="/" replace />;

  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand"><span className="brand-mark">M</span><span>Meet<span className="brand-ai">AI</span><small>MEETING WORKSPACE</small></span></NavLink>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><span className="nav-icon">{item.icon}</span>{item.label}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="local-pill"><span /> Local workspace</div><p>Your meetings stay on this device.</p></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><span className="breadcrumb">Workspace</span><span className="breadcrumb-sep">/</span><strong>{location.pathname.startsWith('/meetings/') ? 'Meeting details' : location.pathname === '/upload' ? 'New meeting' : location.pathname === '/tasks' ? 'Tasks' : 'Dashboard'}</strong></div><div className="topbar-right"><span className="local-mode"><span className="status-dot" /> Local mode</span><div className="auth-actions"><span className="auth-user" title={user.email}>{user.name}</span><button type="button" className="button secondary auth-button" onClick={signOut}>Sign out</button></div></div></header>
      <div className="page-content">
        {authError && <div className="alert error">{authError}</div>}
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/upload" element={<UploadMeeting />} />
          <Route path="/meetings/:id" element={<MeetingDetails />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="*" element={<div className="empty-state"><h2>Page not found</h2><NavLink to="/">Return to dashboard</NavLink></div>} />
        </Routes>
      </div>
      <footer className="footer">MeetAI <span>·</span> Local-first meeting notes and action items</footer>
    </main>
  </div>;
}

function AuthDialog({ mode, error, onSwitch, onSubmit }) {
  const isSignUp = mode === 'signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [validationError, setValidationError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (isSignUp && password !== passwordConfirmation) {
      setValidationError('Passwords do not match.');
      return;
    }
    setValidationError('');
    setBusy(true);
    await onSubmit({
      ...(isSignUp ? { name: name.trim(), passwordConfirmation } : {}),
      email: email.trim(),
      password
    });
    setBusy(false);
  }

  return <section className="auth-dialog auth-card" role="region" aria-labelledby="auth-title">
    <div className="eyebrow">{isSignUp ? 'GET STARTED' : 'WELCOME BACK'}</div>
    <h2 id="auth-title">{isSignUp ? 'Create your account' : 'Sign in to MeetAI'}</h2>
    <p className="auth-description">{isSignUp ? 'Create an account to save and access your workspace.' : 'Sign in to continue to your meeting workspace.'}</p>
    {(error || validationError) && <div className="alert error auth-error" role="alert">{validationError || error}</div>}
    <form className="auth-form" onSubmit={submit}>
      {isSignUp && <label className="field-label">Name<input className="text-input" type="text" value={name} onChange={event => setName(event.target.value)} autoComplete="name" maxLength={80} required /></label>}
      <label className="field-label">Email<input className="text-input" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" autoFocus required /></label>
      <label className="field-label">Password<input className="text-input" type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={8} maxLength={128} required /></label>
      {isSignUp && <label className="field-label">Re-enter password<input className="text-input" type="password" value={passwordConfirmation} onChange={event => setPasswordConfirmation(event.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /></label>}
      <button type="submit" className="button primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}</button>
    </form>
    <p className="auth-switch">{isSignUp ? 'Already have an account?' : 'New to MeetAI?'} <button type="button" className="auth-link" onClick={() => onSwitch(isSignUp ? 'signin' : 'signup')}>{isSignUp ? 'Sign in' : 'Create an account'}</button></p>
  </section>;
}

function Disclaimer({ error, onAccept, onLogout }) {
  return <div className="auth-page">
    <section className="disclaimer-card" aria-labelledby="disclaimer-title">
      <div className="brand disclaimer-brand"><span className="brand-mark">M</span><span>Meet<span className="brand-ai">AI</span><small>MEETING WORKSPACE</small></span></div>
      <div className="eyebrow">BEFORE YOU CONTINUE</div>
      <h1 id="disclaimer-title">Recording disclaimer</h1>
      <p className="disclaimer-copy">Meet AI records audio only when you start recording. The recorded audio is converted to text using Whisper, and the transcript is sent to Gemini AI to generate Minutes of Meeting (MoM), action items, and meeting summaries.<br /><br />By clicking 'I Agree', you confirm that you have permission to record the meeting and that all participants are aware of the recording.</p>
      {error && <div className="alert error auth-error" role="alert">{error}</div>}
      <div className="disclaimer-actions">
        <button type="button" className="button primary" onClick={onAccept}>I Agree</button>
        <button type="button" className="button secondary" onClick={onLogout}>Logout</button>
      </div>
    </section>
  </div>;
}

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Activity, LogOut, Target, UserRound, X } from 'lucide-react';
import { useAccount } from '../../hooks/useAccount';
import { strongPassword, supabase, usernameEmail, validUsername } from '../../lib/supabase';

export function AccountPanel({ onActivity, onProfile }: { onActivity: () => void; onProfile: () => void }) {
  const { user, progress, loading, notice, pending, retrySync } = useAccount();
  const [open, setOpen] = useState(false);
  const [signup, setSignup] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>('input, button')?.focus();
    return () => { setPassword(''); previous?.focus(); };
  }, [open]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    if (!supabase) return;
    if (!validUsername(username)) { setError('Use 3–24 letters, numbers, or underscores.'); return; }
    if (signup && !strongPassword(password)) { setError('Use at least 12 characters with uppercase, lowercase, a number, and a symbol.'); return; }
    setBusy(true);
    try {
      const credentials = { email: usernameEmail(username), password };
      const result = signup ? await supabase.auth.signUp({ ...credentials, options: { data: { username: username.toLowerCase() } } }) : await supabase.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (!result.data.session) throw new Error('Account setup needs attention: disable email confirmation in Supabase for username-only accounts.');
      setPassword(''); setOpen(false);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to connect. Please try again.'); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true); setError('');
    try {
      const result = await supabase?.auth.signOut();
      if (result?.error) throw result.error;
      setOpen(false);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign out. Please try again.'); }
    finally { setBusy(false); }
  }
  return <>
    <button className="account-trigger" onClick={() => setOpen(true)} aria-label="Open account"><UserRound size={17} /><span>{user?.user_metadata.username ?? 'Sign in'}</span></button>
    {open && <div className="dialog-backdrop" onClick={() => { setOpen(false); setPassword(''); }}>
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="account-title" className="account-dialog" onClick={e => e.stopPropagation()} onKeyDown={e => {
        if (e.key === 'Escape') setOpen(false);
        if (e.key === 'Tab') {
          const fields = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href]')];
          const first = fields[0], last = fields[fields.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }
      }}>
        <button className="dialog-close" aria-label="Close account" onClick={() => { setOpen(false); setPassword(''); }}><X size={20} /></button>
        <div className="account-dialog-heading"><span className="account-heading-icon"><UserRound size={18}/></span><div><p className="account-eyebrow">{user ? 'ACCOUNT' : 'TYPINGHORSE ACCOUNT'}</p><h2 id="account-title">{user ? `Welcome, ${user.user_metadata.username}` : signup ? 'Create your account' : 'Sign in'}</h2></div></div>
        {user ? <>
          <div className="account-summary"><div><strong>{progress.lessons.length}</strong><span>lessons</span></div><div><strong>{progress.sessions.length}</strong><span>sessions</span></div></div>
          <p className="account-sync" role="status">{loading ? 'Loading saved progress…' : notice || (pending ? `${pending} updates waiting to sync.` : 'Progress synced')}</p>
          {(notice || pending > 0) && <button className="text-button account-retry" onClick={retrySync}>Retry sync</button>}
          <div className="account-actions"><button className="secondary-button" onClick={() => { setOpen(false); onProfile(); }}><Target size={15}/> Profile & goals</button><button className="secondary-button" onClick={() => { setOpen(false); onActivity(); }}><Activity size={15}/> Activity</button></div>
          <button className="account-signout" disabled={busy} onClick={signOut}><LogOut size={16}/>{busy ? 'Signing out…' : 'Sign out'}</button>
        </> : !supabase ? <p>Accounts will be available once Supabase is connected. Tests, practice, and games are ready to use. See SETUP.md to enable accounts and saved learning progress.</p> : <form className="account-form" onSubmit={submit}>
          <div className="account-mode-tabs" role="group" aria-label="Account action">
            <button type="button" aria-pressed={!signup} onClick={() => { setSignup(false); setError(''); setPassword(''); }}>Sign in</button>
            <button type="button" aria-pressed={signup} onClick={() => { setSignup(true); setError(''); setPassword(''); }}>Create account</button>
          </div>
          <label htmlFor="account-username">Username<input id="account-username" autoFocus autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} minLength={3} maxLength={24} required value={username} onChange={e => setUsername(e.target.value)} placeholder="your_username" /></label>
          <label htmlFor="account-password">Password<input id="account-password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} required value={password} onChange={e => setPassword(e.target.value)} /></label>
          {signup && <small>Use 12+ characters with uppercase, lowercase, a number, and a symbol. Username-only accounts cannot reset passwords by email.</small>}
          <button className="primary-button" disabled={busy || loading}>{busy ? 'Connecting…' : signup ? 'Create account' : 'Sign in'}</button>
        </form>}
        {error && <p role="alert" className="form-error">{error}</p>}
      </section>
    </div>}
  </>;
}

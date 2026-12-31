import { ChartNoAxesColumn, LogOut, Target, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { strongPassword, supabase, usernameEmail, validUsername } from '../../lib/supabase';
import { Dialog } from '../ui/Dialog';

/** Opens the sign-in window from anywhere. */
export const askToSignIn = () => window.dispatchEvent(new Event('th-sign-in'));

export function AccountPanel({ onActivity, onProfile }: { onActivity: () => void; onProfile: () => void }) {
  const { user, progress, loading, notice, pending, retrySync, guestSessions, importGuest, clearGuest } = useAccount();
  const [open, setOpen] = useState(false);
  const [signup, setSignup] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const show = () => setOpen(true); window.addEventListener('th-sign-in', show); return () => window.removeEventListener('th-sign-in', show); }, []);
  const close = () => { setOpen(false); setPassword(''); setError(''); };
  async function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    if (!supabase) return;
    if (!validUsername(username)) { setError('Use 3 to 24 letters, numbers or underscores.'); return; }
    if (signup && !strongPassword(password)) { setError('Use at least 12 characters, with a capital, a small letter, a number and a symbol.'); return; }
    setBusy(true);
    try {
      const credentials = { email: usernameEmail(username), password };
      const result = signup ? await supabase.auth.signUp({ ...credentials, options: { data: { username: username.toLowerCase() } } }) : await supabase.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (!result.data.session) throw new Error('Account setup needs attention: disable email confirmation in Supabase for username-only accounts.');
      close();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not connect. Please try again.'); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true); setError('');
    try {
      const result = await supabase?.auth.signOut();
      if (result?.error) throw result.error;
      close();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not sign out. Please try again.'); }
    finally { setBusy(false); }
  }
  const title = user ? `Hello, ${user.user_metadata.username ?? 'typist'}` : signup ? 'Create an account' : supabase ? 'Sign in' : 'Your progress';
  return <>
    <button type="button" className="rail-control account-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog"><UserRound/><span>{user?.user_metadata.username ?? (supabase ? 'Sign in' : 'Account')}</span></button>
    {open && <Dialog title={title} description={user ? undefined : supabase ? 'Keep your progress on every device you type on.' : undefined} onClose={close}>
      {user ? <>
        <div className="account-summary"><div><strong>{progress.lessons.length}</strong><span>lessons passed</span></div><div><strong>{progress.sessions.length}</strong><span>runs saved</span></div></div>
        <p role="status" className="quiet">{loading ? 'Loading your progress…' : notice || (pending ? `${pending} runs still to upload.` : 'Everything is saved to your account.')}</p>
        {(notice || pending > 0) && <button className="text-button" onClick={retrySync}>Try uploading again</button>}
        {guestSessions > 0 && <div className="info-banner"><span>This browser also has {guestSessions} {guestSessions === 1 ? 'result' : 'results'} from before you signed in.</span><button className="text-button" onClick={importGuest}>Add to my account</button><button className="text-button" onClick={clearGuest}>Remove</button></div>}
        <div className="account-actions"><button data-autofocus className="secondary-button" onClick={() => { close(); onProfile(); }}><Target size={18}/> Goals</button><button className="secondary-button" onClick={() => { close(); onActivity(); }}><ChartNoAxesColumn size={18}/> Progress</button><button className="secondary-button" disabled={busy} onClick={signOut}><LogOut size={18}/>{busy ? 'Signing out…' : 'Sign out'}</button></div>
      </> : !supabase ? <>
        <p>Accounts are not switched on for this copy of TypingHorse. Lessons, results and goals are kept in this browser.</p>
        <div className="account-actions"><button data-autofocus className="secondary-button" onClick={() => { close(); onProfile(); }}><Target size={18}/> Goals</button><button className="secondary-button" onClick={() => { close(); onActivity(); }}><ChartNoAxesColumn size={18}/> Progress</button></div>
      </> : <form className="account-form" onSubmit={submit}>
        <div className="segmented" role="group" aria-label="Account action">
          <button type="button" aria-pressed={!signup} onClick={() => { setSignup(false); setError(''); setPassword(''); }}>Sign in</button>
          <button type="button" aria-pressed={signup} onClick={() => { setSignup(true); setError(''); setPassword(''); }}>Create account</button>
        </div>
        <label htmlFor="account-username">Username<input id="account-username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} minLength={3} maxLength={24} required value={username} onChange={event => setUsername(event.target.value)}/></label>
        <label htmlFor="account-password">Password<input id="account-password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} required value={password} onChange={event => setPassword(event.target.value)}/></label>
        {signup && <p className="quiet">At least 12 characters, with a capital, a small letter, a number and a symbol. There is no email on file, so a lost password cannot be reset. Keep it somewhere safe.</p>}
        <button className="primary-button" disabled={busy || loading}>{busy ? 'Connecting…' : signup ? 'Create account' : 'Sign in'}</button>
        {guestSessions > 0 && <p className="quiet">You can add what you have typed in this browser once you are in.</p>}
      </form>}
      {error && <p role="alert" className="form-error">{error}</p>}
    </Dialog>}
  </>;
}

import { Download } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { SavedSession } from '../../hooks/useAccount';
import { activityRow, recordEligible } from '../../lib/activity';
import { gaitFor } from '../../lib/gaits';
import { Horse, TypingHorseLogo } from '../brand/Horse';
import { Dialog } from '../ui/Dialog';

const LEAST_SECONDS = 59.5, LEAST_ACCURACY = 90;

/** A certificate for the best honest test: a minute or longer, ordinary text, nine keys in ten right. */
export default function Certificate({ sessions, onClose }: { sessions: SavedSession[]; onClose: () => void }) {
  const best = useMemo(() => sessions.map(activityRow).filter(row => row.session.kind === 'test' && recordEligible(row) && row.wpm !== null && (row.seconds ?? 0) >= LEAST_SECONDS && (row.accuracy ?? 0) >= LEAST_ACCURACY && !row.textType.includes(',')).sort((a, b) => b.wpm! - a.wpm!)[0], [sessions]);
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), paper = useRef<HTMLDivElement>(null);
  async function save() {
    if (!paper.current || busy) return;
    setBusy(true); setError('');
    try {
      const { toPng } = await import('html-to-image'), link = document.createElement('a');
      link.href = await toPng(paper.current, { pixelRatio: 3 }); link.download = 'typinghorse-certificate.png'; link.click();
    } catch { setError('The certificate could not be made. Please try again.'); } finally { setBusy(false); }
  }
  if (!best) return <Dialog title="Speed certificate" onClose={onClose}><p>Take a speed test of one minute or longer, with at least {LEAST_ACCURACY}% accuracy. Your best one goes on the certificate.</p></Dialog>;
  const gait = gaitFor(best.wpm!);
  return <Dialog wide title="Speed certificate" description="Made on this device from your best test of a minute or longer." onClose={onClose}>
    <label className="certificate-name">Name on the certificate<input data-autofocus type="text" className="text-field" value={name} maxLength={36} placeholder="Your name" onChange={event => setName(event.target.value)}/></label>
    <div className="certificate" ref={paper}><div>
      <p className="certificate-brand"><TypingHorseLogo/> TypingHorse</p><p>This certifies that</p><p className="certificate-who">{name.trim() || 'Your name'}</p>
      <p>typed at <strong>{Math.round(best.wpm!)} words per minute</strong></p><p>with {Math.round(best.accuracy! * 10) / 10}% accuracy, over {best.seconds! < 90 ? 'one minute' : `${Math.round(best.seconds! / 60)} minutes`}</p>
      <Horse gait={gait.id}/><p className="certificate-foot"><span>{gait.label}</span><span>{new Date(best.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span><span>typinghorse.com</span></p>
    </div></div>
    <div className="button-row"><button type="button" className="primary-button" disabled={busy} onClick={save}><Download size={18}/> {busy ? 'Making it…' : 'Save as picture'}</button><span role="status" className="quiet">{error || 'A practice certificate, not an official qualification.'}</span></div>
  </Dialog>;
}

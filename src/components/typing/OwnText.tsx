import { useState } from 'react';
import { cleanCustomText } from '../../utils/wordGenerator';
import { Dialog } from '../ui/Dialog';

const KEY = 'th-practice-custom';
/** Text someone pasted in. It stays in this browser and is never saved with a result. */
export function useOwnText() {
  const [text, setText] = useState(() => cleanCustomText(localStorage.getItem(KEY) ?? ''));
  const [editing, setEditing] = useState(false);
  const save = (next: string) => { setText(next); setEditing(false); try { localStorage.setItem(KEY, next); } catch { /* The text still works for this visit. */ } };
  return { text, words: text ? text.split(' ').length : 0, edit: () => setEditing(true), editor: editing ? <OwnTextDialog initial={text} onClose={() => setEditing(false)} onSave={save}/> : null };
}
export const emptyOwnText = ['Paste', 'some', 'text', 'to', 'practise', 'with', 'it.'];

function OwnTextDialog({ initial, onSave, onClose }: { initial: string; onSave: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(initial);
  const clean = cleanCustomText(text), count = clean ? clean.split(' ').length : 0;
  return <Dialog wide title="Type your own text" description="Paste notes, a letter, a poem or a list of words. It stays in this browser." onClose={onClose}>
    <textarea data-autofocus className="custom-text" value={text} maxLength={8000} rows={9} aria-label="Your text" placeholder="Paste or write your text here" onChange={event => setText(event.target.value)}/>
    <div className="button-row"><button type="button" className="primary-button" disabled={!count} onClick={() => onSave(clean)}>Use this text</button><span className="quiet">{count} {count === 1 ? 'word' : 'words'}{text.length > 6000 ? '. Only the first 6,000 characters are used.' : ''}</span></div>
  </Dialog>;
}

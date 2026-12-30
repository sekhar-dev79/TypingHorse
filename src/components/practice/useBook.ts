import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { bookmark, books, openAt, pageCount, setBookmark, type BookId, type BookText } from '../../lib/books';
import { readChoice } from '../test/TypingTest';

const loaded = new Map<BookId, Promise<BookText>>();
const fetchBook = (id: BookId) => {
  let book = loaded.get(id);
  if (!book) { book = fetch(`/data/books/${id}.json`).then(response => { if (!response.ok) throw new Error('missing'); return response.json() as Promise<BookText>; }); book.catch(() => loaded.delete(id)); loaded.set(id, book); }
  return book;
};
/** One open book: which one, its text, and the page someone has reached. */
export function useBook(active: boolean) {
  const { progress } = useAccount(), [id, setId] = useState<BookId>(() => readChoice<BookId>('th-book', books.map(book => book.id), 'alice'));
  const [text, setText] = useState<{ id: BookId; book: BookText } | null>(null), [failed, setFailed] = useState(false), [tries, setTries] = useState(0), [place, setPlace] = useState<{ id: BookId; page: number } | null>(null);
  useEffect(() => { localStorage.setItem('th-book', id); }, [id]);
  useEffect(() => { if (!active) return; let here = true; setFailed(false); fetchBook(id).then(book => { if (here) setText({ id, book }); }, () => { if (here) setFailed(true); }); return () => { here = false; }; }, [active, id, tries]);
  const book = text?.id === id ? text.book : null, page = place?.id === id ? place.page : bookmark(id, progress.sessions), total = book ? pageCount(book) : 0, ended = !!book && page >= total;
  const at = useMemo(() => book ? openAt(book, page) : null, [book, page]);
  const go = useCallback((next: number) => { setPlace({ id, page: next }); setBookmark(id, next); }, [id]);
  // The page in front of someone stays open while they look at their result. The bookmark is already on the next one.
  const finish = useCallback(() => { setPlace({ id, page }); setBookmark(id, page + 1); }, [id, page]);
  return { id, setId, book, at, page: Math.min(page, Math.max(0, total - 1)), total, ended, failed, retry: () => setTries(count => count + 1), go, finish, info: books.find(row => row.id === id)! };
}

import { describeFault } from './faults';
import { supabase } from './supabase';

/** Counting visits and hearing about faults. Neither uses cookies, and neither ever sees what someone types. */
const wanted = () => import.meta.env.PROD && !(navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl && navigator.doNotTrack !== '1';
const address = (url: string) => url.split(/[?#]/)[0]!;

type Queue = ((...args: unknown[]) => void) & { q?: unknown[][] };
export function countVisits() {
  if (!wanted()) return;
  const page = window as unknown as { va?: Queue; vaq?: unknown[][] };
  page.va ??= (...args) => { (page.vaq ??= []).push(args); };
  // Sign-in and race codes can stand behind the # of an address, so only the page itself is counted.
  page.va('beforeSend', (event: { url: string }) => ({ ...event, url: address(event.url) }));
  const script = document.createElement('script');
  script.defer = true; script.src = '/_vercel/insights/script.js';
  document.head.append(script);
}

const MOST = 3, told = new Set<string>();
export function reportFault(error: unknown) {
  if (!supabase || !wanted()) return;
  const fault = describeFault(error, window.location.origin);
  if (!fault || told.size >= MOST || told.has(fault.message)) return;
  told.add(fault.message);
  void supabase.from('error_reports').insert({ ...fault, page: window.location.pathname.slice(0, 200), browser: navigator.userAgent.slice(0, 300) }).then(() => {}, () => {});
}
export function listenForFaults() {
  window.addEventListener('error', event => reportFault(event.error));
  window.addEventListener('unhandledrejection', event => reportFault(event.reason));
  // After an update, an open tab asks for files that are gone. Loading the page again fetches the new ones.
  window.addEventListener('vite:preloadError', event => {
    try { if (Date.now() - Number(sessionStorage.getItem('th-renewed') ?? 0) < 60_000) return; sessionStorage.setItem('th-renewed', String(Date.now())); } catch { return; }
    event.preventDefault(); window.location.reload();
  });
}

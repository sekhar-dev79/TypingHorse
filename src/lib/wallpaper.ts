import { useEffect, useState } from 'react';

const KEY = 'th-wallpaper', CHANGED = 'typinghorse-wallpaper', LARGEST = 2_600_000;
const read = () => { try { const saved = localStorage.getItem(KEY); return saved?.startsWith('data:image/') ? saved : null; } catch { return null; } };

/** The picture behind the pages. It is stored in this browser only. */
export function useWallpaper() {
  const [picture, setPicture] = useState(read);
  useEffect(() => { const update = () => setPicture(read()); window.addEventListener(CHANGED, update); return () => window.removeEventListener(CHANGED, update); }, []);
  return picture;
}
export function removeWallpaper() { localStorage.removeItem(KEY); window.dispatchEvent(new Event(CHANGED)); }

/** Shrinks a photo to screen size, so it fits in browser storage. Returns a message when it cannot be used. */
export async function saveWallpaper(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return 'Pick a picture file, such as a JPEG or PNG.';
  try {
    const bitmap = await createImageBitmap(file);
    for (const [width, quality] of [[1920, .8], [1600, .7], [1280, .6]] as const) {
      const scale = Math.min(1, width / Math.max(bitmap.width, bitmap.height)), canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) break;
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length > LARGEST) continue;
      localStorage.setItem(KEY, data); window.dispatchEvent(new Event(CHANGED));
      return null;
    }
    return 'That picture is too large to keep. Try a smaller one.';
  } catch { return 'That picture could not be opened or saved.'; }
}

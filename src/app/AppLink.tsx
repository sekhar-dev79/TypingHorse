import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { useNavigation } from './navigation';

/** A real link that stays in the app on a plain click. `to` is an address without the first slash. */
export function AppLink({ to, ...rest }: { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const { open } = useNavigation();
  const click = (event: MouseEvent) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return; event.preventDefault(); open(to); };
  return <a {...rest} href={`${import.meta.env.BASE_URL}${to}`} onClick={click}/>;
}

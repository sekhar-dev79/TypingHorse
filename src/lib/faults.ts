/** What is worth sending about a fault, or null for noise from extensions and the browser itself. Quoted text is left out, since it could be someone's own. */
export function describeFault(error: unknown, origin: string): { message: string; place: string } | null {
  const fault = error instanceof Error ? error : null, stack = fault?.stack ?? '';
  if (!fault || /ResizeObserver|extension:\/\//.test(fault.message + stack) || !stack.includes(origin)) return null;
  const clean = (text: string, most: number) => text.replace(/"[^"]*"/g, '"\u2026"').replace(/[?#][^\s:)]*/g, '').slice(0, most);
  const lines = stack.split('\n').filter(line => line.includes(origin)).slice(0, 8).join('\n').split(origin).join('');
  return { message: clean(`${fault.name}: ${fault.message}`, 300), place: clean(lines, 1200) };
}

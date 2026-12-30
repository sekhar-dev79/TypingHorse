export type CheckoutLevel = 'counts' | 'prices' | 'codes';
export interface CheckoutItem { name: string; entry: string }
export const CHECKOUT_SECONDS = 60;
const goods = ['Apples', 'Bread', 'Carrots', 'Coffee', 'Eggs', 'Flour', 'Honey', 'Lamp', 'Milk', 'Mugs', 'Notebook', 'Oats', 'Pears', 'Pens', 'Rice', 'Soap', 'Socks', 'Tea', 'Tomatoes', 'Umbrella'];
export const checkoutLevels: { id: CheckoutLevel; label: string; note: string }[] = [
  { id: 'counts', label: 'Counts', note: 'One to three digits' }, { id: 'prices', label: 'Prices', note: 'With a decimal point' }, { id: 'codes', label: 'Codes', note: 'Eight-digit numbers' },
];
export function checkoutItem(level: CheckoutLevel, previous = '', random = Math.random): CheckoutItem {
  const choices = goods.filter(name => name !== previous), name = choices[Math.floor(random() * choices.length)]!;
  const digits = (count: number) => Array.from({ length: count }, () => Math.floor(random() * 10)).join('');
  if (level === 'counts') return { name, entry: String(1 + Math.floor(random() * [9, 99, 999][Math.floor(random() * 3)]!)) };
  if (level === 'prices') return { name, entry: `${1 + Math.floor(random() * (random() < .6 ? 9 : 99))}.${digits(2)}` };
  return { name, entry: `${1 + Math.floor(random() * 9)}${digits(7)}` };
}
/** Digits typed per minute matter at a till, but a wrong price costs more than a slow one. */
export const checkoutScore = (digits: number, errors: number) => Math.max(0, digits * 10 - errors * 25);

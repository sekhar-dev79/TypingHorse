/** Removes accents, for people whose keyboard has none. */
const special: Record<string, string> = { 'ß': 'ss', 'æ': 'ae', 'Æ': 'Ae', 'œ': 'oe', 'Œ': 'Oe', 'ø': 'o', 'Ø': 'O', 'ł': 'l', 'Ł': 'L', 'ı': 'i', 'đ': 'd', 'ς': 'σ' };
export const withoutAccents = (word: string) => word.replace(/[ßæÆœŒøØłŁıđς]/g, letter => special[letter] ?? letter).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');

const british: Record<string, string> = {
  color: 'colour', favorite: 'favourite', honor: 'honour', neighbor: 'neighbour', labor: 'labour', flavor: 'flavour', humor: 'humour', harbor: 'harbour', rumor: 'rumour', behavior: 'behaviour', vapor: 'vapour', armor: 'armour',
  center: 'centre', theater: 'theatre', meter: 'metre', liter: 'litre', fiber: 'fibre', organize: 'organise', realize: 'realise', recognize: 'recognise', apologize: 'apologise', analyze: 'analyse', memorize: 'memorise', criticize: 'criticise', emphasize: 'emphasise', specialize: 'specialise', organization: 'organisation', civilization: 'civilisation',
  traveling: 'travelling', traveled: 'travelled', traveler: 'traveller', canceled: 'cancelled', canceling: 'cancelling', modeling: 'modelling', labeled: 'labelled', jewelry: 'jewellery', marvelous: 'marvellous', fulfill: 'fulfil', enroll: 'enrol', skillful: 'skilful',
  gray: 'grey', tire: 'tyre', tires: 'tyres', aluminum: 'aluminium', airplane: 'aeroplane', mom: 'mum', mommy: 'mummy', pajamas: 'pyjamas', plow: 'plough', skeptical: 'sceptical', catalog: 'catalogue', dialog: 'dialogue', defense: 'defence', offense: 'offence', practicing: 'practising', cozy: 'cosy', mold: 'mould', maneuver: 'manoeuvre', program: 'programme',
};
/** Follows British spelling and keeps the capital and the punctuation of the word. */
export function britishWord(word: string): string {
  return word.replace(/[a-z]+/i, core => {
    const lower = core.toLowerCase(), stem = lower.endsWith('s') ? lower.slice(0, -1) : lower;
    const found = british[lower] ?? (british[stem] && stem !== lower ? `${british[stem]}s` : undefined);
    return !found ? core : core[0] === core[0]!.toUpperCase() ? found[0]!.toUpperCase() + found.slice(1) : found;
  });
}

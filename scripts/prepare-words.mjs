import fs from 'node:fs';
const source = fs.readFileSync('public/data/english-source.txt', 'utf8');
const words = [...new Set(source.split('\n').map(line => line.split(' ')[0]).filter(word => /^[a-z]{2,20}$/.test(word)))].slice(0, 100000);
if (words.length !== 100000) throw new Error(`Only ${words.length} words found`);
fs.writeFileSync('public/data/english-100k.json', JSON.stringify(words));
fs.unlinkSync('public/data/english-source.txt');
console.log(`Prepared ${words.length} unique frequency-ranked words.`);

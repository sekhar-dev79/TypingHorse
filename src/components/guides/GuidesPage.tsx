import { ArrowLeft } from 'lucide-react';
import { AppLink } from '../../app/AppLink';
import { testLengths } from '../../app/pages';
import { guideFor, guides, type GuideSection } from '../../data/guides';
import './guides.css';

function Section({ part }: { part: GuideSection }) {
  return <section><h2>{part.heading}</h2>
    {part.text?.map(text => <p key={text}>{text}</p>)}
    {part.table && <div className="guide-table" tabIndex={0} role="region" aria-label={part.heading}><table><thead><tr>{part.table.head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead><tbody>{part.table.rows.map(row => <tr key={row[0]}>{row.map((cell, index) => index ? <td key={index}>{cell}</td> : <th key={index} scope="row">{cell}</th>)}</tr>)}</tbody></table></div>}
    {part.list && <ul>{part.list.map(item => <li key={item}>{item}</li>)}</ul>}
  </section>;
}

export default function GuidesPage({ slug }: { slug: string | null }) {
  const guide = guideFor(slug);
  if (!guide) return <div className="guides">
    <header className="page-heading"><div><h1>Typing guides</h1><p>Short answers to the questions people ask most.</p></div></header>
    <ul className="guide-list">{guides.map(row => <li key={row.slug}><AppLink to={`guides/${row.slug}`}><strong>{row.title}</strong><span>{row.summary}</span></AppLink></li>)}</ul>
    <h2>Tests by length</h2><TestLinks/>
  </div>;
  return <article className="guides guide">
    <AppLink to="guides" className="text-button"><ArrowLeft size={18} aria-hidden="true"/> All guides</AppLink>
    <header className="page-heading"><div><h1>{guide.title}</h1><p>{guide.summary}</p></div></header>
    <div className="sheet guide-copy">{guide.sections.map(part => <Section key={part.heading} part={part}/>)}<AppLink to={guide.action.to} className="primary-button">{guide.action.label}</AppLink></div>
    <nav aria-label="More guides"><h2>More guides</h2><ul className="guide-links">{guides.filter(row => row !== guide).map(row => <li key={row.slug}><AppLink to={`guides/${row.slug}`}>{row.title}</AppLink></li>)}</ul></nav>
  </article>;
}

export function TestLinks({ except }: { except?: string }) {
  return <ul className="guide-links">{testLengths.filter(row => row.slug !== except).map(row => <li key={row.slug}><AppLink to={`test/${row.slug}`}>{row.title}</AppLink></li>)}</ul>;
}

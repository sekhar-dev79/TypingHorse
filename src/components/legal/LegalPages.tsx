import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { AppMode } from '../../app/routes';

type LegalPageMode = Extract<AppMode, 'privacy' | 'terms' | 'support'>;
export function LegalPage({ page, onNavigate }: { page: LegalPageMode; onNavigate: (mode: AppMode) => void }) {
  const titles = { privacy: 'Privacy', terms: 'Terms of use', support: 'Support and feedback' };
  return <article className="legal-page">
    <header className="page-heading"><div><h1>{titles[page]}</h1><p>Last updated: December 30, 2026</p></div><button type="button" className="secondary-button" onClick={() => onNavigate('today')}><ArrowLeft size={18}/> Back to TypingHorse</button></header>
    {page === 'privacy' && <div className="legal-copy">
      <p>TypingHorse is a typing practice and learning app. This page explains the information the app may process when you use it.</p>
      <h2>Information stored</h2><p>If you create an account, the app uses your username and authentication credentials to provide access. Passwords are handled by Supabase Authentication and are not stored as readable text by TypingHorse.</p>
      <p>When you use the app, it may save your typing tests, practice sessions, lesson progress, game results, settings, and related activity so your progress can be shown across sessions. These records may include scores, selected modes and vocabulary, timestamps, time spent, and which keys you mistype or type slowly.</p>
      <p>You can use the app without an account. Your latest 200 results, your lessons, goals and settings are then kept only in this browser. Clearing the browser’s site data removes them. If you create an account later, you can choose to add these results to it.</p>
      <p>Text that you paste into “Your own text” stays in this browser. It is not saved with your results or sent to your account.</p>
      <p>The Dictation game reads words aloud with your browser’s own speech feature. Some browsers use an online voice service for this, which then receives the words being read.</p>
      <h2>Where it is stored</h2><p>When you are signed in, account and activity data is stored using Supabase, the backend service configured for TypingHorse. The app is hosted on Vercel. These services process data to provide the app.</p>
      <h2>Leaderboards</h2><p>You appear on a leaderboard only after you choose to join. Then anyone can see your username, your best speeds, accuracy and scores in tests, games and daily rides, how many minutes you practise, and on which day you did it. Results from before you joined count too. To check a run, our server reads its recording. When you leave, your results are removed from the leaderboards. Choose a username that does not give away your real name.</p>
      <h2>Counting visits</h2><p>We use Vercel Web Analytics to see which pages are visited, from which country and with what kind of device. It uses no cookies and builds no profile of you. The part of an address after “?” or “#” is left out.</p>
      <h2>When something breaks</h2><p>If the app runs into a fault, it can send a short report: the error message, the place in our code, the page and your browser version. It does not include your username or what you typed. Reports are kept in Supabase for about 90 days. If your browser sends a “do not track” or “global privacy control” signal, neither visits nor faults are sent.</p>
      <h2>Your choices</h2><p>You can use available account controls to sign out. To ask a question about your data or request account and data deletion, contact the developer using the GitHub link on the Support and feedback page. A deletion request may require enough information to identify your account.</p>
      <h2>Children and sensitive information</h2><p>Do not enter sensitive personal information into usernames or other app fields. If you are not legally able to agree to these terms in your location, use the app with a parent or guardian.</p>
      <h2>Changes</h2><p>This notice may be updated as the app changes. Continued use after an update means you have seen the revised notice.</p>
    </div>}
    {page === 'terms' && <div className="legal-copy">
      <p>By using TypingHorse, you agree to use it lawfully and respectfully.</p>
      <h2>Accounts</h2><p>Keep your sign-in details private and use accurate information requested by the app. You are responsible for activity performed through your account. Do not try to access another person’s account or disrupt the service.</p>
      <h2>Using the service</h2><p>TypingHorse is provided for typing practice, learning, and entertainment. Features may change, be unavailable, or contain errors. Do not rely on the app as a secure place to store important information.</p>
      <h2>Your content and data</h2><p>You retain rights to information you provide. You allow TypingHorse to process it as needed to operate the app, save progress, and display your activity to you.</p>
      <h2>Availability and liability</h2><p>The service is provided “as is” to the extent allowed by law. To the extent permitted by applicable law, the developer is not liable for indirect loss resulting from use or inability to use the service. Nothing here limits rights that cannot legally be limited.</p>
      <h2>Updates and contact</h2><p>These terms may be updated as the app develops. For questions, use the Support and feedback page.</p>
    </div>}
    {page === 'support' && <div className="legal-copy">
      <p>Found a bug, have an idea, or need help with your account? Reach the developer through GitHub.</p>
      <div className="support-actions"><a className="primary-button" href="https://github.com/sekhar-dev79/TypingHorse/issues" target="_blank" rel="noreferrer">Send feedback or report an issue <ExternalLink size={14}/></a><a className="secondary-button" href="https://github.com/sekhar-dev79" target="_blank" rel="noreferrer">Developer profile <ExternalLink size={14}/></a></div>
      <h2>For useful bug reports</h2><p>Include the page where it happened, what you expected, what happened instead, and your browser/device. Please do not include your password or other private information.</p>
      <h2>Account and privacy requests</h2><p>Use the GitHub profile link to contact the developer about account access or deletion of your stored activity. GitHub may require you to sign in to open an issue.</p>
    </div>}
  </article>;
}

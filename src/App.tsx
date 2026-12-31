import { FocusTrap } from './ui/useModal';
import { useEffect, useState } from 'react';
import { BrowserShell } from './shell/BrowserShell';
import { TabPermission } from './shell/TabPermission';
import { Home } from './home/Home';
import { ChatView } from './chat/ChatView';
import { Workspace } from './canvas/Workspace';
import { SharePanel } from './canvas/SharePanel';
import { WhatsApp } from './pages/WhatsApp';
import { MessagesCompose, MessagesHandoff } from './shell/MessagesHandoff';
import { FilePicker } from './picker/FilePicker';
import { Foldline } from './pages/Foldline';
import { Facebook } from './pages/Facebook';
import { Amazon } from './pages/Amazon';
import { WrenMail } from './pages/WrenMail';
import { Shop } from './pages/Shop';
import { Inspo } from './pages/Inspo';
import { Library, Scheduled } from './views/AceViews';
import { Button } from './ui/primitives';
import { resetFestive } from './home/festiveState';
import { useSession } from './state/session';
import { DemoController } from './demo/DemoController';
import { HostedNotice } from './shell/HostedNotice';
import './app.css';

export default function App() {
  const [s, dispatch] = useSession();
  const [toast, setToast] = useState<string | null>(null);
  const [homeKey, setHomeKey] = useState(0);
  const [about, setAbout] = useState(false);

  useEffect(() => {
    const onToast = (e: Event) => setToast((e as CustomEvent<string>).detail);
    // The guided demo resets between scenes without replaying the background.
    const onReset = (e: Event) => { if (!(e as CustomEvent<{ keepFestive?: boolean } | undefined>).detail?.keepFestive) resetFestive(); dispatch({ type: 'reset' }); setHomeKey((k) => k + 1); setToast(null); };
    const onReplay = () => setHomeKey((k) => k + 1);
    window.addEventListener('ace-toast', onToast);
    window.addEventListener('ace-reset', onReset);
    window.addEventListener('ace-replay', onReplay);
    return () => { window.removeEventListener('ace-toast', onToast); window.removeEventListener('ace-reset', onReset); window.removeEventListener('ace-replay', onReplay); };
  }, [dispatch]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 4000); return () => window.clearTimeout(t); }, [toast]);

  let page;
  if (s.tab === 'foldline') page = <Foldline />;
  else if (s.tab === 'mail') page = <WrenMail />;
  else if (s.tab === 'wa') page = <WhatsApp />;
  else if (s.tab === 'shop') page = <Shop />;
  else if (s.tab === 'inspo') page = <Inspo />;
  else if (s.tab === 'fb') page = <Facebook />;
  else if (s.tab === 'amazon') page = <Amazon />;
  else if (s.aceView === 'home') page = <Home key={homeKey} />;
  else if (s.aceView === 'library') page = <Library />;
  else if (s.aceView === 'scheduled') page = <Scheduled />;
  else {
    // The chat stays mounted when the canvas opens or closes (same place in the tree), so it keeps its scroll.
    const open = s.canvasOpen && !!(s.card || s.approved);
    page = (
      <div className={open ? 'ace-split' : 'ace-single'}>
        <div className="chat-pane"><ChatView /></div>
        {open && (s.workspace === 'plan' && s.approved ? <SharePanel /> : <Workspace />)}
      </div>
    );
  }

  return (
    <>
      {import.meta.env.VITE_HOSTED === '1' && <HostedNotice />}
      <BrowserShell about={() => setAbout(true)}>{page}</BrowserShell>
      {s.picker && <FilePicker />}
      {s.tabPermission && <TabPermission />}
      {s.im.stage === 'handoff' && <MessagesHandoff />}
      {s.im.stage === 'compose' && <MessagesCompose />}
      {about && <About close={() => setAbout(false)} />}
      <DemoController />
      <div className="toast-region" role="status" aria-live="polite">{toast && <p className="toast">{toast}</p>}</div>
    </>
  );
}

function About({ close }: { close: () => void }) {
  return (
    <div className="about-scrim" onMouseDown={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <FocusTrap><div className="about" role="dialog" aria-modal="true" aria-labelledby="about-h">
        <h2 id="about-h">About this prototype</h2>
        <p>A playable proposal for making holiday cards in Ace. Everything stays in this page: no real uploads, accounts, contacts or emails.</p>
        <h3>In Ace today (observed in screenshots)</h3>
        <ul><li>Chat with Chat, Search and Image modes</li><li>Image generation, with Edit and Animate on results</li><li>Attachments, Library, Scheduled and Ask Ace</li></ul>
        <h3>Proposed in this prototype</h3>
        <ul><li>Guided composer that notices missing photos</li><li>Three distinct recommendations (keep, reimagine, art), a style library, a guided style builder, inspiration and variations</li><li>Layered card canvas with undo, compare and revert to the original photo</li><li>Reading another tab with permission; a sharing plan in the chat; agent work in mail and WhatsApp; one request that rewrites every prepared message, with Undo</li><li>Follow-ups after sending: photo book, ornament, year-in-review video, gifts, dinner and a yearly reminder</li></ul>
        <h3>Simulated</h3>
        <ul>
          <li>File picker, Ace’s replies and understanding of requests (phrase matching), image generation and web inspiration</li>
          <li>The reimagined and painted photos, the photo book and the ornament are pre-generated images. Their likeness of the family is approximate.</li>
          <li>The printers, the ornament makers, the gift shops and the recipe sites are invented; gift prices are illustrative. Canva, Gmail, Facebook, Amazon, WhatsApp Web, Messages, Google Images and Pinterest are simplified, simulated pages, not connected: nothing is posted or bought, and the Amazon prices, ratings and dates are illustrative; the inspiration images are public domain or CC0 images from Wikimedia Commons, and a few layouts drawn for the prototype. Your photos never leave Ace. Contacts are fictional.</li>
          <li>Nothing is sent, ordered or scheduled outside this page. The card PNG and the videos really download.</li>
        </ul>
        <div className="about-foot"><Button variant="primary" autoFocus onClick={close}>Close</Button></div>
      </div></FocusTrap>
    </div>
  );
}

/*
  WhatsApp Web, simulated, close to its real layout: icon rail, chat list with
  search and filters, the chat with its composer, and the media preview where
  a photo gets a caption before it's sent.

  Ace drives it the way a person would (SIMULATED agent): search the name,
  open the chat, attach the card, type the caption. WhatsApp Web keeps only
  text drafts, not attachments, so Ace prepares one chat fully and pauses.
  Rachel confirms once in Ask Ace, then Ace repeats the same steps for each
  person and sends. Ace's own layer (the "working" bar and the highlight
  ring) is kept visibly separate from the website. Nothing leaves the prototype.
*/
import { Archive, CheckCheck, CircleDashed, Lock, MessageCircle, MessageSquarePlus, Mic, MoreVertical, Plus, Search, Send, Settings, Smile, Users, X, Camera } from 'lucide-react';
import { CardView } from '../card/CardView';
import { CONTACTS, contactById, initials, peopleIn } from '../data/contacts';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { Attached, fileName } from './ToField';
import { channelState, messageFor } from '../flow/messages';
import { useSession } from '../state/session';
import { useAce } from '../flow/ace';
import { AceMark } from '../ui/primitives';
import './pages.css';

/** Her existing WhatsApp chats: neutral last messages and times, nothing personal. */
const RECENT = ['Thanks!', 'See you soon', '👍', 'Photo', 'Sounds good', 'Ok!', 'Haha yes', 'Talk later'];
const TIMES = ['Yesterday', 'Friday', 'Thursday', 'Tuesday', '12/18', '12/15', '12/11', '12/09'];

export function WhatsApp() {
  const [s] = useSession();
  const ace = useAce();
  const cs = channelState(s, 'whatsapp');
  const onWa = CONTACTS.filter((c) => c.apps.includes('whatsapp'));
  const w = s.wa;
  const working = w.stage === 'preparing' || w.stage === 'sending';
  const open = w.open ?? null;
  const isSent = (id: string) => cs.done.includes(id);
  const q = w.query.toLowerCase();
  const list = onWa.filter((c) => !q || c.name.toLowerCase().includes(q))
    // Sent chats move to the top, as in WhatsApp.
    .sort((a, b) => Number(isSent(b.id)) - Number(isSent(a.id)));
  const card = s.approved ?? s.card;
  const acting = (step: string) => (w.current && w.step === step ? ' is-ace' : '');

  return (
    <div className="wa">
      {s.compose.ch === 'whatsapp' && <SendTo />}
      <nav className="wa-rail" aria-label="WhatsApp">
        <span className="is-on" title="Chats"><MessageCircle aria-hidden="true" /></span>
        <span title="Status"><CircleDashed aria-hidden="true" /></span>
        <span title="Communities"><Users aria-hidden="true" /></span>
        <span className="wa-rail-end" title="Settings"><Settings aria-hidden="true" /></span>
        <span className="wa-me" title="Profile">R</span>
      </nav>

      <aside className="wa-side">
        <header className="wa-side-head"><h1 className="wa-title">WhatsApp</h1><MessageSquarePlus aria-hidden="true" /><MoreVertical aria-hidden="true" /></header>
        <label className={`wa-search${acting('search')}`}><Search aria-hidden="true" /><input placeholder="Search or start a new chat" aria-label="Search chats" value={w.query} readOnly /></label>
        <div className="wa-filters" aria-hidden="true"><span className="is-on">All</span><span>Unread</span><span>Favorites</span><span>Groups</span></div>
        <p className="wa-archived" aria-hidden="true"><Archive /> Archived</p>
        <div className="wa-list" role="list">
          {list.map((c, i) => {
            const sent = isSent(c.id);
            const msg = messageFor(s, c.id);
            return (
              <div key={c.id} role="listitem" className={`wa-item${open === c.id ? ' is-open' : ''}${q && w.step === 'search' && i === 0 ? ' is-ace' : ''}`}>
                <span className="wa-av" aria-hidden="true">{initials(c)}</span>
                <span className="wa-item-main">
                  <span className="wa-item-top"><b>{c.name}</b><small>{sent ? 'now' : TIMES[i % TIMES.length]}</small></span>
                  <span className="wa-last">{sent ? <><CheckCheck className="wa-ticks" aria-label="Delivered" /><Camera className="wa-cam" aria-label="Photo" /> {msg ? msg.split('\n').filter(Boolean)[0] : 'Photo'}</> : RECENT[(c.id.charCodeAt(2) + i) % RECENT.length]}</span>
                </span>
              </div>
            );
          })}
        </div>
      </aside>

      <main className="wa-chat">
        {(working || w.stage === 'ready') && (
          <div className="ace-bar" role="status">
            <AceMark size={14} />
            <span>{w.stage === 'ready' ? 'Ace is waiting for you to confirm' : w.stage === 'sending' ? `Ace is sending in WhatsApp · ${w.sent} of ${cs.ids.length}` : 'Ace is preparing a message in WhatsApp'}</span>
            {working && <button type="button" className="link" onClick={ace.stopWhatsApp}>Stop</button>}
          </div>
        )}

        {open && card ? (() => {
          const c = contactById(open);
          const msg = messageFor(s, open);
          const v = s.plan.versions[open];
          const preview = !isSent(open) && (w.step === 'attach' || w.step === 'caption' || w.step === 'review' || w.step === 'send') && w.current === open;
          return preview ? (
            // WhatsApp's media preview: the image large, a caption field, and the green send button.
            <div className="wa-media">
              <header><X aria-hidden="true" /><span>{v ? 'Their own card' : 'holiday-card.png'}</span></header>
              <div className="wa-media-img"><CardView card={card} version={v} width={420} label={`Card for ${c.first}`} /></div>
              <div className={`wa-media-cap${acting('caption')}`}>
                <Smile aria-hidden="true" />
                {w.step === 'attach' || !msg ? <span className="muted">Add a caption</span> : <span>{msg}</span>}
              </div>
              <div className="wa-media-foot">
                <span className="wa-media-thumb"><CardView card={card} version={v} width={52} label="" /></span>
                <span className="wa-media-add"><Plus aria-hidden="true" /></span>
                <span className={`wa-send${w.step === 'send' || w.step === 'review' ? ' is-ace' : ''}`} aria-label="Send"><Send aria-hidden="true" /></span>
              </div>
            </div>
          ) : (
            <>
              <header className="wa-chat-head"><span className="wa-av" aria-hidden="true">{initials(c)}</span><div><b>{c.name}</b><small>click here for contact info</small></div><Search aria-hidden="true" /><MoreVertical aria-hidden="true" /></header>
              <div className="wa-thread">
                <p className="wa-day">Today</p>
                {isSent(open) && (
                  <div className="wa-bubble is-out">
                    <CardView card={card} version={v} width={260} label={`Card sent to ${c.first}`} />
                    {msg && <p>{msg}</p>}
                    <span className="wa-time">now <CheckCheck aria-label="Delivered" /></span>
                  </div>
                )}
                {s.compose.attach === 'video' && s.compose.videoSent && (
                  <div className="wa-bubble is-out">
                    <Attached width={260} video />
                    <p>{s.compose.message || 'our-year.webm'}</p>
                    <span className="wa-time">now <CheckCheck aria-label="Delivered" /></span>
                  </div>
                )}
              </div>
              <div className="wa-compose">
                <span className={`wa-ico${w.current === open && w.step === 'chat' ? ' is-ace' : ''}`}><Plus aria-hidden="true" /></span>
                <span className="wa-ico"><Smile aria-hidden="true" /></span>
                <span className="wa-input">Type a message</span>
                <span className="wa-ico"><Mic aria-hidden="true" /></span>
              </div>
            </>
          );
        })() : (
          <div className="wa-idle">
            <MessageCircle aria-hidden="true" />
            <h2>WhatsApp Web</h2>
            <p>Send and receive messages on your computer.</p>
            <p className="wa-e2e"><Lock aria-hidden="true" /> Your personal messages are end-to-end encrypted</p>
            
          </div>
        )}
      </main>
    </div>
  );
}

/** WhatsApp Web's "Send to" for a shared file: her chats, as WhatsApp lists them. She ticks who gets it and sends here. */
function SendTo() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const [q, setQ] = useState('');
  const picked = s.compose.picked;
  // Her selection lives in the session, so Ace's side panel can offer the personal touches for these people.
  const setPicked = (f: (p: string[]) => string[]) => dispatch({ type: 'patch', patch: { compose: { ...s.compose, picked: f(s.compose.picked) } } });
  const video = s.compose.attach === 'video';
  const all = peopleIn('whatsapp');
  const list = all.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const names = picked.map((id) => contactById(id).name);
  return (
    <div className="wa-scrim" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) ace.cancelCompose(); }}>
      <div className="wa-dlg" role="dialog" aria-modal="true" aria-labelledby="wa-st-h" onKeyDown={(e) => e.key === 'Escape' && ace.cancelCompose()}>
        <header className="wa-dlg-head"><button type="button" className="wa-dlg-x" aria-label="Close" onClick={ace.cancelCompose}><X /></button><h2 id="wa-st-h">Send to</h2></header>
        <div className="wa-dlg-file">
          <Attached width={64} video={video} />
          <span><b>{fileName(video)}</b><small>{s.compose.message || 'No caption'}</small></span>
        </div>
        <label className="wa-search"><Search aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or number" aria-label="Search name or number" /></label>
        <p className="wa-dlg-sec">Recent chats</p>
        <div className="wa-dlg-list" role="group" aria-label="Chats">
          {list.map((c) => { const on = picked.includes(c.id); return (
            <button key={c.id} type="button" className={`wa-dlg-row${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggle(c.id)}>
              <span className="wa-av" aria-hidden="true">{initials(c)}</span><span className="wa-dlg-name">{c.name}</span>
              <span className="wa-check" aria-hidden="true">{on && <Check />}</span>
            </button>
          ); })}
        </div>
        <footer className={`wa-dlg-foot${picked.length ? ' is-on' : ''}`}>
          <span>{names.length ? names.join(', ') : 'Choose chats'}</span>
          <button type="button" className="wa-dlg-send" disabled={!picked.length} aria-label={`Send to ${picked.length} ${picked.length === 1 ? 'chat' : 'chats'}`} onClick={() => ace.sentIn('whatsapp', picked)}><Send /></button>
        </footer>
      </div>
    </div>
  );
}

/*
  Gmail (Sherry, Dec 31: real name, simplified page, no Gmail logo), signed in
  as Rachel in a tab she brought over during onboarding. Rachel reviews and
  sends with Gmail's own Send. A prepared, simulated page: nothing is sent.
*/
import { FocusTrap } from '../ui/useModal';
import { useState } from 'react';
import { Attached, ToField, expand, fileName, type Token } from './ToField';
import { Archive, Inbox, Paperclip, PenSquare, Search, Send, Star, Tag, Trash2, X } from 'lucide-react';
import { CardView } from '../card/CardView';
import { CONTACTS, LABEL, USER, contactById } from '../data/contacts';
import { channelState, emailFor, messageFor } from '../flow/messages';
import { useSession } from '../state/session';
import { useAce } from '../flow/ace';
import { AceMark, Button } from '../ui/primitives';
import './pages.css';

const INBOX = [
  { id: 'i1', from: 'Maple Street Elementary', subject: 'Winter concert: seating and times', snippet: 'Doors open at 5:30. Please bring a canned good for the food drive…', time: '9:12 AM' },
  { id: 'i2', from: 'Daniel Adler', subject: 'Flights for the holidays', snippet: 'Landing Friday around noon. Can someone pick me up?', time: 'Yesterday' },
  { id: 'i3', from: 'Book club', subject: 'December pick', snippet: 'We voted! The December book is…', time: 'Mon' },
  { id: 'i4', from: 'Gmail', subject: 'Your storage is 40% full', snippet: 'Tips for keeping your inbox tidy…', time: 'Dec 20' },
];

export const SUBJECT = 'Happy holidays!';

export function WrenMail() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const confirm = s.mail.confirm;
  const setConfirm = (v: boolean) => dispatch({ type: 'mail', mail: { confirm: v } });
  const plan = s.plan;
  const cs = channelState(s, 'email');
  const sentIds = cs.done;
  const draftIds = cs.ready;
  const folder = s.mail.folder;
  const list = folder === 'drafts' ? draftIds : folder === 'sent' ? sentIds : [];
  const open = s.mail.open;
  const setFolder = (f: typeof folder) => dispatch({ type: 'mail', mail: { folder: f, open: null } });

  return (
    <div className="wm">
      <header className="wm-top">
        <h1 className="wm-logo">Gmail</h1>
        <label className="wm-search"><Search aria-hidden="true" /><input placeholder="Search mail" aria-label="Search mail" readOnly /></label>
        {s.mail.stage === 'sending' && <span className="wm-sending" role="status">Sending {s.mail.sent} of {s.mail.sent + draftIds.length}…</span>}
        <span className="wm-avatar" title={USER.email}>{USER.initial}</span>
      </header>
      <div className="wm-body">
        <nav className="wm-nav" aria-label="Folders">
          <button type="button" className="wm-compose"><PenSquare aria-hidden="true" /> Compose</button>
          <button type="button" className={folder === 'inbox' ? 'is-on' : ''} onClick={() => setFolder('inbox')}><Inbox aria-hidden="true" /> Inbox <span>{INBOX.length}</span></button>
          <button type="button"><Star aria-hidden="true" /> Starred</button>
          <button type="button" className={folder === 'drafts' ? 'is-on' : ''} onClick={() => setFolder('drafts')}><PenSquare aria-hidden="true" /> Drafts {draftIds.length > 0 && <span>{draftIds.length}</span>}</button>
          <button type="button" className={folder === 'sent' ? 'is-on' : ''} onClick={() => setFolder('sent')}><Send aria-hidden="true" /> Sent {sentIds.length > 0 && <span>{sentIds.length}</span>}</button>
          <button type="button"><Archive aria-hidden="true" /> Archive</button>
          <button type="button"><Trash2 aria-hidden="true" /> Trash</button>
          <p className="wm-labels">Labels</p>
          <button type="button" title={`${CONTACTS.length} contacts`}><Tag aria-hidden="true" /> {LABEL} <span>{CONTACTS.length}</span></button>
        </nav>

        <section className="wm-list" aria-label={folder}>
          <div className="wm-list-head">
            <b>{folder === 'inbox' ? 'Inbox' : folder === 'drafts' ? 'Drafts' : 'Sent'}</b>
            {folder === 'drafts' && draftIds.length > 0 && s.mail.stage === 'ready' && <Button size="sm" variant="primary" icon={<Send />} onClick={() => setConfirm(true)}>Send all {draftIds.length}</Button>}
          </div>
          {folder === 'inbox' && INBOX.map((m) => (
            <div key={m.id} className="wm-item"><b>{m.from}</b><span className="wm-subj">{m.subject} <em>– {m.snippet}</em></span><span className="wm-time">{m.time}</span></div>
          ))}
          {folder !== 'inbox' && !list.length && <p className="wm-empty">{folder === 'drafts' ? (s.mail.stage === 'sent' ? 'No drafts. Everything was sent.' : 'No drafts') : 'Nothing sent yet'}</p>}
          {folder === 'sent' && sentIds.length > 0 && (
            <div className="wm-item is-sent-batch">
              <b>To: {sentIds.slice(0, 3).map((id) => contactById(id).first).join(', ')}{sentIds.length > 3 ? ` +${sentIds.length - 3}` : ''}</b>
              <span className="wm-subj">{s.compose.subject || SUBJECT} <em>– {plan.message || 'Card attached'}</em></span>
              <span className="wm-badges">{sentIds.some((id) => plan.versions[id]) && <span className="wm-badge">Personal cards</span>}{sentIds.some((id) => plan.msg[id] === 'personal') && <span className="wm-badge">Personal notes</span>}<Paperclip aria-label="Has attachment" /> now</span>
            </div>
          )}
          {folder !== 'sent' && list.map((id) => {
            const c = contactById(id);
            const v = plan.versions[id];
            const msg = messageFor(s, id);
            return (
              <button key={id} type="button" className={`wm-item is-draft${open === id ? ' is-open' : ''}${s.ask.flash.includes(id) ? ' is-updated' : ''}`} onClick={() => dispatch({ type: 'mail', mail: { open: id } })}>
                <b>{folder === 'drafts' ? <span className="wm-draft-tag">Draft</span> : null}{c.name}</b>
                <span className="wm-subj">{SUBJECT} <em>– {msg ? (msg.split('\n').filter(Boolean).find((l) => !/^(dear|dearest|hi|hello)\b/i.test(l)) ?? msg) : 'Card attached'}</em></span>
                <span className="wm-badges">
                  {v && <span className="wm-badge">Personal card</span>}
                  {plan.msg[id] === 'personal' && <span className="wm-badge">Personal message</span>}
                  <Paperclip aria-label="Has attachment" />
                </span>
              </button>
            );
          })}
        </section>

        {open && (
          <article className="wm-read" aria-label="Email">
            <div className="wm-read-head">
              <b>{SUBJECT}</b>
              <button type="button" className="icon-btn" aria-label="Close email" onClick={() => dispatch({ type: 'mail', mail: { open: null } })}><X /></button>
            </div>
            <p className="wm-meta"><span>From</span> {USER.full} &lt;{USER.email}&gt;</p>
            <p className="wm-meta"><span>To</span> {contactById(open).name} &lt;{emailFor(plan, contactById(open))}&gt;</p>
            {folder === 'drafts' && <p className="wm-prepared"><AceMark size={14} /> Prepared by Ace. Review before sending.</p>}
            <div className="wm-text">{messageFor(s, open) ?? <em className="wm-none">No message. Just the card.</em>}</div>
            <div className="wm-attach">
              <CardView card={s.approved!} version={plan.versions[open]} width={300} label="Attached holiday card" />
              <span><Paperclip aria-hidden="true" /> {(plan.versions[open] ? `holiday-card-${contactById(open).first.toLowerCase().replace(/[^a-z]+/g, '-')}` : 'holiday-card') + (s.share.format === 'video' ? '.webm' : '.png')}</span>
            </div>
          </article>
        )}
      </div>

      {s.compose.ch === 'email' && <Compose />}
      {confirm && (
        <div className="wm-scrim" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirm(false); }}>
          <FocusTrap><div className="wm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="wm-c-h" aria-describedby="wm-c-d" onKeyDown={(e) => e.key === 'Escape' && setConfirm(false)}>
            <h2 id="wm-c-h">Send {draftIds.length} {draftIds.length === 1 ? 'email' : 'emails'}?</h2>
            <p id="wm-c-d">Each person gets their own email from {USER.email}. Once they’re sent, you can’t take them back.</p>
            <div className="wm-dialog-actions">
              <Button onClick={() => setConfirm(false)} autoFocus>Cancel</Button>
              <Button variant="primary" icon={<Send />} onClick={() => { setConfirm(false); ace.sendChannel('email'); }}>Send {draftIds.length} {draftIds.length === 1 ? 'email' : 'emails'}</Button>
            </div>
          </div></FocusTrap>
        </div>
      )}
    </div>
  );
}


/** Gmail's own compose window, filled with what she wrote in Ace. She adds who it goes to and sends it here. */
function Compose() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const c = s.compose;
  // Kept in the session, so Ask Ace's panel can add a group she already has here.
  const to: Token[] = c.to ?? [];
  const setTo = (v: Token[]) => dispatch({ type: 'patch', patch: { compose: { ...s.compose, to: v, picked: expand('email', v) } } });
  const [subject, setSubject] = useState(c.subject || SUBJECT);
  // One message: the same text in the email and in Ask Ace's panel.
  const body = c.message;
  const setBody = (v: string) => dispatch({ type: 'patch', patch: { compose: { ...c, message: v } } });
  const video = c.attach === 'video';
  const n = expand('email', to).length;
  const send = () => {
    dispatch({ type: 'patch', patch: { compose: { ...c, subject, message: body } } });
    if (!video) dispatch({ type: 'plan', plan: { message: body } });
    window.setTimeout(() => ace.sentIn('email', expand('email', to)), 0);
  };
  return (
    <div className="wm-composer" role="dialog" aria-label="New message">
      <header className="wm-composer-head"><b>New message</b><button type="button" className="icon-btn" aria-label="Discard draft" onClick={ace.cancelCompose}><X /></button></header>
      <ToField ch="email" value={to} onChange={setTo} />
      <label className="wm-composer-row"><span>Subject</span><input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject" /></label>
      <textarea className="wm-composer-body" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" rows={4} />
      <div className="wm-composer-att"><Attached width={120} video={video} /><span><Paperclip aria-hidden="true" /> {fileName(video, c.attach === 'animated')}</span></div>
      <footer className="wm-composer-foot">
        <Button variant="primary" icon={<Send />} disabled={!n} onClick={send}>Send</Button>
        <span className="muted">{n ? `${n} ${n === 1 ? 'recipient' : 'recipients'}${c.personal || c.names ? ', each their own email' : ''}` : 'Add who it goes to'}</span>
      </footer>
    </div>
  );
}

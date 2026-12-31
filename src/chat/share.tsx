/*
  Sharing, in the conversation (proposed). Personal, not a campaign:
  1. Approved: share, download, or (quietly) bring it to life.
  2. A personal touch? Just the card, a message, or personal card versions.
     Nothing is drafted before she says what she wants.
  3. Contacts, with permission. 4. Channels she uses, in her order.
  5. The plan opens beside the chat. 6. Ace prepares in each tab.
  7. A live status card, then a summary of where all 30 people stand.
*/
import { useState } from 'react';
import { Check, Clock, Contact as ContactIcon, Download, Images, Mail, MessageCircle, Smartphone, Send } from 'lucide-react';
import { Button } from '../ui/primitives';
import { downloadCard } from '../card/exportPng';
import { CHANNEL_NAME, CONTACTS, channelsOf, contactById, type Channel } from '../data/contacts';
import { useSession, type Session, type Touch } from '../state/session';
import { useAce } from '../flow/ace';
import { channelState, coverage, messageFor, summary } from '../flow/messages';
import { CardView } from '../card/CardView';
import { AnimateOffer } from './discovery';
import { Recap, useToast } from './blocks';

export const CHANNEL_ICON: Record<Channel, typeof Mail> = { email: Mail, whatsapp: MessageCircle, imessage: Smartphone };

export function Approved() {
  const [s] = useSession();
  const ace = useAce();
  const toast = useToast();
  if (!s.approved) return null;
  return (
    <div className="msg-ace">
      <p>Your card is ready, and it’s saved in your Library.</p>
      <div className="share-row">
        <Button variant={s.canvasOpen || s.messages.some((m) => m.kind === 'touch') ? 'secondary' : 'primary'} icon={<Send />} onClick={() => ace.share()}>Share it</Button>
        <Button icon={<Download />} onClick={() => { downloadCard(s.approved!); toast('Saved holiday-card.png to Downloads'); }}>Download</Button>
      </div>
      <AnimateOffer onAnimate={ace.animate} />
    </div>
  );
}

const TOUCH_LABEL = (t: Touch) => [
  t.message === 'none' && !t.cards ? 'Just the card' : null,
  t.message === 'shared' ? 'One message for everyone' : t.message === 'personal' ? 'A personal message for each person' : null,
  t.cards ? 'Personal cards for a few people' : null,
].filter(Boolean).join(' · ');

export function TouchQuestion({ latest }: { latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const q = 'How personal should it be?';
  if (s.share.touch || !latest) {
    return s.share.touch ? <Recap rows={[[q, TOUCH_LABEL(s.share.touch)]]} /> : null;
  }
  // She already asked for personalized cards: only the message is left to decide.
  const cardsKnown = !!s.share.intent?.cards;
  const opts: [string, Touch][] = cardsKnown
    ? [['Their own card, no message', { message: 'none', cards: true }], ['Their own card and one message for everyone', { message: 'shared', cards: true }], ['Their own card and a personal message for each person', { message: 'personal', cards: true }]]
    : [['Just the card', { message: 'none', cards: false }], ['The card with one message for everyone', { message: 'shared', cards: false }], ['A personal message for each person', { message: 'personal', cards: false }], ['A personal message and their own card, with their name', { message: 'personal', cards: true }]];
  return (
    <div className="msg-ace">
      <div className="question" role="group" aria-labelledby="q-touch">
        <div className="question-head"><h3 id="q-touch">{q}</h3></div>
        <div className="q-opts">{opts.map(([label, t]) => <button key={label} type="button" className="q-opt" onClick={() => ace.setTouch(t)}>{label}</button>)}</div>
        <p className="fine">You can still change it for anyone later.</p>
      </div>
    </div>
  );
}

export function ContactsAccess({ lead, latest }: { lead?: string; latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const [no, setNo] = useState(false);
  const q = 'Can I use your contacts for this card?';
  if (s.contactsAccess) return <Recap intro={lead} rows={[[q, 'Yes, for this card']]} />;
  if (no || !latest) return no ? <div className="msg-ace"><Recap rows={[[q, 'Not now']]} /><p>No problem. Your card is in your Library, ready to download or share yourself.</p></div> : null;
  return (
    <div className="msg-ace">
      <p>{lead ? `${lead} ` : ''}To find the right people, I’d look at the “Holiday cards” label in Gmail and the phone numbers synced from your phone.</p>
      <div className="question" role="group" aria-labelledby="perm-h">
        <div className="question-head"><h3 id="perm-h">{q}</h3></div>
        <div className="q-opts">
          <button type="button" className="q-opt" onClick={ace.allowContacts}><ContactIcon aria-hidden="true" />Allow for this card</button>
          <button type="button" className="q-opt" onClick={() => setNo(true)}>Not now</button>
        </div>
        <p className="fine">Names, email addresses, phone numbers, labels and your notes. Nothing is sent without your approval.</p>
      </div>
    </div>
  );
}

export function ChannelsQuestion({ latest }: { latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const [order, setOrder] = useState<Channel[]>([]);
  const counts = (ch: Channel) => CONTACTS.filter((c) => channelsOf(c).includes(ch)).length;
  if (s.share.channels.length || !latest) {
    return s.share.channels.length ? <Recap rows={[['How do you usually reach people?', s.share.channels.map((c) => CHANNEL_NAME[c]).join(', then ')]]} /> : null;
  }
  const toggle = (ch: Channel) => setOrder((o) => (o.includes(ch) ? o.filter((x) => x !== ch) : [...o, ch]));
  const info: Record<Channel, string> = {
    email: `${counts('email')} of your ${CONTACTS.length} people have an email address`,
    whatsapp: `${counts('whatsapp')} have WhatsApp on their number`,
    imessage: `${counts('imessage')} use iMessage. I’ll hand these to Messages on your Mac`,
  };
  return (
    <div className="msg-ace">
      <div className="question" role="group" aria-labelledby="q-ch">
      <div className="question-head"><h3 id="q-ch">How do you usually reach people?</h3><span>Choose one or more, in order</span></div>
      <div className="q-opts" role="group" aria-label="Channels">
        {(['email', 'whatsapp', 'imessage'] as Channel[]).map((ch) => {
          const Icon = CHANNEL_ICON[ch];
          const n = order.indexOf(ch);
          return (
            <button key={ch} type="button" className={`q-opt channel-row${n >= 0 ? ' is-on' : ''}`} aria-pressed={n >= 0} onClick={() => toggle(ch)}>
              <Icon aria-hidden="true" />
              <span className="channel-text"><b>{CHANNEL_NAME[ch]}</b><small>{info[ch]}</small></span>
              <span className="channel-n" aria-label={n >= 0 ? `Choice ${n + 1}` : 'Not chosen'}>{n >= 0 ? n + 1 : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="question-foot"><Button variant="primary" disabled={!order.length} onClick={() => ace.chooseChannels(order)}>Continue</Button></div>
      </div>
    </div>
  );
}

/** One summary and one decision when her channel doesn't reach everyone. Her preference is never overridden silently. */
export function Coverage({ latest }: { latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const order = s.share.pending.length ? s.share.pending : s.share.intent?.channel ? [s.share.intent.channel] : s.share.channels.slice(0, 1);
  const ids = s.share.intent?.group ? CONTACTS.filter((c) => c.group === s.share.intent!.group).map((c) => c.id) : CONTACTS.map((c) => c.id);
  const cv = coverage(order, ids);
  const names = order.map((c) => CHANNEL_NAME[c]).join(' or ');
  const others = [...new Set(cv.elsewhere.flatMap((c) => channelsOf(c)).filter((c) => !order.includes(c)))].map((c) => c === 'email' ? 'email' : CHANNEL_NAME[c]);
  if (!latest || s.share.reach) {
    const r = s.share.reach;
    return <Recap rows={[[`What about people who aren’t on ${names}?`, r === 'available' ? 'Use another channel they have' : r === 'only' ? `${names} only` : 'I’ll choose, person by person']]} />;
  }
  return (
    <div className="msg-ace">
      <p>
        {cv.on.length} of your {cv.total} people are on {names}.
        {cv.none.length ? ` ${cv.none.map((c) => c.first).join(', ')} ${cv.none.length === 1 ? 'has' : 'have'} no contact details yet, so I’ll keep ${cv.none.length === 1 ? 'that one' : 'those'} aside for you.` : ''}
      </p>
      <div className="question" role="group" aria-labelledby="q-reach">
        <div className="question-head"><h3 id="q-reach">{`What about the other ${cv.elsewhere.length}?`}</h3></div>
        <div className="q-opts">
          <button type="button" className="q-opt" onClick={() => ace.chooseReach('available')}>Reach them by {others.join(' or ')}, whichever they have</button>
          <button type="button" className="q-opt" onClick={() => ace.chooseReach('only')}>Only people on {names}</button>
          <button type="button" className="q-opt" onClick={() => ace.chooseReach('manual')}>I’ll choose the apps</button>
        </div>
      </div>
    </div>
  );
}

/** The plan, summarized in the conversation. The detailed review is optional. */
export function PlanReady() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const sm = summary(s);
  const started = s.mail.stage !== 'idle' || s.wa.stage !== 'idle' || s.im.stage !== 'idle';
  const count = (ch: Channel) => sm[ch].length;
  // A representative example: someone with a personal message (and their own card, if any).
  const ready = [...sm.whatsapp, ...sm.email, ...sm.imessage];
  const ex = ready.find((id) => s.plan.versions[id] && s.plan.msg[id] === 'personal') ?? ready.find((id) => s.plan.msg[id] === 'personal') ?? ready[0];
  const exCh = ex ? s.plan.channel[ex] : null;
  const msg = ex ? messageFor(s, ex) : null;
  const review = () => dispatch({ type: 'patch', patch: { canvasOpen: true, workspace: 'plan', tab: 'ace', aceView: 'chat' } });
  const lines: [Channel, string][] = [
    ['whatsapp', 'I’ll open each chat, attach their card and add their message. You confirm before anything sends.'],
    ['email', 'Drafts in your email, ready for you to send.'],
    ['imessage', 'I’ll hand these to Messages on your Mac.'],
  ];
  return (
    <div className="msg-ace">
      <p>Here’s the plan for {sm.included + sm.attention.length === CONTACTS.length ? `all ${CONTACTS.length} people` : `${sm.included + sm.attention.length} people`}:</p>
      <ul className="plan-lines">
        {lines.filter(([ch]) => count(ch)).map(([ch, how]) => {
          const Icon = CHANNEL_ICON[ch];
          return <li key={ch}><Icon aria-hidden="true" /><span><b>{CHANNEL_NAME[ch]} · {count(ch)}</b> {how}</span></li>;
        })}
        {sm.attention.length > 0 && <li><Clock aria-hidden="true" /><span><b>{sm.attention.map((a) => a.contact.first).join(', ')}</b> {sm.attention.length === 1 ? 'has' : 'have'} no contact details yet. You can add them in the review.</span></li>}
        {sm.excluded.length > 0 && <li><Clock aria-hidden="true" /><span><b>{sm.excluded.length} not included</b></span></li>}
      </ul>
      {ex && s.approved && (
        <figure className="plan-example">
          <CardView card={s.approved} version={s.plan.versions[ex]} width={180} label={`Example card for ${contactById(ex).first}`} />
          <figcaption>
            <small>Example: {contactById(ex).name}{exCh ? `, on ${CHANNEL_NAME[exCh]}` : ''}{s.plan.versions[ex] ? ', with their own card' : ''}</small>
            {msg ? <p>{msg}</p> : <p className="muted">Just the card, no message.</p>}
          </figcaption>
        </figure>
      )}
      {!started && (
        <div className="row-actions">
          <Button variant="primary" icon={<Send />} disabled={!ready.length} onClick={ace.prepareAll}>Prepare messages</Button>
          <Button variant="ghost" icon={<Images />} onClick={review}>Review recipients and messages</Button>
        </div>
      )}
    </div>
  );
}

/** Live status across channels, while she reviews and sends. Prepared is never shown as sent. */
export function ShareStatus() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const sm = summary(s);
  const openPlan = () => dispatch({ type: 'patch', patch: { canvasOpen: true, workspace: 'plan', tab: 'ace', aceView: 'chat' } });
  // The outcome replaces the live status, so the thread reads in order.
  if (s.messages.some((m) => m.kind === 'done')) return null;
  const rows = (['email', 'whatsapp', 'imessage'] as Channel[]).map((ch) => ({ ch, ...channelState(s, ch) })).filter((r) => r.ids.length);
  const anySent = Object.values(s.share.out).some((d) => d.st !== 'ready');
  const todo = rows.some((r) => r.todo.length);
  const label = (r: (typeof rows)[number]) => {
    const parts: string[] = [];
    if (r.ch === 'imessage') {
      if (r.done.length) parts.push(`${r.done.length} opened in Messages, for you to send there`);
      if (r.ready.length) parts.push(`${r.ready.length} to open in Messages`);
    } else {
      const st = r.ch === 'email' ? s.mail : s.wa;
      if (st.stage === 'sending') parts.push(`Sending ${st.sent} of ${st.sent + r.ready.length}`);
      else {
        if (r.done.length) parts.push(`Sent ${r.done.length}`);
        if (r.ready.length) parts.push(`${r.ready.length} ready in ${r.ch === 'email' ? 'your email' : 'WhatsApp'}, not sent`);
      }
    }
    if (r.todo.length) parts.push(`${r.todo.length} not prepared yet`);
    return parts.join(' · ');
  };
  return (
    <div className="msg-ace">
      <p>{anySent ? 'Here’s where things stand.' : 'Everything’s prepared, each with the right card. Nothing has been sent yet.'}</p>
      <ul className="status-list">
        {rows.map((r) => {
          const Icon = CHANNEL_ICON[r.ch];
          const allDone = !r.ready.length && !r.todo.length;
          return (
            <li key={r.ch} className={allDone ? 'is-done' : ''}>
              <Icon aria-hidden="true" /><b>{CHANNEL_NAME[r.ch]}</b><span>{label(r)}</span>
              {r.ready.length > 0 && r.ch !== 'imessage' && <Button size="sm" onClick={() => dispatch({ type: 'patch', patch: r.ch === 'email' ? { tab: 'mail', askAce: 'mail' } : { tab: 'wa', askAce: 'wa' } })}>Review and send</Button>}
              {r.ready.length > 0 && r.ch === 'imessage' && <Button size="sm" onClick={ace.handoff}>Open in Messages</Button>}
              {allDone && r.ch !== 'imessage' && <Check className="status-ok" aria-label="Sent" />}
              {allDone && r.ch === 'imessage' && <span className="status-tag">In Messages</span>}
            </li>
          );
        })}
        {sm.pending.length > 0 && <li className="is-pending"><Clock aria-hidden="true" /><b>Later</b><span>{sm.pending.map((id) => contactById(id).first).join(', ')}, still to sort out</span><Button size="sm" variant="ghost" onClick={openPlan}>Open plan</Button></li>}
      </ul>
      {todo && <div className="row-actions"><Button variant="primary" onClick={ace.prepareAll}>Prepare the rest</Button></div>}
    </div>
  );
}

/** The ending: what was sent, app by app. Only people she picked. */
export function ShareSummary({ s }: { s: Session }) {
  const sm = summary(s);
  const names = (ids: string[]) => { const n = ids.map((id) => contactById(id).first); return n.length > 5 ? `${n.slice(0, 5).join(', ')} and ${n.length - 5} more` : n.join(', '); };
  const by = (ch: Channel, ids: string[]) => ids.filter((id) => s.plan.channel[id] === ch || s.share.out[id]?.ch === ch);
  const reached = sm.sent.length + sm.handoff.length;
  return (
    <div className="summary">
      <p className="summary-h"><Check aria-hidden="true" /> {reached ? `Your card is on its way to ${reached} ${reached === 1 ? 'person' : 'people'}` : 'Your card is ready to go'}</p>
      <ul>
        {by('whatsapp', sm.sent).length > 0 && <li><b>WhatsApp · {by('whatsapp', sm.sent).length} sent</b> ({names(by('whatsapp', sm.sent))})</li>}
        {by('email', sm.sent).length > 0 && <li><b>Email · {by('email', sm.sent).length} sent</b> ({names(by('email', sm.sent))})</li>}
        {sm.handoff.length > 0 && <li><b>Messages · {sm.handoff.length} opened</b>, for you to send there ({names(sm.handoff)})</li>}
        {s.share.opened?.includes('imessage') && <li><b>Messages</b> · opened with your card and message, for you to send there</li>}
        {sm.ready.length > 0 && <li><b>{sm.ready.length} prepared</b>, not sent yet ({names(sm.ready)})</li>}
        {sm.planned.length > 0 && <li><b>{sm.planned.length} not prepared yet</b> ({names(sm.planned)})</li>}
      </ul>

    </div>
  );
}

export function Done() {
  const [s, dispatch] = useSession();
  return (
    <div className="msg-ace">
      {(s.approved ?? s.card) && summary(s).sent.length > 0 && (
        <div className="done-hero" aria-hidden="true">
          <span className="done-card"><CardView card={(s.approved ?? s.card)!} width={150} /></span>
          <span className="done-stamp"><Check /> Sent</span>
        </div>
      )}
      <ShareSummary s={s} />
      <div className="row-actions">
        <Button onClick={() => dispatch({ type: 'patch', patch: { aceView: 'library', tab: 'ace', canvasOpen: false } })}>Open Library</Button>
      </div>
    </div>
  );
}

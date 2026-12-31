/*
  Ask Ace: the observed "Ask Ace" button opens a side panel about the current
  page. Proposed here: it understands the Canva page, and it shows the agent
  work in Gmail and WhatsApp. What Ace did, what's ready and what needs
  Rachel are always spelled out. Sending always waits for her.
*/
import { useState } from 'react';
import { ArrowUp, Check, Circle, Loader2, MessageCircle, Play, Send, Undo2, X } from 'lucide-react';
import { CardView } from '../card/CardView';
import { editableIds } from '../flow/rewrite';
import { AceMark, Button, IconButton } from '../ui/primitives';
import { useSession } from '../state/session';
import { channelState, messageFor } from '../flow/messages';
import { LABEL, contactById, peopleIn } from '../data/contacts';
import { useAce } from '../flow/ace';
import { PLATFORM_NAME, refById } from '../data/inspiration';
import { RefArt } from '../pages/Inspo';
import { photoById } from '../data/photos';
import { presentById } from '../data/presents';
import { GiftArt } from '../pages/GiftArt';
import { forWhom } from '../chat/presents';

export function AskAcePanel() {
  const [s, dispatch] = useSession();
  const close = () => dispatch({ type: 'patch', patch: { askAce: null } });
  const tabCh = s.tab === 'wa' ? 'whatsapp' : s.tab === 'mail' ? 'email' : null;
  const sharing = !!tabCh && (s.compose.ch === tabCh || s.compose.done?.ch === tabCh);
  return (
    <aside className="askace" aria-label="Ask Ace">
      <header className="askace-head"><AceMark size={16} /> <b>Ask Ace</b>{(s.card || s.messages.length > 0) && <button type="button" className="askace-back" onClick={() => dispatch({ type: 'patch', patch: { tab: 'ace', aceView: 'chat', askAce: null } })}><MessageCircle aria-hidden="true" />Back to chat</button>}<IconButton label="Close Ask Ace" onClick={close}><X /></IconButton></header>
      <ThreadHead />
      <div className="askace-body">
        {s.tab === 'foldline' && <FoldlineHelp />}
        {sharing && <ShareHelp />}
        {!sharing && s.tab === 'mail' && <AgentHelp ch="email" />}
        {!sharing && s.tab === 'wa' && <WhatsAppHelp />}
        {!sharing && (s.tab === 'mail' || s.tab === 'wa') && <Conversation />}
        {s.tab === 'inspo' && <InspoHelp />}
        {s.tab === 'fb' && <FacebookHelp />}
        {s.tab === 'amazon' && <AmazonHelp />}
      </div>
      {(s.tab === 'mail' || s.tab === 'wa') && <PageComposer />}
      {s.tab === 'inspo' && <PageComposer inspo />}
    </aside>
  );
}

function FoldlineHelp() {
  const [s, dispatch] = useSession();
  const brought = s.source === 'draft';
  return (
    <>
      <p className="askace-ctx">On this page: <b>My holiday card</b> in Canva</p>
      <p>You started a card here. I can build on what you already have, like your photo and your words, and try a few fresh directions with you in Ace. This card stays exactly as it is.</p>
      {brought ? (
        <Button onClick={() => dispatch({ type: 'patch', patch: { tab: 'ace', aceView: 'chat', askAce: null } })}>Go to your card in Ace</Button>
      ) : (
        <Button variant="primary" onClick={() => dispatch({ type: 'patch', patch: { tabPermission: 'askAce' } })}>Build on this card in Ace</Button>
      )}
      <p className="askace-note">On any page, I can also summarize it, compare tabs or answer questions about what you’re reading.</p>
    </>
  );
}

const APP = { email: 'Gmail', whatsapp: 'WhatsApp' } as const;

const WA_STEPS: [string, (n: string) => string][] = [
  ['search', (n) => `Searched for ${n}`],
  ['chat', () => 'Opened the chat'],
  ['attach', () => 'Attached their card'],
  ['caption', () => 'Added their message'],
];

/** WhatsApp: one chat fully prepared, one confirmation, then the same steps for everyone. */
function WhatsAppHelp() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const w = s.wa;
  const cs = channelState(s, 'whatsapp');
  const total = cs.ids.length;
  const cur = w.current ? contactById(w.current) : null;
  const reached = WA_STEPS.findIndex(([k]) => k === w.step);
  const stepDone = (i: number) => w.step === 'review' || w.step === 'send' || (reached >= 0 && i < reached);
  const next = channelState(s, 'email').ready.length ? 'mail' : null;

  if (w.stage === 'idle') return <p>I can help here: find a chat, draft a reply, or send your holiday card to the people you choose. Share your card in Ace and pick WhatsApp to start.</p>;
  return (
    <>
      {w.stage === 'preparing' && cur && (
        <>
          <p className="askace-h">Preparing {cur.first}’s message</p>
          <ul className="askace-steps">
            {WA_STEPS.map(([k, label], i) => <li key={k} className={stepDone(i) ? 'is-done' : i === reached ? '' : 'is-todo'}>{stepDone(i) ? <Check aria-hidden="true" /> : i === reached ? <Loader2 className="spin" aria-hidden="true" /> : <span className="step-dot" aria-hidden="true" />}{label(cur.name)}</li>)}
          </ul>
        </>
      )}
      {w.stage === 'ready' && cur && (
        <>
          <p className="askace-h">{cur.first}’s message is ready</p>
          <p>Nothing is sent yet.{total > 1 ? ` Send all ${total} when it looks right.` : ''}</p>
          <div className="row-actions">
            <Button variant="primary" icon={<Send />} onClick={() => ace.sendChannel('whatsapp')}>{total > 1 ? `Send all ${total}` : 'Send'}</Button>
            <Button variant="ghost" onClick={ace.stopWhatsApp}>Not now</Button>
          </div>
        </>
      )}
      {w.stage === 'sending' && (
        <>
          <p className="askace-h">Sending {w.sent} of {total}{cur ? ` · ${cur.first}` : ''}</p>
          <div className="askace-progress" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={w.sent}><span style={{ width: `${(w.sent / Math.max(total, 1)) * 100}%` }} /></div>
          <p className="askace-note">For each person: open the chat, attach their card, add their message, send.</p>
        </>
      )}
      {w.stage === 'sent' && (
        <>
          <p className="ok"><Check aria-hidden="true" /> Sent {w.sent} {w.sent === 1 ? 'message' : 'messages'} on WhatsApp.</p>
          <div className="row-actions">
            {next && <Button variant="primary" onClick={() => dispatch({ type: 'patch', patch: { tab: 'mail', askAce: 'mail' } })}>Next: email drafts</Button>}
            <Button icon={<MessageCircle />} onClick={ace.backToChat}>Back to Ace</Button>
          </div>
        </>
      )}
    </>
  );
}

function AgentHelp({ ch }: { ch: 'email' | 'whatsapp' }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const st = ch === 'email' ? s.mail : s.wa;
  const cs = channelState(s, ch);
  // This batch: what Ace is preparing, what's ready, or what she just sent.
  const ids = st.stage === 'preparing' || st.stage === 'ready' ? [...cs.ready.filter((id) => !cs.done.includes(id)), ...cs.todo] : cs.ids.filter((id) => !cs.todo.includes(id));
  const total = st.stage === 'preparing' ? st.prepared + cs.todo.length : st.stage === 'ready' ? cs.ready.length : st.stage === 'sending' ? st.sent + cs.ready.length : st.sent;
  const unit = ch === 'email' ? (total === 1 ? 'email' : 'emails') : (total === 1 ? 'message' : 'messages');
  const versions = ids.filter((id) => s.plan.versions[id]);
  const personal = ids.filter((id) => s.plan.msg[id] === 'personal');
  const shared = ids.filter((id) => s.plan.msg[id] === 'shared');
  const noMsg = ids.filter((id) => (s.plan.msg[id] ?? 'none') === 'none');
  const allPersonal = personal.length === ids.length && ids.length > 1;
  const differ = allPersonal ? versions : [...new Set([...versions, ...personal])];
  const open = (id: string) => ch === 'email' ? dispatch({ type: 'mail', mail: { folder: 'drafts', open: id } }) : dispatch({ type: 'wa', wa: { open: id } });
  const confirm = () => ch === 'email' ? dispatch({ type: 'mail', mail: { confirm: true } }) : dispatch({ type: 'wa', wa: { confirm: true } });

  if (st.stage === 'idle') return <p>I can help here: draft replies, find a message, or send your holiday card to the people you choose. Share your card in Ace and pick {APP[ch]} as a channel to start.</p>;

  const prepDone = st.stage !== 'preparing';
  const steps = [
    { label: `Created ${Math.min(st.prepared, total)} of ${total} ${ch === 'email' ? 'drafts' : 'chat drafts'}`, done: prepDone },
    { label: ch === 'email' ? 'Used the email addresses you confirmed' : 'Matched each person to their phone number', done: st.prepared > 0 },
    { label: `Attached your card${versions.length ? ` and ${versions.length} personal version${versions.length > 1 ? 's' : ''}` : ''}${s.share.format === 'video' ? ' (animated)' : ''}`, done: prepDone },
    { label: [personal.length && `${personal.length} personal message${personal.length > 1 ? 's' : ''}`, shared.length && `your shared message for ${shared.length}`, noMsg.length && `${noMsg.length} with just the card`].filter(Boolean).join(', ').replace(/^./, (ch) => ch.toUpperCase()), done: prepDone },
  ];
  const next = ch === 'email' && channelState(s, 'whatsapp').ready.length ? 'wa' : ch === 'whatsapp' && channelState(s, 'email').ready.length ? 'mail' : null;

  return (
    <>
      {st.stage === 'sent' ? (
        <>
          <p className="ok"><Check aria-hidden="true" /> You sent {total} {unit} from {APP[ch]}.</p>
          <div className="row-actions">
            {next && <Button variant="primary" onClick={() => dispatch({ type: 'patch', patch: { tab: next, askAce: next } })}>Next: {next === 'wa' ? 'WhatsApp' : 'Gmail'}</Button>}
            <Button icon={<MessageCircle />} onClick={ace.backToChat}>Back to Ace</Button>
          </div>
        </>
      ) : (
        <>
          <p className="askace-h">{st.stage === 'preparing' ? `Preparing your holiday card ${unit}` : st.stage === 'sending' ? `Sending ${st.sent} of ${total}` : `${total} ${unit} ${total === 1 ? 'is' : 'are'} ready to send`}</p>
          <div className="askace-progress" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={st.stage === 'sending' ? st.sent : st.prepared}>
            <span style={{ width: `${((st.stage === 'sending' ? st.sent : st.prepared) / Math.max(total, 1)) * 100}%` }} />
          </div>
          <ul className="askace-steps">
            {steps.map((x) => <li key={x.label} className={x.done ? 'is-done' : ''}>{x.done ? <Check aria-hidden="true" /> : <Loader2 className="spin" aria-hidden="true" />}{x.label}</li>)}
          </ul>
          {st.stage === 'ready' && (
            <>
              <div className="askace-attn">
                {(() => { const allSame = differ.length === ids.length && ids.every((id) => !!s.plan.versions[id] === !!s.plan.versions[ids[0]] && s.plan.msg[id] === s.plan.msg[ids[0]]); return allSame && allPersonal && s.plan.versions[ids[0]]
                  ? <p>Nothing is sent yet. Each draft has a note and a card with that person’s name.</p>
                  : <p><b>Nothing has been sent.</b> {allPersonal ? 'Each person has their own message.' : ''} {differ.length ? (allPersonal ? 'These also get their own card:' : 'These differ from the rest:') : allPersonal ? '' : 'Everyone here gets the same card.'}</p>; })()}
                {differ.length > 0 && !(differ.length === ids.length && allPersonal) && (
                  <ul>
                    {differ.slice(0, 5).map((id) => <li key={id}><button type="button" className="link" onClick={() => open(id)}>{contactById(id).name}</button>: {[s.plan.versions[id] && 'own card', s.plan.msg[id] === 'personal' && 'personal message'].filter(Boolean).join(', ')}</li>)}
                    {differ.length > 5 && <li>and {differ.length - 5} more</li>}
                  </ul>
                )}
              </div>
              <div className="row-actions"><Button variant="primary" icon={<Send />} onClick={confirm}>Send all {total}</Button></div>
              <p className="askace-note">{APP[ch]} will ask you to confirm. You can open any {ch === 'email' ? 'draft' : 'chat'} to check it first.</p>
              {next && <Button variant="ghost" onClick={() => dispatch({ type: 'patch', patch: { tab: next, askAce: next } })}>Look at {next === 'wa' ? 'WhatsApp' : 'Gmail'} first</Button>}
            </>
          )}
        </>
      )}
    </>
  );
}

/** The holiday card conversation, continued on this page: what she asks, and what Ace changed. */
function Conversation() {
  const [s] = useSession();
  const ace = useAce();
  const active = (s.tab === 'mail' ? s.mail.stage : s.wa.stage) !== 'idle';
  if (!active) return null;
  const n = editableIds(s).length;
  const preparing = s.mail.stage === 'preparing' || s.wa.stage === 'preparing';
  return (
    <section className="askace-convo" aria-label="Your holiday card conversation">
      {s.ask.log.map((m, i) => <p key={i} className={m.from === 'me' ? 'askace-me' : 'askace-ace'}>{m.text}</p>)}
      {s.ask.busy && (
        <div className="askace-busy" role="status">
          <p className="askace-h"><Loader2 className="spin" aria-hidden="true" /> {s.ask.busy.total > 1 ? `Rewriting ${s.ask.busy.done} of ${s.ask.busy.total}` : 'Rewriting'}</p>
          <div className="askace-progress"><span style={{ width: `${(s.ask.busy.done / Math.max(1, s.ask.busy.total)) * 100}%` }} /></div>
        </div>
      )}
      {s.ask.undo && !s.ask.busy && <Button variant="ghost" size="sm" icon={<Undo2 />} onClick={ace.undoRewrite}>Undo</Button>}
      {n > 1 && !preparing && !s.ask.busy && (() => {
        const key = (t: string) => t.replace(/\d+ /g, '').toLowerCase();
        const asked = new Set(s.ask.log.filter((m) => m.from === 'me').map((m) => key(m.text)));
        const emoji = editableIds(s).some((id) => /\p{Extended_Pictographic}/u.test(messageFor(s, id) ?? ''));
        const open = s.tab === 'mail' ? s.mail.open : s.wa.open ?? s.wa.current;
        const list = [`Make all ${n} messages shorter and warmer`, emoji && 'Remove emojis from every message', open && `Make ${contactById(open).first}’s message more formal`].filter((t): t is string => !!t && !asked.has(key(t)));
        return list.length ? <div className="askace-suggest">{list.slice(0, 1).map((t) => <button key={t} type="button" onClick={() => ace.askOnPage(t)}>{t}</button>)}</div> : null;
      })()}
    </section>
  );
}

function PageComposer({ inspo }: { inspo?: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const [text, setText] = useState('');
  const busy = inspo ? !!s.inspo?.busy : !!s.ask.busy;
  const send = () => { const t = text.trim(); if (!t || busy) return; setText(''); if (inspo) ace.askInspo(t); else ace.askOnPage(t); };
  return (
    <form className="askace-composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={inspo ? 'Tell me what you like about them…' : 'Ask about your messages…'} aria-label="Ask Ace about this page" />
      <IconButton label="Send" onClick={send} disabled={!text.trim() || busy}><ArrowUp /></IconButton>
    </form>
  );
}

/** On Google Images or Pinterest: the same holiday card conversation, and her selection. */
function InspoHelp() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const q = s.inspo;
  if (!q) return null;
  const sel = q.selected.map(refById);
  const typing = q.stage === 'typing';
  const done = q.log[q.log.length - 1]?.text.startsWith('Your new card');
  const noun = (look: string) => look.replace(/^the /, '');
  const list = typing || q.busy ? [] : sel.length === 1
    ? ['Use this as inspiration', 'Keep this aesthetic but make it more playful', 'Find more like this']
    : sel.length > 1 ? [`I like the ${noun(sel[0].look)} from this one and the typography from that one`, 'Create something similar using our family photos', 'Find more like these'] : [];
  return (
    <section className="askace-convo" aria-label="Your holiday card conversation">
      {typing && (
        <ul className="askace-steps">
          <li className="is-done"><Check aria-hidden="true" />Opened {PLATFORM_NAME[q.platform]}</li>
          <li><Loader2 className="spin" aria-hidden="true" />Searching for “{q.query}”</li>
        </ul>
      )}
      {q.log.map((m, i) => <p key={i} className={m.from === 'me' ? 'askace-me' : 'askace-ace'}>{m.text}</p>)}
      {sel.length > 0 && !done && (
        <div className="askace-refs" aria-label="Your selection">
          {sel.map((r, i) => (
            <figure key={r.id} title={r.title}>
              <span className="askace-ref"><RefArt r={r} /></span><b>{i + 1}</b>
              <button type="button" aria-label={`Remove ${i + 1}: ${r.title}`} onClick={() => ace.toggleRef(r.id)}><X aria-hidden="true" /></button>
            </figure>
          ))}
        </div>
      )}
      {q.busy && <p className="askace-h"><Loader2 className="spin" aria-hidden="true" /> {q.busy.replace(/^Ace is r/, 'R')}</p>}
      {done && <Button onClick={() => dispatch({ type: 'patch', patch: { tab: 'ace', aceView: 'chat', askAce: null } })}>Go to your card</Button>}
      {list.length > 0 && !done && <div className="askace-suggest">{list.map((t) => <button key={t} type="button" onClick={() => ace.askInspo(t)}>{t}</button>)}</div>}
      {!typing && !q.busy && sel.length === 0 && !done && <p className="askace-note">“Suits your photos” marks the best matches. Your photos stay in Ace.</p>}
    </section>
  );
}

/** Always on top: the card this is about, and where Ace is working. */
function ThreadHead() {
  const [s] = useSession();
  const card = s.approved ?? s.card;
  const where = s.tab === 'wa' ? 'Working in WhatsApp Web, signed in as you' : s.tab === 'mail' ? 'Working in Gmail, signed in as you'
    : s.tab === 'inspo' && s.inspo ? `Searching on ${PLATFORM_NAME[s.inspo.platform]}` : s.tab === 'fb' ? 'In Facebook, signed in as you' : s.tab === 'amazon' ? 'Shopping on Amazon, signed in as you' : s.tab === 'foldline' ? 'Reading your Canva tab' : 'Continuing from Ace';
  const topic = s.tab === 'amazon' ? 'A present for your son' : s.tab === 'fb' ? 'Your year-in-review video' : 'Holiday card';
  return (
    <div className="askace-thread is-top">
      {s.tab === 'amazon' ? null : card ? <span className="askace-thumb"><CardView card={card} width="100cqw" label="Your card" /></span> : s.photos.length > 0 && <span className="askace-thumb is-photo"><img src={photoById(s.photos[0]).src} alt="" /></span>}
      <span><b>{topic}</b><small>{where}</small></span>
    </div>
  );
}


/*
  Sharing from Ace (Sherry, Dec 31): the panel stays beside the app while she
  chooses people. It shows where she is (message and touches done in Ace,
  choosing people here, then send), what will go out, and a way back to the chat.
*/
function ShareHelp() {
  const [s, dispatch] = useSession();
  const c = s.compose;
  const card = s.approved ?? s.card;
  const mail = s.tab === 'mail';
  const app = mail ? 'Gmail' : 'WhatsApp';
  const back = () => dispatch({ type: 'patch', patch: { tab: 'ace', aceView: 'chat', askAce: null, compose: { ...s.compose, done: null } } });
  const sent = !c.ch && c.done;
  const picked = c.picked.map(contactById).filter(Boolean);
  const touches = [c.personal && 'a personal note with their name', c.names && 'their name on the card'].filter(Boolean) as string[];
  const steps: [string, boolean][] = [
    ['Message written in Ace', true],
    [mail ? 'Add people in the To field' : 'Choose chats in “Send to”', !!sent || picked.length > 0],
    ['Send when you’re ready', !!sent],
  ];
  return (
    <section className="askace-convo share-help" aria-label="Sharing your card">
      {sent ? (
        <p className="askace-ace">{c.attach === 'video' ? 'Your video is on its way.' : c.attach === 'animated' ? `Your animated card went to ${c.done!.n} ${c.done!.n === 1 ? 'person' : 'people'}.` : `Sent to ${c.done!.n} ${mail ? (c.done!.n === 1 ? 'person' : 'people') : (c.done!.n === 1 ? 'chat' : 'chats')}${touches.length ? `, each with ${touches.join(' and ')}` : ''}.`} You can share in another app from our conversation.</p>
      ) : (
        <p className="askace-ace">Your {c.attach === 'video' ? 'video' : c.attach === 'animated' ? 'animated card' : 'card'} and message are ready in {app}. {mail ? 'Add people in the To field, a name or a whole group.' : 'Choose who gets it in “Send to”.'} I’ll add each name as you send.</p>
      )}
      {sent && c.names && card && c.done?.ids && c.done.ids.length > 1 && (
        <div className="share-help-each" aria-label="Each person's card">
          {c.done.ids.slice(0, 3).map((id) => { const p = contactById(id); return <figure key={id}><CardView card={card} version={{ greeting: card.greeting, photo: null, to: p.first }} width={92} label={`Card for ${p.first}`} /><figcaption>{p.first}</figcaption></figure>; })}
          <small className="muted">One design, each with their own name.</small>
        </div>
      )}
      <ol className="share-help-steps">
        {steps.map(([t, ok], i) => <li key={t} className={ok ? 'is-done' : i === steps.findIndex(([, d]) => !d) ? 'is-now' : ''}>{ok ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" />}{t}</li>)}
      </ol>
      {sent && (
        <div className="share-help-actions">
          <Button variant="primary" icon={<MessageCircle />} onClick={back}>Back to your card in Ace</Button>
        </div>
      )}
      {!sent && mail && !(c.to ?? []).length && (
        <div className="share-help-add">
          <small className="muted">Your Gmail label</small>
          <button type="button" className="pill" onClick={() => dispatch({ type: 'patch', patch: { compose: { ...s.compose, to: [`l:${LABEL}`], picked: peopleIn('email').map((p) => p.id) } } })}>Add “{LABEL}” · {peopleIn('email').length} people</button>
        </div>
      )}
      {!sent && c.attach !== 'video' && (
        <div className="share-help-what">
          <h4>What goes out <span className="muted">· you can still edit the message</span></h4>
          {card && c.attach === 'animated' ? <span className="att-animated"><CardView card={card} width={120} label="Your animated card" /><Play aria-hidden="true" /></span> : card && <CardView card={card} version={c.names ? { greeting: card.greeting, to: picked[0]?.first ?? '[Name]', photo: null } : undefined} width={120} label="Your card" />}
          {c.personal && <p>Dear {picked[0]?.first ?? '[Name]'},</p>}
          <label className="share-help-msg"><span className="sr-only">Message</span>
            <textarea rows={3} value={c.message} placeholder="Add a message (optional)" onChange={(e) => dispatch({ type: 'patch', patch: { compose: { ...s.compose, message: e.target.value } } })} />
          </label>
          <small className="muted">{c.attach === 'animated' ? 'Your card with gentle snowfall, as a 6-second video.' : touches.length ? `Each person gets ${touches.join(' and ')}.` : 'The same card and message for everyone.'}</small>
          {picked.length > 0 && <small className="muted">{picked.length} chosen: {picked.slice(0, 3).map((p) => p.first).join(', ')}{picked.length > 3 ? ` and ${picked.length - 3} more` : ''}</small>}
        </div>
      )}
    </section>
  );
}

/* Facebook: her video is attached with her words. She checks who can see it and posts it herself. */
function FacebookHelp() {
  const [s, dispatch] = useSession();
  const fb = s.fb;
  const back = () => dispatch({ type: 'patch', patch: { tab: 'ace', aceView: 'chat', askAce: null } });
  if (!fb) return <section className="askace-convo"><p className="askace-ace">You closed the post. Nothing was posted.</p></section>;
  return (
    <section className="askace-convo" aria-label="Posting your video">
      {fb.posted ? (
        <>
          <p className="askace-ace"><Check aria-hidden="true" className="askace-ok" /> Posted for {fb.audience === 'Friends' ? 'your friends' : fb.audience === 'Public' ? 'everyone' : 'only you'}. You can edit or delete it from the post’s menu.</p>
          <div className="share-help-actions"><Button variant="primary" icon={<MessageCircle />} onClick={back}>Back to Ace</Button></div>
        </>
      ) : (
        <>
          <p className="askace-ace">I opened a post with your video and your words. Check who can see it, then click Post. I won’t post anything for you.</p>
          <ul className="askace-facts">
            <li><span>Video</span><b>our-year.webm</b></li>
            <li><span>Who can see it</span><b>{fb.audience}</b></li>
          </ul>
          <div className="pills">{['Make it shorter', 'Add “Happy New Year!”'].map((t) => <button key={t} type="button" className="pill" onClick={() => dispatch({ type: 'patch', patch: { fb: { ...fb, text: t.startsWith('Make') ? fb.text.replace(/,? in \d+ seconds/, '') : `${fb.text.replace(/[.!]?$/, '.')} Happy New Year!` } } })}>{t}</button>)}</div>
        </>
      )}
    </section>
  );
}

/* Amazon: the product she chose in Ace. Ace sums it up; she buys it herself. */
function AmazonHelp() {
  const [s, dispatch] = useSession();
  const az = s.amazon;
  const back = () => dispatch({ type: 'patch', patch: { tab: 'ace', aceView: 'chat', askAce: null } });
  if (!az) return null;
  const g = presentById(az.pick);
  const whom = forWhom(s.present?.who ?? null, s.present?.age ?? null);
  return (
    <section className="askace-convo" aria-label="Your present">
      <div className="askace-picks-one"><GiftArt art={g.art} size={44} /><span><b>{g.short}</b><small>${g.price.toFixed(2)} · {g.rating}★ · arrives {g.arrives}</small></span></div>
      {az.stage === 'item' && <p className="askace-ace">From the listing: {g.points[0].toLowerCase()}, {g.points[2].toLowerCase()}. Rated {g.rating} by {g.reviews.toLocaleString()} buyers. It arrives {g.arrives}. If it looks right for {whom}, click Buy Now. You’ll review the order first.</p>}
      {az.stage === 'checkout' && <p className="askace-ace">Check the address and payment. The total is ${g.price.toFixed(2)} with free delivery. I won’t place the order; click Place your order when you’re ready.</p>}
      {az.stage === 'placed' && (
        <>
          <p className="askace-ace"><Check aria-hidden="true" className="askace-ok" /> Ordered. Arriving {g.arrives}. I noted it in your chat, so you can find it later.</p>
          <div className="share-help-actions"><Button variant="primary" icon={<MessageCircle />} onClick={back}>Back to Ace</Button></div>
        </>
      )}
    </section>
  );
}

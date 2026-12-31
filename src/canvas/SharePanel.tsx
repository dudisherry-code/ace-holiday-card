/*
  Sharing plan (proposed). A light overview grouped by channel, not a table.
  Redesigned December 30: a review workspace. Counts, channel filters,
  compact rows that expand to what each person gets, bulk actions, and only
  genuine exceptions (no contact details) kept apart. Channel mismatches are
  settled in the chat before this opens.
  - Her shared card is the default. Personal touches are optional and mixed
    person by person.
*/
import { useState } from 'react';
import { AlertCircle, ArrowLeft, Check, ChevronDown, Clock, Info, UserMinus, UserPlus, X } from 'lucide-react';
import { Button, IconButton, Pill } from '../ui/primitives';
import { Popover } from '../ui/Popover';
import { CardView } from '../card/CardView';
import { CHANNEL_NAME, CONTACTS, GROUPS, contactById, initials, type Channel, type Contact } from '../data/contacts';
import { photoById } from '../data/photos';
import { useSession, type MsgMode, type Plan } from '../state/session';
import { useAce } from '../flow/ace';
import { attention, available, channelState, emailFor, messageFor, personalMessage, statusOf, summary, usesNote, withFallback, type Status } from '../flow/messages';
import { CHANNEL_ICON } from '../chat/share';
import './plan.css';

type Filter = 'all' | Channel | 'needs' | 'out';
const MSG_LABEL: Record<MsgMode, string> = { none: 'No message', shared: 'Shared message', personal: 'Personal message' };
const CHANNELS: Channel[] = ['email', 'whatsapp', 'imessage'];
const STATUS: Record<Status, string> = { planned: 'Ready', ready: 'Prepared, not sent', sent: 'Sent', handoff: 'Opened in Messages', excluded: 'Not included', pending: 'Needs you' };

/*
  A review workspace, not an error queue: counts, channel filters, compact
  rows, bulk actions, and the few genuine exceptions kept apart.
*/
export function SharePanel() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const plan = s.plan;
  const card = s.approved!;
  const sm = summary(s);
  const att = attention(plan);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [choosing, setChoosing] = useState<string[] | null>(null);
  const set = (p: Partial<Plan>) => dispatch({ type: 'plan', plan: p });
  const prepared = s.mail.stage !== 'idle' || s.wa.stage !== 'idle' || s.im.stage !== 'idle';

  const needsIds = att.map((a) => a.contact.id);
  const laterIds = plan.later.filter((id) => plan.recipients.includes(id));
  const outIds = CONTACTS.map((c) => c.id).filter((id) => !plan.recipients.includes(id) && !(s.share.out[id] && s.share.out[id].st !== 'ready'));
  const onCh = (ch: Channel) => plan.recipients.filter((id) => plan.channel[id] === ch && !needsIds.includes(id) && !laterIds.includes(id));
  const ready = CHANNELS.reduce((n, ch) => n + onCh(ch).length, 0);
  const todo = CHANNELS.reduce((n, ch) => n + channelState(s, ch).todo.length, 0);
  const notOnChosen = outIds.filter((id) => available(plan, contactById(id)).length && !available(plan, contactById(id)).some((ch) => s.share.channels.includes(ch)));
  const showVersions = s.share.touch?.cards && !Object.keys(plan.versions).length && !plan.dismissed.includes('versions') && !prepared;

  const shown = filter === 'all' ? plan.recipients.filter((id) => !needsIds.includes(id))
    : filter === 'needs' ? [] : filter === 'out' ? outIds : onCh(filter);
  const filters: [Filter, string, number][] = [
    ['all', 'All', plan.recipients.length - needsIds.length],
    ...CHANNELS.map((ch) => [ch, CHANNEL_NAME[ch], onCh(ch).length] as [Filter, string, number]),
    ['needs', 'Needs you', needsIds.length + laterIds.length],
    ['out', 'Not included', outIds.length],
  ];

  const msgAll = (ids: string[], m: MsgMode) => {
    const msg = { ...plan.msg }; const personal = { ...plan.personal };
    ids.forEach((id) => { msg[id] = m; if (m === 'personal' && !personal[id]) personal[id] = personalMessage(contactById(id), card.signature ?? ''); });
    set({ msg, personal });
  };
  const moveAll = (ids: string[], ch: Channel) => {
    const next = { ...plan.channel }; let moved = 0;
    ids.forEach((id) => { if (available(plan, contactById(id)).includes(ch)) { next[id] = ch; moved++; } });
    set({ channel: next });
    if (!s.share.channels.includes(ch)) dispatch({ type: 'share', share: { channels: [...s.share.channels, ch] } });
    window.dispatchEvent(new CustomEvent('ace-toast', { detail: `Moved ${moved} of ${ids.length} to ${CHANNEL_NAME[ch]}.${ids.length - moved ? ` ${ids.length - moved} don’t have it.` : ''}` }));
  };
  // One decision for everyone who isn't on her chosen channel: reach them where they are.
  const reachOthers = () => {
    const channels = withFallback(s.share.channels);
    const ids = notOnChosen;
    const ch = { ...plan.channel };
    ids.forEach((id) => { ch[id] = channels.find((c) => available(plan, contactById(id)).includes(c)) ?? null; });
    const used = [...new Set(ids.map((id) => ch[id]).filter(Boolean))] as Channel[];
    dispatch({ type: 'share', share: { channels: [...s.share.channels, ...used.filter((c) => !s.share.channels.includes(c))], reach: 'available' } });
    set({ channel: ch, recipients: [...plan.recipients, ...ids] });
    setFilter('all');
  };

  return (
    <section className="plan" aria-label="Sharing plan">
      <header className="ws-head">
        <IconButton label="Back to the card" onClick={() => dispatch({ type: 'patch', patch: { workspace: 'card' } })}><ArrowLeft /></IconButton>
        <div className="plan-title">
          <b>Review and share</b>
          <span>{CHANNELS.filter((ch) => onCh(ch).length).map((c) => CHANNEL_NAME[c]).join(', ')}{s.share.touch ? ` · ${s.share.touch.message === 'personal' ? 'personal messages' : s.share.touch.message === 'shared' ? 'one message for all' : 'just the card'}` : ''}</span>
        </div>
        <div className="ws-actions">
          <CardView card={card} width={56} label="Your card" />
          <IconButton label="Close" onClick={() => dispatch({ type: 'patch', patch: { canvasOpen: false } })}><X /></IconButton>
        </div>
      </header>

      <div className="plan-body">
        <div className="plan-stats" role="group" aria-label="Summary">
          <span><b>{CONTACTS.length}</b> people</span>
          <span className="is-ok"><b>{ready}</b> ready</span>
          {needsIds.length + laterIds.length > 0 && <span className="is-warn"><b>{needsIds.length + laterIds.length}</b> need you</span>}
          {outIds.length > 0 && <span><b>{outIds.length}</b> not included</span>}
          <span className="plan-dist" aria-label="By channel">{CHANNELS.filter((ch) => onCh(ch).length).map((ch) => { const Icon = CHANNEL_ICON[ch]; return <i key={ch} title={CHANNEL_NAME[ch]}><Icon aria-hidden="true" />{onCh(ch).length}<span className="sr-only"> by {CHANNEL_NAME[ch]}</span></i>; })}</span>
        </div>

        {prepared && <p className="plan-note"><Info aria-hidden="true" /> Prepared. Changes now apply to anything not sent yet.</p>}

        {showVersions && (
          <div className="next">
            <div className="next-head"><div>
              <b>Who should get a personalized card?</b>
              <small>Their name goes in the greeting, and you can change the photo. Everyone else gets your card as it is.</small>
            </div><IconButton label="Not now" className="next-x" onClick={() => set({ dismissed: [...plan.dismissed, 'versions'] })}><X /></IconButton></div>
            {choosing ? (
              <div className="next-body choose">
                <div className="row-actions">{GROUPS.map((g) => { const ids = CONTACTS.filter((c) => c.group === g && plan.recipients.includes(c.id)).map((c) => c.id); return ids.length ? <Pill key={g} onClick={() => setChoosing((x) => [...new Set([...x!, ...ids])])}>All {g.toLowerCase()} ({ids.length})</Pill> : null; })}</div>
                {GROUPS.map((g) => {
                  const people = CONTACTS.filter((c) => c.group === g && plan.recipients.includes(c.id));
                  return people.length ? (
                    <div key={g} className="choose-group">
                      <span className="q-label"><span>{g}</span></span>
                      <div className="pills">{people.map((c) => <Pill key={c.id} selected={choosing.includes(c.id)} icon={choosing.includes(c.id) ? <Check /> : undefined} onClick={() => setChoosing((x) => x!.includes(c.id) ? x!.filter((y) => y !== c.id) : [...x!, c.id])}>{c.name}</Pill>)}</div>
                    </div>
                  ) : null;
                })}
                <div className="row-actions">
                  <Button variant="primary" disabled={!choosing.length} onClick={() => { const v = { ...plan.versions }; choosing.forEach((id) => { v[id] = { greeting: card.greeting, to: contactById(id).first, photo: null }; }); set({ versions: v }); setChoosing(null); }}>
                    {choosing.length ? `Make ${choosing.length} personalized card${choosing.length > 1 ? 's' : ''}` : 'Make personalized cards'}
                  </Button>
                  <Button variant="ghost" onClick={() => setChoosing(null)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="next-body"><Button variant="primary" onClick={() => setChoosing([])}>Choose people</Button><Button variant="ghost" onClick={() => set({ dismissed: [...plan.dismissed, 'versions'] })}>Not now</Button></div>
            )}
          </div>
        )}

        {sm.shared.length > 0 && (
          <div className="plan-shared">
            <label htmlFor="shared-msg">Shared message <span>for {sm.shared.length} {sm.shared.length === 1 ? 'person' : 'people'}</span></label>
            <textarea id="shared-msg" rows={3} value={plan.message} disabled={s.mail.stage === 'sent' && s.wa.stage === 'sent'} onChange={(e) => set({ message: e.target.value })} />
          </div>
        )}

        {s.discovery.animate === 'used' && (
          <div className="plan-format">
            <span>Send as</span>
            <span className="ctb-group" role="radiogroup" aria-label="Card format">
              {(['image', 'video'] as const).map((f) => <button key={f} type="button" role="radio" aria-checked={s.share.format === f} className={`ctb-opt${s.share.format === f ? ' is-on' : ''}`} onClick={() => dispatch({ type: 'share', share: { format: f } })}>{f === 'image' ? 'Card image' : 'Animated card'}</button>)}
            </span>
          </div>
        )}

        {/* Genuine exceptions only, kept apart from everyone who is ready. */}
        {(filter === 'all' || filter === 'needs') && (needsIds.length > 0 || (filter === 'needs' && laterIds.length > 0)) && (
          <div className="needs" role="region" aria-label="Needs you">
            <p className="needs-h"><AlertCircle aria-hidden="true" /> {needsIds.length === 1 ? '1 person needs you' : `${needsIds.length} people need you`}</p>
            {att.map((a) => <NeedsRow key={a.contact.id} a={a} />)}
            {filter === 'needs' && laterIds.map((id) => <div key={id} className="needs-row"><span className="avatar sm" aria-hidden="true">{initials(contactById(id))}</span><div className="needs-main"><b>{contactById(id).name}</b><small>Set aside for later.</small><div className="row-actions"><Button size="sm" onClick={() => set({ later: plan.later.filter((x) => x !== id) })}>Sort out now</Button></div></div></div>)}
          </div>
        )}

        <div className="plan-filters" role="radiogroup" aria-label="Show">
          {filters.filter(([k, , n]) => k === 'all' || n > 0).map(([k, label, n]) => (
            <button key={k} type="button" role="radio" aria-checked={filter === k} className={`ctb-opt${filter === k ? ' is-on' : ''}`} onClick={() => { setFilter(k); setOpen(null); }}>{label} <span className="plan-n">{n}</span></button>
          ))}
        </div>

        {filter === 'out' && notOnChosen.length > 0 && (
          <div className="plan-bulk is-out">
            <span>{notOnChosen.length} {notOnChosen.length === 1 ? 'person isn’t' : 'people aren’t'} on {s.share.channels.map((c) => CHANNEL_NAME[c]).join(' or ')}.</span>
            <Button size="sm" onClick={reachOthers}>Send it another way</Button>
          </div>
        )}
        {filter !== 'out' && filter !== 'needs' && shown.length > 0 && (
          <div className="plan-bulk">
            <span>{filter === 'all' ? `All ${shown.length}` : `${shown.length} on ${CHANNEL_NAME[filter]}`}</span>
            <Popover label="Message for these people" width={220} trigger={<>Message</>}>
              {(close) => <div className="pop-list">{(['none', 'shared', 'personal'] as MsgMode[]).map((m) => <button key={m} type="button" onClick={() => { msgAll(shown, m); close(); }}>{MSG_LABEL[m]}</button>)}</div>}
            </Popover>
            <Popover label="Move these people" width={240} trigger={<>Channel</>}>
              {(close) => <div className="pop-list"><p className="pop-h">Move everyone who has it to</p>{CHANNELS.filter((c) => c !== filter).map((c) => <button key={c} type="button" onClick={() => { moveAll(shown, c); close(); }}>{CHANNEL_NAME[c]}</button>)}</div>}
            </Popover>
          </div>
        )}

        {filter !== 'needs' && (
          <ul className="rows" aria-label="Recipients">
            {shown.map((id) => <Row key={id} id={id} open={open === id} toggle={() => setOpen(open === id ? null : id)} reason={filter === 'out' && notOnChosen.includes(id) ? `Not on ${s.share.channels.map((c) => CHANNEL_NAME[c]).join(' or ')}` : undefined} />)}
          </ul>
        )}
      </div>

      <footer className="plan-foot">
        <span className="plan-counts">
          <b>{ready}</b> ready · <b>{sm.versions.length}</b> personalized card{sm.versions.length === 1 ? '' : 's'} · <b>{sm.personal.length}</b> personal message{sm.personal.length === 1 ? '' : 's'}{needsIds.length + laterIds.length ? <> · <b>{needsIds.length + laterIds.length}</b> need you</> : null}
        </span>
        {!prepared ? (
          <Button variant="primary" disabled={!ready} onClick={ace.prepareAll}>Prepare {ready}</Button>
        ) : todo ? (
          <Button variant="primary" onClick={ace.prepareAll}>Prepare {todo} more</Button>
        ) : (
          <Button onClick={() => dispatch({ type: 'patch', patch: { canvasOpen: false } })}>Back to Ace</Button>
        )}
      </footer>
    </section>
  );
}

function Row({ id, open, toggle, reason }: { id: string; open: boolean; toggle: () => void; reason?: string }) {
  const [s] = useSession();
  const c = contactById(id);
  const ch = s.plan.channel[id];
  const st = statusOf(s, id);
  const m = s.plan.msg[id] ?? 'none';
  const v = s.plan.versions[id];
  const Icon = ch ? CHANNEL_ICON[ch] : null;
  return (
    <li className={`row${open ? ' is-open' : ''}`}>
      <button type="button" className="row-main" aria-expanded={open} onClick={toggle}>
        <span className="avatar sm" aria-hidden="true">{initials(c)}</span>
        <span className="row-name">{c.name}</span>
        <span className="row-ch">{st === 'excluded' ? reason ?? 'Left out' : Icon ? <><Icon aria-hidden="true" />{CHANNEL_NAME[ch!]}</> : ''}</span>
        <span className="row-tags">
          {v && <span className="chip-tag">Personalized card</span>}
          {m !== 'none' && st !== 'excluded' && <span className="chip-tag">{m === 'personal' ? 'Personal message' : 'Shared message'}</span>}
        </span>
        <span className={`row-st is-${st}`}>{STATUS[st]}</span>
        <ChevronDown className="row-chev" aria-hidden="true" />
      </button>
      {open && <Preview c={c} close={toggle} />}
    </li>
  );
}

function NeedsRow({ a }: { a: ReturnType<typeof attention>[number] }) {
  const [s, dispatch] = useSession();
  const plan = s.plan;
  const c = a.contact;
  const [email, setEmail] = useState('');
  const set = (p: Partial<Plan>) => dispatch({ type: 'plan', plan: p });
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return (
    <div className="needs-row">
      <span className="avatar sm" aria-hidden="true">{initials(c)}</span>
      <div className="needs-main">
        <b>{c.name}</b><small>{a.text}</small>
        <div className="row-actions">
          {a.kind === 'otherChannel' && a.suggest && <Button size="sm" variant="primary" onClick={() => set({ channel: { ...plan.channel, [c.id]: a.suggest! } })}>Use {CHANNEL_NAME[a.suggest]} for {c.first}</Button>}
          {a.kind === 'noDetails' && (
            <form className="inline-form" onSubmit={(e) => { e.preventDefault(); if (valid) set({ email: { ...plan.email, [c.id]: email.trim() }, channel: { ...plan.channel, [c.id]: 'email' } }); }}>
              <label className="sr-only" htmlFor={`em-${c.id}`}>Email address for {c.first}</label>
              <input id={`em-${c.id}`} type="email" placeholder="Add an email address" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Button size="sm" type="submit" disabled={!valid}>Add</Button>
            </form>
          )}
          <Button size="sm" variant="ghost" icon={<Clock />} onClick={() => set({ later: [...plan.later, c.id] })}>Later</Button>
          <Button size="sm" variant="ghost" icon={<UserMinus />} onClick={() => set({ recipients: plan.recipients.filter((r) => r !== c.id) })}>Leave out</Button>
        </div>
      </div>
    </div>
  );
}

function Preview({ c, close }: { c: Contact; close: () => void }) {
  const [s, dispatch] = useSession();
  const plan = s.plan;
  const card = s.approved!;
  const set = (p: Partial<Plan>) => dispatch({ type: 'plan', plan: p });
  const v = plan.versions[c.id];
  const m = plan.msg[c.id] ?? 'none';
  const ch = plan.channel[c.id];
  const text = messageFor(s, c.id);
  const out = !plan.recipients.includes(c.id);
  const where = ch === 'email' ? emailFor(plan, c) : ch ? c.phone : '';
  const done = s.share.out[c.id] && s.share.out[c.id].st !== 'ready' ? s.share.out[c.id] : null;
  const setMsg = (mm: MsgMode) => set({ msg: { ...plan.msg, [c.id]: mm }, personal: mm === 'personal' && !plan.personal[c.id] ? { ...plan.personal, [c.id]: personalMessage(c, card.signature) } : plan.personal });

  return (
    <div className="pv" role="region" aria-label={`What ${c.first} will get`}>
      <div className="pv-card">
        <CardView card={card} version={v} width={200} label={v ? `Personalized card for ${c.first}` : 'Your card'} />
        <span>{v ? 'Personalized for them' : 'Your card'}{s.share.format === 'video' ? ' · animated' : ''}</span>
      </div>
      <div className="pv-main">
        <div className="pv-head">
          <b>{c.name}</b>
          <span className="muted">{c.group}{where ? ` · ${where}` : ''}</span>
          <IconButton label="Close preview" onClick={close}><X /></IconButton>
        </div>
        {done ? (
          <>
            <p className="plan-src">{done.st === 'sent' ? `Sent by ${CHANNEL_NAME[done.ch]}. It can’t be changed now.` : 'Opened in Messages. Send it from Messages.'}</p>
            {text && <p className="pv-msg">{text}</p>}
          </>
        ) : out ? (
          <div className="row-actions"><span className="muted">Left out of this send.</span><Button size="sm" icon={<UserPlus />} onClick={() => set({ recipients: [...plan.recipients, c.id] })}>Add {c.first} back</Button></div>
        ) : (
          <>
            <div className="pv-row">
              <span className="pv-label">Send by</span>
              <span className="ctb-group" role="radiogroup" aria-label={`Channel for ${c.first}`}>
                {(['email', 'whatsapp', 'imessage'] as Channel[]).map((x) => {
                  const has = available(plan, c).includes(x);
                  return <button key={x} type="button" role="radio" aria-checked={ch === x} disabled={!has} title={has ? undefined : `${c.first} isn’t on ${CHANNEL_NAME[x]}`} className={`ctb-opt${ch === x ? ' is-on' : ''}`} onClick={() => set({ channel: { ...plan.channel, [c.id]: x } })}>{CHANNEL_NAME[x]}</button>;
                })}
              </span>
            </div>
            {ch === 'email' && c.emails.length > 1 && (
              <div className="pv-row">
                <span className="pv-label">Address</span>
                <span className="ctb-group" role="radiogroup" aria-label={`Email address for ${c.first}`}>
                  {c.emails.map((e) => <button key={e} type="button" role="radio" aria-checked={emailFor(plan, c) === e} className={`ctb-opt${emailFor(plan, c) === e ? ' is-on' : ''}`} onClick={() => set({ email: { ...plan.email, [c.id]: e } })}>{e}</button>)}
                </span>
              </div>
            )}
            <div className="pv-row">
              <span className="pv-label">Message</span>
              <span className="ctb-group" role="radiogroup" aria-label={`Message for ${c.first}`}>
                {(['none', 'shared', 'personal'] as MsgMode[]).map((x) => <button key={x} type="button" role="radio" aria-checked={m === x} className={`ctb-opt${m === x ? ' is-on' : ''}`} onClick={() => setMsg(x)}>{x === 'none' ? 'None' : x === 'shared' ? 'Shared' : 'Personal'}</button>)}
              </span>
            </div>
            {m === 'personal' ? (
              <>
                <label className="sr-only" htmlFor={`pm-${c.id}`}>Personal message for {c.first}</label>
                <textarea id={`pm-${c.id}`} rows={4} value={plan.personal[c.id] ?? ''} onChange={(e) => set({ personal: { ...plan.personal, [c.id]: e.target.value } })} />
                <p className="plan-src">{usesNote(c) ? `Based on your contact note: “${c.note}”. Edit it so it sounds like you.` : 'You have no note for them, so this stays general. Edit it so it sounds like you.'}</p>
              </>
            ) : text ? <p className="pv-msg">{text}</p> : <p className="plan-src">Just the card, no message.</p>}
            <div className="pv-row">
              <span className="pv-label">Card</span>
              <span className="ctb-group" role="radiogroup" aria-label={`Card for ${c.first}`}>
                <button type="button" role="radio" aria-checked={!v} className={`ctb-opt${!v ? ' is-on' : ''}`} onClick={() => { const nv = { ...plan.versions }; delete nv[c.id]; set({ versions: nv }); }}>Your card</button>
                <button type="button" role="radio" aria-checked={!!v} className={`ctb-opt${v ? ' is-on' : ''}`} onClick={() => !v && set({ versions: { ...plan.versions, [c.id]: { greeting: card.greeting, to: c.first, photo: null } } })}>Personalized</button>
              </span>
            </div>
            {v && (
              <div className="pv-version">
                <label htmlFor={`vg-${c.id}`} className="pv-label">Greeting</label>
                <input id={`vg-${c.id}`} value={v.greeting} onChange={(e) => set({ versions: { ...plan.versions, [c.id]: { ...v, greeting: e.target.value } } })} />
                {s.photos.length > 1 && (
                  <div className="swap-grid">
                    {s.photos.slice(0, 8).map((id) => {
                      const on = (v.photo ?? card.photos[0]) === id;
                      return <button key={id} type="button" className={on ? 'is-on' : ''} aria-pressed={on} aria-label={photoById(id).alt} onClick={() => set({ versions: { ...plan.versions, [c.id]: { ...v, photo: id === card.photos[0] ? null : id } } })}><img src={photoById(id).src} alt="" /></button>;
                    })}
                  </div>
                )}
              </div>
            )}
            <div className="row-actions"><Button size="sm" variant="ghost" icon={<UserMinus />} onClick={() => { set({ recipients: plan.recipients.filter((r) => r !== c.id) }); close(); }}>Leave {c.first} out</Button></div>
          </>
        )}
      </div>
    </div>
  );
}

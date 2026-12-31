/*
  Sharing logic (simulated). Everything here is derived from the prepared
  contact data and Rachel's own choices. Ace invents no preferences,
  relationships or memories. Personal lines only use notes she saved herself.
*/
import { CONTACTS, USER, channelsOf, contactById, type Channel, type Contact } from '../data/contacts';
import type { MsgMode, Plan, Session, Touch } from '../state/session';

export const signOff = (signature: string) => signature.trim() || `Love, ${USER.first}`;

export const sharedMessage = (signature: string) =>
  `Wishing you a warm and happy holiday season, and all the best for the year ahead.\n\n${signOff(signature)}`;

const NOTE_LINES: Record<string, string> = {
  c02: 'I hope the new job in Denver is treating you well.',
  c04: 'We think of you often and can’t wait to see you.',
  c05: 'I hope you’re feeling at home in the new house.',
  c07: 'I hope you’re all enjoying your first holidays with the baby.',
  c09: 'Still the best roommate I ever had.',
  c10: 'I hope the kids are enjoying the break from class.',
  c11: 'See you at book club in the new year.',
  c13: 'We still miss having you next door.',
};

export function personalMessage(c: Contact, signature: string) {
  const line = NOTE_LINES[c.id] ?? 'Thinking of you this season, and hoping the new year brings you lots to smile about.';
  return `Dear ${c.first},\n\n${line} Here’s a little card from all of us.\n\n${signOff(signature)}`;
}
export const usesNote = (c: Contact) => !!NOTE_LINES[c.id];

/** Channels available for someone, including an address Rachel added herself. */
export function available(plan: Plan, c: Contact): Channel[] {
  const ch = channelsOf(c);
  return plan.email[c.id] && !ch.includes('email') ? ['email', ...ch] : ch;
}

/** Ace's suggestion: the first of her channels, in her order, that the person has. */
export function assignChannels(plan: Plan, order: Channel[]) {
  const channel: Record<string, Channel | null> = {};
  CONTACTS.forEach((c) => { channel[c.id] = order.find((ch) => available(plan, c).includes(ch)) ?? null; });
  return channel;
}

/** How far her preferred channels reach, before anything opens. */
export function coverage(order: Channel[], ids: string[] = CONTACTS.map((c) => c.id)) {
  const people = ids.map(contactById);
  const on = people.filter((c) => order.some((ch) => channelsOf(c).includes(ch)));
  const elsewhere = people.filter((c) => !on.includes(c) && channelsOf(c).length > 0);
  const none = people.filter((c) => channelsOf(c).length === 0);
  return { total: people.length, on, elsewhere, none };
}

/** Channels for "use available channels": her preference first, then whatever else each person has. */
export const withFallback = (order: Channel[]): Channel[] => {
  // Someone who prefers a messaging app keeps people on messaging apps where possible, then email.
  const rest: Channel[] = order[0] === 'email' ? ['whatsapp', 'imessage'] : ['whatsapp', 'imessage', 'email'];
  return [...order, ...rest.filter((c) => !order.includes(c)), ...(['email'] as Channel[]).filter((c) => !order.includes(c) && !rest.includes(c))];
};

export function initialMessages(touch: Touch, signature: string) {
  const msg: Record<string, MsgMode> = {};
  const personal: Record<string, string> = {};
  CONTACTS.forEach((c) => {
    msg[c.id] = touch.message === 'none' ? 'none' : touch.message;
    if (touch.message === 'personal') personal[c.id] = personalMessage(c, signature);
  });
  return { msg, personal, message: sharedMessage(signature) };
}

export type Attention = { contact: Contact; kind: 'otherChannel' | 'noDetails'; text: string; suggest?: Channel };

/**
 * People who genuinely need Rachel: no way to reach them at all.
 * Channel mismatches are settled in bulk in the chat, and someone with two
 * email addresses gets the first one, which she can change in their row.
 */
export function attention(plan: Plan): Attention[] {
  const out: Attention[] = [];
  plan.recipients.filter((id) => !plan.later.includes(id)).map(contactById).forEach((c) => {
    const ch = plan.channel[c.id];
    if (ch == null) {
      const other = available(plan, c);
      if (other.length) out.push({ contact: c, kind: 'otherChannel', suggest: other[0], text: `${c.first} isn’t on the channels you chose, but is on ${other.map(name).join(' and ')}.` });
      else out.push({ contact: c, kind: 'noDetails', text: `${c.first} is only a name in your contacts, with no email or phone number.` });
    }
  });
  return out;
}

/** Non-blocking differences worth showing, such as a different channel than her first choice. */
export function differences(s: Session) {
  const first = s.share.channels[0];
  return s.plan.recipients.map(contactById).filter((c) => {
    const ch = s.plan.channel[c.id];
    return ch && first && ch !== first && !channelsOf(c).includes(first);
  }).map((c) => ({ contact: c, text: `No ${first === 'email' ? 'email address' : name(first)}, so ${name(s.plan.channel[c.id]!)} instead` }));
}

const name = (ch: Channel) => ({ email: 'Email', whatsapp: 'WhatsApp', imessage: 'Messages' })[ch];

export const emailFor = (plan: Plan, c: Contact) => plan.email[c.id] ?? c.emails[0];
export const phoneFor = (c: Contact) => c.phone ?? '';

export function messageFor(s: Session, id: string): string | null {
  const m = s.plan.msg[id] ?? 'none';
  if (m === 'none') return null;
  if (m === 'personal') return s.plan.personal[id] ?? personalMessage(contactById(id), s.approved?.signature ?? '');
  return s.plan.message;
}

export type Status = 'excluded' | 'pending' | 'planned' | 'ready' | 'sent' | 'handoff';
export function statusOf(s: Session, id: string): Status {
  const done = s.share.out[id];
  if (done && done.st !== 'ready') return done.st;  // sent or handed off can't be undone
  if (!s.plan.recipients.includes(id)) return 'excluded';
  const ch = s.plan.channel[id];
  if (!ch || s.plan.later.includes(id) || attention(s.plan).some((a) => a.contact.id === id)) return 'pending';
  const d = s.share.out[id];
  if (!d || d.ch !== ch) return 'planned';
  return d.st;
}

/** Who goes out on a channel: included, matched to it, and nothing unresolved. */
export function channelIds(s: Session, ch: Channel) {
  const att = attention(s.plan).map((a) => a.contact.id);
  const sentHere = Object.entries(s.share.out).filter(([, d]) => d.ch === ch && d.st !== 'ready').map(([id]) => id);
  const live = s.plan.recipients.filter((id) => s.plan.channel[id] === ch && !s.plan.later.includes(id) && !att.includes(id) && !sentHere.includes(id));
  return [...CONTACTS.map((c) => c.id).filter((id) => sentHere.includes(id) || live.includes(id))];
}
/** On a channel, split by what has actually happened. */
export function channelState(s: Session, ch: Channel) {
  const ids = channelIds(s, ch);
  const at = (st: string) => ids.filter((id) => s.share.out[id]?.ch === ch && s.share.out[id]?.st === st);
  const ready = at('ready'), done = [...at('sent'), ...at('handoff')];
  return { ids, ready, done, todo: ids.filter((id) => !ready.includes(id) && !done.includes(id)) };
}

export function summary(s: Session) {
  const st = CONTACTS.map((c) => ({ id: c.id, status: statusOf(s, c.id) }));
  const ids = st.filter((x) => x.status !== 'excluded' && x.status !== 'pending').map((x) => x.id);
  const of = (k: Status) => st.filter((x) => x.status === k).map((x) => x.id);
  const versions = ids.filter((id) => s.plan.versions[id]);
  const personal = ids.filter((id) => s.plan.msg[id] === 'personal');
  const shared = ids.filter((id) => s.plan.msg[id] === 'shared');
  const plain = ids.filter((id) => (s.plan.msg[id] ?? 'none') === 'none' && !s.plan.versions[id]);
  const byChannel = (ch: Channel) => channelIds(s, ch);
  return {
    total: CONTACTS.length, included: ids.length, versions, personal, shared, plain,
    sent: of('sent'), ready: of('ready'), handoff: of('handoff'), pending: of('pending'), excluded: of('excluded'), planned: of('planned'),
    email: byChannel('email'), whatsapp: byChannel('whatsapp'), imessage: byChannel('imessage'),
    attention: attention(s.plan),
  };
}

export const closeGroups = CONTACTS.filter((c) => c.group === 'Family' || c.group === 'Close friends');

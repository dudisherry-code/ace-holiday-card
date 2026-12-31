/*
  Rewriting prepared messages from one natural-language request (SIMULATED).
  Simple phrase matching and deterministic text changes that really run on
  the actual draft text. No new facts are added: only tone and length change.
*/
import { CONTACTS, contactById, type Group } from '../data/contacts';
import type { Session } from '../state/session';

export type Tone = { shorter?: boolean; longer?: boolean; warmer?: boolean; formal?: boolean; casual?: boolean; noEmoji?: boolean; holiday?: string | null };
export type RewriteReq = { tone: Tone; scope: 'all' | 'one' | 'group'; who: string | null; group: Group | null; label: string };

const HOLIDAY: [RegExp, string][] = [
  [/christmas|xmas/, 'Merry Christmas'], [/hanukk?ah|chanukah/, 'Happy Hanukkah'], [/new year/, 'Happy New Year'], [/kwanzaa/, 'Happy Kwanzaa'],
];

/** "make all messages shorter and warmer", "this one more formal", "make Leo's shorter". */
export function parseRewrite(text: string, openId: string | null): RewriteReq | null {
  const t = text.toLowerCase();
  const tone: Tone = {
    shorter: /\b(short(er)?|brief(er)?|concise|less wordy|trim)\b/.test(t),
    longer: /\b(longer|more detail|expand)\b/.test(t),
    warmer: /\b(warm(er)?|more loving|sweeter|heartfelt|more personal|affectionate)\b/.test(t),
    formal: /\b(formal|professional|polite)\b/.test(t),
    casual: /\b(casual|relaxed|less formal|friendlier|fun(nier)?|lighter)\b/.test(t),
    holiday: HOLIDAY.find(([r]) => r.test(t))?.[1] ?? null,
    noEmoji: /\b(remove|no|without|drop|delete|strip)\b.*\bemojis?\b|\bemojis?\b.*\b(remove|off)\b/.test(t),
  };
  if (!tone.shorter && !tone.longer && !tone.warmer && !tone.formal && !tone.casual && !tone.holiday && !tone.noEmoji) return null;
  const group: Group | null = /\bfamily\b/.test(t) ? 'Family' : /\bclose friends\b/.test(t) ? 'Close friends' : /\bcolleagues|work\b/.test(t) ? 'Colleagues' : /\bfriends\b/.test(t) ? 'Friends' : null;
  const named = CONTACTS.find((c) => new RegExp(`\\b${c.first.toLowerCase()}('s)?\\b`).test(t));
  const one = !!named || /\b(this one|this message|this draft|this email|this chat|just this|only this|hers|his)\b/.test(t);
  const who = named?.id ?? (one ? openId : null);
  const words = [tone.shorter && 'shorter', tone.longer && 'longer', tone.warmer && (/\bpersonal\b/.test(t) ? 'more personal' : 'warmer'), tone.formal && 'more formal', tone.casual && 'more relaxed'].filter(Boolean) as string[];
  const label = [words.length ? words.join(' and ') : '', tone.holiday ? `with “${tone.holiday}”` : '', tone.noEmoji ? 'without emojis' : ''].filter(Boolean).join(', ');
  return { tone, scope: who ? 'one' : group ? 'group' : 'all', who, group: who ? null : group, label };
}

const split = (msg: string) => {
  const paras = msg.split(/\n\n+/);
  const hello = /^(dear|dearest|hi|hello|hey)\b/i.test(paras[0]) ? paras.shift()! : null;
  let sign = paras.length > 1 ? paras.pop()! : null;
  // A sign-off at the end of a one-line message ("… this season. Love, Rachel").
  if (!sign && paras.length) {
    const m = paras[paras.length - 1].match(/^(.*?[.!?])\s+((?:love|with love|with all our love|warmly|hugs|xo|best|cheers|warm regards|love from)[^.!?]*)$/i);
    if (m) { paras[paras.length - 1] = m[1]; sign = m[2]; }
  }
  return { hello, body: paras.join('\n\n'), sign };
};

const sentences = (b: string) => b.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [b.trim()];

function shorten(body: string) {
  // Keep the most personal sentence (her own note comes first), cut to its first clause.
  const s = sentences(body).filter((x) => !/^here’s a little card/i.test(x));
  let first = s[0] ?? body;
  first = first.replace(/,? and all the best for the year ahead/i, '').replace(/,? and hoping the new year brings you lots to smile about/i, '');
  return first.replace(/\s+([.!?])$/, '$1');
}

/** Applies a tone to one message. The person's name, her own note and her sign-off stay hers. */
export function rewrite(msg: string, tone: Tone, first: string | null): string {
  let { hello, body, sign } = split(msg);
  if (tone.shorter) body = shorten(body);
  if (tone.longer && !/the year ahead/.test(body)) body = `${body} Wishing you a wonderful year ahead.`;
  if (tone.warmer) {
    if (hello && /^dear /i.test(hello) && !tone.formal) hello = hello.replace(/^dear /i, 'Dearest ');
    if (!/love from all of us/i.test(body)) body = `${body}${tone.shorter ? ' Sending love from all of us ❤️' : ' We’re sending you so much love from all of us, and we hope to see you soon ❤️'}`;
    if (sign && /^love,/i.test(sign)) sign = sign.replace(/^love,/i, 'With all our love,');
  }
  if (tone.formal) {
    if (hello) hello = hello.replace(/^(dearest|hi|hello|hey)\b/i, 'Dear');
    else if (first) hello = `Dear ${first},`;
    body = body.replace(/can’t/g, 'cannot').replace(/you’re/g, 'you are').replace(/Here’s/g, 'Here is').replace(/\s*Sending love from all of us\./, '');
    if (sign && /^(love|with all our love),/i.test(sign)) sign = sign.replace(/^(love|with all our love),/i, 'Warm regards,');
  }
  if (tone.casual) {
    if (hello) hello = hello.replace(/^(dear|dearest)\b/i, 'Hi');
    body = body.replace(/Wishing you a warm and happy holiday season/i, 'Happy holidays').replace(/Here is/g, 'Here’s');
  }
  if (tone.holiday && !body.startsWith(tone.holiday)) body = `${tone.holiday}! ${body}`;
  if (tone.noEmoji) { const strip = (x: string | null) => x && x.replace(/\s*(\p{Extended_Pictographic}|\uFE0F|\u200D)+/gu, '').replace(/ {2,}/g, ' ').replace(/(\w)$/, '$1.'); hello = strip(hello); body = strip(body) ?? ''; sign = strip(sign); }
  return [hello, body, sign].filter(Boolean).join('\n\n');
}

/** Everyone whose message can still change: included, with a message, not sent yet. */
export function editableIds(s: Session) {
  return s.plan.recipients.filter((id) => (s.plan.msg[id] ?? 'none') !== 'none' && !(s.share.out[id] && s.share.out[id].st !== 'ready'));
}

export const firstOf = (id: string) => contactById(id).first;

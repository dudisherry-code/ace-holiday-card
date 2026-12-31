/*
  Sharing, one app at a time, the way Ace shares today (Sherry, Dec 31): she picks
  the app, Ace helps write the message, she picks the personal touches (a note for
  each with their name, their name on the card) with a preview, all in the chat.
  Then "Choose people in {app}" opens the app; she picks people and sends there,
  and Ace adds each name as she sends. (Sherry, Dec 31: one place, action last.)
  Then: somewhere else too, or done.
*/
import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { CardView } from '../card/CardView';
import { Button } from '../ui/primitives';
import { APP_NAME, type Channel } from '../data/contacts';
import { useSession } from '../state/session';
import { useAce } from '../flow/ace';
import { channelState } from '../flow/messages';
import { Recap } from './blocks';
import { MessageAssist } from './TextAssist';
import { CHANNEL_ICON } from './share';

const APPS: Channel[] = ['whatsapp', 'imessage', 'email'];
const HOW: Record<Channel, string> = {
  whatsapp: 'Opens WhatsApp Web with your card and message',
  imessage: 'Opens Messages on your Mac',
  email: 'Opens a new email in Gmail',
};

export function ShareApp({ latest }: { latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const chosen = s.share.channels[0];
  if (chosen || !latest) return chosen ? <Recap rows={[['Where should it go?', APP_NAME[chosen]]]} /> : null;
  return (
    <div className="msg-ace">
      <div className="question" role="group" aria-labelledby="q-app">
        <div className="question-head"><h3 id="q-app">Where should it go?</h3><span>One app at a time</span></div>
        <div className="q-opts">
          {APPS.map((ch) => { const Icon = CHANNEL_ICON[ch]; return (
            <button key={ch} type="button" className="q-opt channel-row" onClick={() => ace.pickApp(ch)}>
              <Icon aria-hidden="true" /><span className="channel-text"><b>{APP_NAME[ch]}</b><small>{HOW[ch]}</small></span>
            </button>
          ); })}
        </div>
      </div>
    </div>
  );
}


/**
  The message that goes with the card, as Ace does it today (Sherry, Dec 31): Ace drafts, she edits,
  and opens the app. She chooses who gets it there, not in Ace.
*/
export function ShareDraft({ ch, latest }: { ch: Channel; latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const card = s.approved ?? s.card;
  const sig = (card?.signature || 'Rachel').replace(/^(love,?|with love,?)\s*/i, '');
  const idea = `Thinking of you this season. Love, ${sig}`;
  const subjectIdea = 'Happy holidays from our family';
  const [msg, setMsg] = useState(s.plan.message || '');
  const [subject, setSubject] = useState('');
  // What she chose for the last app carries over; she isn't asked twice.
  const [personal, setPersonal] = useState(s.compose.personal);
  const [names, setNames] = useState(s.compose.names);
  const app = ch === 'email' ? 'Gmail' : APP_NAME[ch];
  const Icon = CHANNEL_ICON[ch];
  const animated = s.share.format === 'video'; // the snowfall card goes as a short video
  const touchable = ch !== 'imessage' && !animated; // Messages is a Mac app, and names can't go on a video
  const used = ch === 'imessage' ? !!s.share.opened?.includes(ch) : Object.values(s.share.out).some((o) => o.ch === ch && o.st === 'sent');
  if (!latest || !card || used) {
    const touches = [s.compose.personal && 'a personal note for each', s.compose.names && 'their name on the card'].filter(Boolean).join(' and ');
    return <Recap rows={[[used ? `Shared in ${app}` : `Opened ${app}`, `${s.plan.message || 'Just the card'}${touches && ch !== 'imessage' ? ` · With ${touches}` : ''}`]]} />;
  }
  const take = (setter: (v: string) => void, v: string) => (e: React.KeyboardEvent) => { if (e.key === 'Tab' && !e.shiftKey && !(e.currentTarget as HTMLInputElement).value) { e.preventDefault(); setter(v); } };
  const body = msg.trim() || idea;
  const go = () => ace.openIn(ch, { message: msg.trim(), subject: subject.trim() || subjectIdea, personal: touchable && personal, names: touchable && names, attach: animated ? 'animated' : 'card' });
  return (
    <div className="msg-ace">
      <p>{animated ? `Your animated card goes as a short video. Here’s a message to go with it; make it yours, then choose who gets it in ${app}.` : `Here’s a message to go with your card. Make it yours, then choose who gets it in ${app}.`}</p>
      <div className="share-draft" role="group" aria-labelledby={`sd-${ch}`}>
        <div className="share-draft-head"><span id={`sd-${ch}`}><Icon aria-hidden="true" /> {ch === 'email' ? 'Email' : app} message</span></div>
        {ch === 'email' && (
          <label className="share-draft-row"><span>Subject</span>
            <span className="people-msg-box">
              <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={subjectIdea} onKeyDown={take(setSubject, subjectIdea)} />
              {!subject && <button type="button" className="people-msg-use" onClick={() => setSubject(subjectIdea)}><kbd>Tab</kbd> to use</button>}
            </span>
          </label>
        )}
        <label className="share-draft-row is-msg"><span>Message</span>
          <span className="people-msg-box">
            {/* Ace's suggestion sits inside the box. It's hers only if she takes it (Tab). */}
            <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={idea} onKeyDown={take(setMsg, idea)} />
            {!msg && <button type="button" className="people-msg-use" onClick={() => setMsg(idea)}><kbd>Tab</kbd> to use</button>}
          </span>
        </label>
        <MessageAssist value={msg} onChange={setMsg} sig={sig} />
        {touchable && (
          <div className="share-draft-touch">
            <div className="people-touch" role="group" aria-label="Personal touches">
              <label><input type="checkbox" checked={personal} onChange={(e) => setPersonal(e.target.checked)} /> A personal note for each, with their name</label>
              <label><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} /> Add their name to the card</label>
            </div>
            {(personal || names) && (
              <div className="touch-preview" aria-label="Preview for each person">
                {names && <CardView card={card} version={{ greeting: card.greeting, to: '[Name]', photo: null }} width={150} label="Card with their name" />}
                <div>
                  <small className="muted">Preview. Each person’s name is added when you send{ch === 'email' ? ', and each gets their own email' : ''}.</small>
                  {personal && <p className="touch-msg">Dear [Name],<br />{body}</p>}
                </div>
              </div>
            )}
          </div>
        )}
        {!touchable && !animated && <p className="muted share-draft-note">Messages sends the same card and message to everyone you choose. For a personal note or their name on the card, use WhatsApp or email.</p>}
        <div className="share-draft-foot">
          <span className="muted">Nothing is sent from here.</span>
          <Button variant="primary" icon={<ExternalLink />} onClick={go}>Choose people in {app}</Button>
        </div>
      </div>
    </div>
  );
}

export function ShareMore({ ch: last, latest }: { ch: Channel; latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  // Once she has moved on to the next app, these buttons are history.
  const lastMore = s.messages.map((m) => m.kind).lastIndexOf('shareMore');
  const movedOn = s.messages.slice(lastMore + 1).some((m) => m.kind === 'pickPeople' || m.kind === 'shareApp');
  const finished = s.messages.some((m) => m.kind === 'done') || movedOn;
  const left = APPS.filter((ch) => !s.share.channels.includes(ch));
  const n = channelState(s, last).done.length;
  const did = last === 'imessage' ? 'Messages opened with your card and message.' : last === 'email' ? `You emailed it to ${n} ${n === 1 ? 'person' : 'people'}.` : `You sent it to ${n} ${n === 1 ? 'chat' : 'chats'} on WhatsApp.`;
  const line = [did, latest && !finished ? 'Send it somewhere else too?' : ''].filter(Boolean).join(' ');
  if (!line) return null;
  return (
    <div className="msg-ace">
      <p>{line}</p>
      {latest && !finished && (
        <div className="row-actions">
          {left.map((ch) => { const Icon = CHANNEL_ICON[ch]; return <Button key={ch} icon={<Icon />} onClick={() => ace.pickApp(ch)}>{APP_NAME[ch]}</Button>; })}
          <Button variant="ghost" onClick={ace.finish}>That’s everyone</Button>
        </div>
      )}
    </div>
  );
}

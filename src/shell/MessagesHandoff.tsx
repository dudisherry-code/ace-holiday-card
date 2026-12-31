/*
  iMessage: a native-app handoff (proposed, simulated).
  There is no iMessage on the web, and a browser agent can't drive the
  Messages app. What a browser can really do: open Messages through an
  sms: link with the recipient filled in, copy text to the clipboard, and
  save the card to Downloads. Rachel attaches the card and sends in Messages.
  Ace never counts these as sent.
*/
import { FocusTrap } from '../ui/useModal';
import { ArrowUp, Check, Copy, Download, ExternalLink, MessageSquare, X } from 'lucide-react';
import { useState } from 'react';
import { Attached, ToField, expand, type Token } from '../pages/ToField';
import { Button } from '../ui/primitives';
import { downloadCard } from '../card/exportPng';
import { contactById, initials } from '../data/contacts';
import { channelIds, messageFor } from '../flow/messages';
import { useSession } from '../state/session';
import { useAce } from '../flow/ace';

export function MessagesHandoff() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const ids = channelIds(s, 'imessage');
  const close = () => dispatch({ type: 'patch', patch: { im: { ...s.im, stage: ids.every((id) => s.share.out[id]?.st === 'handoff') ? 'handedOff' : 'ready', prompt: null } } });
  const copy = (id: string) => {
    const text = messageFor(s, id) ?? '';
    navigator.clipboard?.writeText(text).catch(() => {});
    dispatch({ type: 'patch', patch: { im: { ...s.im, copied: id } } });
  };
  return (
    <div className="about-scrim" onMouseDown={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && !s.im.prompt && close()}>
      <FocusTrap><div className="handoff is-mac" role="dialog" aria-modal="true" aria-labelledby="ho-h">
        <div className="handoff-text">
          <h2 id="ho-h"><MessageSquare aria-hidden="true" /> Send with Messages</h2>
          <p>iMessage isn’t available in the browser, so these go through the Messages app on your Mac. For each person, I open Messages with them selected and copy their message. You paste it, attach the card and send.</p>
          <div className="row-actions">
            <Button size="sm" icon={<Download />} onClick={() => { downloadCard(s.approved!); window.dispatchEvent(new CustomEvent('ace-toast', { detail: 'Saved holiday-card.png to Downloads' })); }}>Save the card to Downloads</Button>
          </div>
          <ul className="handoff-list">
            {ids.map((id) => {
              const c = contactById(id);
              const opened = s.share.out[id]?.st === 'handoff';
              return (
                <li key={id}>
                  <span className="wa-av" aria-hidden="true">{initials(c)}</span>
                  <span className="handoff-who"><b>{c.name}</b><small>{c.phone}{s.plan.versions[id] ? ' · their own card' : ''}</small></span>
                  {messageFor(s, id) && <Button size="sm" variant="ghost" icon={s.im.copied === id ? <Check /> : <Copy />} onClick={() => copy(id)}>{s.im.copied === id ? 'Copied' : 'Copy'}</Button>}
                  {opened ? <span className="status-tag">Opened in Messages</span> : <Button size="sm" icon={<ExternalLink />} onClick={() => { copy(id); ace.openInMessages(id); }}>Open in Messages</Button>}
                </li>
              );
            })}
          </ul>
          <div className="about-foot"><Button onClick={close}>Done</Button></div>
        </div>
      </div></FocusTrap>

      {s.im.prompt && (
        // The browser's own prompt before opening another app (simulated).
        <div className="ext-prompt" role="alertdialog" aria-modal="true" aria-labelledby="ext-h" onKeyDown={(e) => e.key === 'Escape' && dispatch({ type: 'patch', patch: { im: { ...s.im, prompt: null } } })}>
          <FocusTrap><div>
            <p id="ext-h"><b>Open Messages?</b></p>
            <p className="muted">Ace wants to open this application.</p>
            <div className="row-actions">
              <Button size="sm" onClick={() => dispatch({ type: 'patch', patch: { im: { ...s.im, prompt: null } } })}>Cancel</Button>
              <Button size="sm" variant="primary" autoFocus onClick={ace.confirmOpenMessages}>Open Messages</Button>
            </div>
          </div></FocusTrap>
        </div>
      )}
    </div>
  );
}

/**
  Messages on her Mac, opened from Ace with the card and her message (simulated, proposed:
  a browser can hand a file and text to the system share sheet). She picks who gets it and
  sends it in Messages. Ace can't see Messages, so it records only that it opened.
*/
export function MessagesCompose() {
  const [s] = useSession();
  const ace = useAce();
  const [to, setTo] = useState<Token[]>([]);
  const c = s.compose;
  const video = c.attach === 'video';
  const ids = expand('imessage', to);
  return (
    <div className="about-scrim" onMouseDown={(e) => e.target === e.currentTarget && ace.cancelCompose()} onKeyDown={(e) => e.key === 'Escape' && ace.cancelCompose()}>
      <FocusTrap><div className="mac-msgs" role="dialog" aria-modal="true" aria-label="Messages, new message">
        <header className="mac-msgs-bar"><span className="mac-dots" aria-hidden="true"><i /><i /><i /></span><b>New Message</b><button type="button" className="icon-btn" aria-label="Close Messages" onClick={ace.cancelCompose}><X /></button></header>
        <ToField ch="imessage" value={to} onChange={setTo} label="To:" />
        <div className="mac-msgs-thread">
          <div className="mac-msgs-att"><Attached width={220} video={video} /></div>
        </div>
        <div className="mac-msgs-compose">
          <span className="mac-msgs-input">{c.message || <span className="muted">iMessage</span>}</span>
          <button type="button" className="mac-msgs-send" disabled={!ids.length} aria-label="Send" onClick={() => ace.sentIn('imessage', ids)}><ArrowUp /></button>
        </div>
      </div></FocusTrap>
    </div>
  );
}

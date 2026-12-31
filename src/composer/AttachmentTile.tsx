/*
  Ace's attachment tile (screenshot 05): thumbnail, file name and type.
  Several photos or a folder become a small stack, so 13 photos stay one tidy item.
  A browser tab (proposed) shows the page it came from.
*/
import { FileText, Folder, X } from 'lucide-react';
import { photoById } from '../data/photos';
import type { Attachment } from '../state/session';
import { IconButton } from '../ui/primitives';

export function AttachmentTile({ attachment, onRemove }: { attachment: Attachment; onRemove?: () => void }) {
  if (attachment.kind === 'tab') {
    return (
      <div className="attachment">
        <div className="attachment-thumbs is-tab" aria-hidden="true"><FileText /></div>
        <div className="attachment-text">
          <span className="attachment-name">{attachment.title}</span>
          <span className="attachment-meta">Open tab · read once</span>
        </div>
        {onRemove && <IconButton label={`Remove ${attachment.title}`} className="attachment-remove" onClick={onRemove}><X /></IconButton>}
      </div>
    );
  }
  const photos = attachment.photoIds.map(photoById);
  const single = attachment.kind === 'files' && photos.length === 1;
  const name = attachment.kind === 'folder' ? attachment.name : single ? photos[0].file : `${photos.length} photos`;
  const meta = attachment.kind === 'folder' ? `Folder · ${photos.length} photos` : single ? 'JPG' : 'JPG · from Downloads';

  return (
    <div className="attachment">
      <div className={`attachment-thumbs${single ? '' : ' is-stack'}`} aria-hidden="true">
        {photos.slice(0, single ? 1 : 3).map((p) => <img key={p.id} src={p.src} alt="" />)}
      </div>
      <div className="attachment-text">
        <span className="attachment-name">{attachment.kind === 'folder' && <Folder aria-hidden="true" />}{name}</span>
        <span className="attachment-meta">{meta}</span>
      </div>
      {onRemove && <IconButton label={`Remove ${name}`} className="attachment-remove" onClick={onRemove}><X /></IconButton>}
    </div>
  );
}

/*
  Browser permission prompt (proposed): Ace asks before reading another tab.
  Anchored under the toolbar like a browser prompt. One page, once.
*/
import { FocusTrap } from '../ui/useModal';
import { FileText } from 'lucide-react';
import { AceMark, Button } from '../ui/primitives';
import { useSession } from '../state/session';

export const FOLDLINE_TITLE = 'Canva · My holiday card';

export function TabPermission() {
  const [s, dispatch] = useSession();
  const origin = s.tabPermission!;
  const deny = () => dispatch({ type: 'patch', patch: { tabPermission: null } });
  const allow = () => {
    dispatch({ type: 'patch', patch: { tabPermission: null, askAce: null } });
    dispatch({ type: 'attach', attachment: { kind: 'tab', title: FOLDLINE_TITLE } });
    if (origin !== 'composer') {
      dispatch({ type: 'draft', text: 'Continue my holiday card from Canva' });
      dispatch({ type: 'send' });
    }
  };
  return (
    <div className="perm-scrim" onKeyDown={(e) => e.key === 'Escape' && deny()}>
      <FocusTrap><div className="perm" role="dialog" aria-modal="true" aria-labelledby="perm-t" aria-describedby="perm-d">
        <p className="perm-t" id="perm-t"><AceMark size={16} /> Let Ace read this tab?</p>
        <p className="perm-tab"><FileText aria-hidden="true" /> {FOLDLINE_TITLE}</p>
        <p className="perm-d" id="perm-d">Ace will read the text and images on this one page to bring your card over. It won’t change anything in Canva.</p>
        <div className="perm-actions">
          <Button onClick={deny}>Don’t allow</Button>
          <Button autoFocus variant="primary" onClick={allow}>Allow once</Button>
        </div>
      </div></FocusTrap>
    </div>
  );
}

import { useRef } from 'react';
import { useChecklistNote } from '../../../hooks/useChecklistNote';
import TvTile from '../TvTile';
import { useFitCount } from '../useFitCount';

// One Google Keep checklist (shopping list, chores…): what's still unchecked.
export default function ListTile({ noteKey, label, fitKey }) {
  const listRef = useRef(null);
  const items   = useChecklistNote(noteKey).filter((i) => !i.checked);
  const shown   = useFitCount(listRef, `${fitKey}|${items.map((i) => i.text).join('\n')}`);
  const visible = shown === null ? items : items.slice(0, shown);

  return (
    <TvTile title={label} extra={<span className="tv-muted tv-tile-count">{items.length} left</span>}>
      {items.length === 0
        ? <div className="tv-tile-empty">All done</div>
        : (
          <ul className="tv-events tv-checklist" ref={listRef}>
            {visible.map((item) => (
              <li key={item.text} className="tv-checklist-item">
                <span className="tv-checkbox" aria-hidden="true" />
                <span>{item.text}</span>
              </li>
            ))}
            {items.length > visible.length && (
              <li className="tv-events-more">+{items.length - visible.length} more</li>
            )}
          </ul>
        )}
    </TvTile>
  );
}

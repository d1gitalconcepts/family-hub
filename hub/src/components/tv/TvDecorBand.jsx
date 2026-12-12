import { useNavDecor } from '../../hooks/useNavDecor';

// The TV has no week-nav bar, so its decorations (nav style, weather,
// twilight, holiday Easter eggs) get a band of their own under the header.
// It uses the same hook as the week view, so it follows exactly the same
// rules, and only appears when the bar would be decorated. TvRotator
// re-renders it with the clock each minute, so time-of-day styles and
// holidays stay current.
export default function TvDecorBand() {
  const decor = useNavDecor();
  if (!decor.decorated) return null;
  return (
    <div className="tv-decor-band" style={decor.style}>
      {decor.layers}
    </div>
  );
}

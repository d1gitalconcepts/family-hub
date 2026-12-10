// Frame for one tile on the TV's Today screen: a title row (with optional
// extras on the right) over a body that fills the rest of the tile.
export default function TvTile({ title, extra, className = '', children }) {
  return (
    <section className={`tv-panel tv-tile ${className}`}>
      <header className="tv-tile-head">
        <h3 className="tv-panel-title">{title}</h3>
        {extra && <div className="tv-tile-extra">{extra}</div>}
      </header>
      <div className="tv-tile-body">{children}</div>
    </section>
  );
}

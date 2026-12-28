/** The connector's logo from /brand, or its first letter when there is none. */
import type { Connector } from './catalog';

export function Tile({ item }: { item: Connector }) {
  return (
    <span className="tile-icon">
      {item.icon ? (
        // biome-ignore lint/performance/noImgElement: small static svg
        <img src={`/brand/${item.icon}.svg`} alt="" />
      ) : (
        <b>{item.name.charAt(0).toUpperCase()}</b>
      )}
    </span>
  );
}

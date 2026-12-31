/* Product photos for the gift suggestions, supplied by Sherry (Dec 31), used as is. */
import type { Present } from '../data/presents';
import tiles from '../assets/presents/tiles.webp';
import plane from '../assets/presents/plane.webp';
import mega from '../assets/presents/mega.jpg';
import car from '../assets/presents/car.webp';

const SRC: Record<Present['art'], string> = { tiles, plane, mega, car };

export function GiftArt({ art, size = 120 }: { art: Present['art']; size?: number }) {
  return <img className="gift-art" src={SRC[art]} alt="" width={size} height={size} style={{ width: size, height: size, objectFit: 'contain' }} />;
}

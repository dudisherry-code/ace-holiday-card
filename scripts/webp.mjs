// Converts the approved 4K PNG backgrounds to high-quality WebP at full resolution.
import sharp from 'sharp';
for (const name of ['home-day-4k', 'home-night-4k']) {
  const src = `public/media/${name}.png`, out = `public/media/${name}.webp`;
  const info = await sharp(src).webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(out);
  console.log(out, info.width + 'x' + info.height, (info.size / 1e6).toFixed(2) + ' MB');
}

// Dev-time helper: downloads fonts and provider photos into the Flutter assets folder.
// Usage: node fetch_assets.js "D:/Pexels.txt"
// The Pexels key is read from the file you pass in at run time and is NEVER written into the app or repo.
// Fonts are open-licence (SIL OFL) from the google/fonts repository. Photo credits go to assets/credits.json.
const fs = require('fs');
const path = require('path');

const keyFile = process.argv[2];
const key = fs.readFileSync(keyFile, 'utf8').match(/PEXELS_API_KEY=(\S+)/)[1];
const assets = path.join(__dirname, '..', 'frontend', 'assets');

const fonts = [
  ['ofl/archivoblack/ArchivoBlack-Regular.ttf', 'ArchivoBlack-Regular.ttf'],
  ['ofl/spacemono/SpaceMono-Regular.ttf', 'SpaceMono-Regular.ttf'],
  ['ofl/spacemono/SpaceMono-Bold.ttf', 'SpaceMono-Bold.ttf'],
];

// slug (matches ServiceProvider.imageSlug in the backend), Pexels search query
const photos = [
  ['lotus-glow-salon', 'beauty salon interior'],
  ['zen-nail-studio', 'nail salon manicure'],
  ['henna-house', 'henna mehndi hands'],
  ['nawab-cuts', 'barbershop haircut'],
  ['bytebench', 'laptop repair technician'],
  ['phonedoc', 'smartphone repair'],
  ['needle-thread', 'tailor sewing machine'],
  ['spoke-spark', 'bicycle repair shop'],
  ['paws-parlour', 'dog grooming'],
  ['click-corner', 'photo studio camera'],
];

(async () => {
  fs.mkdirSync(path.join(assets, 'fonts'), { recursive: true });
  fs.mkdirSync(path.join(assets, 'images', 'providers'), { recursive: true });

  for (const [remote, local] of fonts) {
    const res = await fetch(`https://raw.githubusercontent.com/google/fonts/main/${remote}`);
    if (!res.ok) { console.log('FONT FAILED', remote, res.status); continue; }
    fs.writeFileSync(path.join(assets, 'fonts', local), Buffer.from(await res.arrayBuffer()));
    console.log('font ok', local);
  }

  const credits = {};
  for (const [slug, query] of photos) {
    const res = await fetch(`https://api.pexels.com/v1/search?per_page=1&orientation=landscape&query=${encodeURIComponent(query)}`, { headers: { Authorization: key } });
    if (!res.ok) { console.log('SEARCH FAILED', slug, res.status); continue; }
    const photo = (await res.json()).photos?.[0];
    if (!photo) { console.log('no result', slug); continue; }
    const img = await fetch(photo.src.large);
    const file = path.join(assets, 'images', 'providers', `${slug}.jpg`);
    fs.writeFileSync(file, Buffer.from(await img.arrayBuffer()));
    credits[slug] = { photographer: photo.photographer, url: photo.url };
    console.log('photo ok', slug, (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
  }
  fs.writeFileSync(path.join(assets, 'credits.json'), JSON.stringify(credits, null, 2));
})();

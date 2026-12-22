// Dev-time helper: downloads the display font and a couple of warm photos into the Flutter assets folder.
// Usage: node fetch_assets.js "D:/Pexels.txt"
// The Pexels key is read from the file you pass in at run time and is NEVER written into the app or repo.
// The font is open-licence (SIL OFL) from the google/fonts repository. Photo credits go to assets/credits.json.
const fs = require('fs');
const path = require('path');

const key = fs.readFileSync(process.argv[2], 'utf8').match(/PEXELS_API_KEY=(\S+)/)[1];
const assets = path.join(__dirname, '..', 'frontend', 'assets');

const fonts = [
  ['ofl/sniglet/Sniglet-Regular.ttf', 'Sniglet-Regular.ttf'],
  ['ofl/sniglet/Sniglet-ExtraBold.ttf', 'Sniglet-ExtraBold.ttf'],
];

// file name, Pexels search query
const photos = [
  ['hero.jpg', 'family cooking together kitchen'],
  ['home.jpg', 'cozy living room home'],
];

(async () => {
  fs.mkdirSync(path.join(assets, 'fonts'), { recursive: true });
  fs.mkdirSync(path.join(assets, 'images'), { recursive: true });

  for (const [remote, local] of fonts) {
    const res = await fetch(`https://raw.githubusercontent.com/google/fonts/main/${remote}`);
    if (!res.ok) { console.log('FONT FAILED', remote, res.status); continue; }
    fs.writeFileSync(path.join(assets, 'fonts', local), Buffer.from(await res.arrayBuffer()));
    console.log('font ok', local);
  }

  const credits = {};
  for (const [file, query] of photos) {
    const res = await fetch(`https://api.pexels.com/v1/search?per_page=1&orientation=landscape&query=${encodeURIComponent(query)}`, { headers: { Authorization: key } });
    if (!res.ok) { console.log('SEARCH FAILED', file, res.status); continue; }
    const photo = (await res.json()).photos?.[0];
    if (!photo) { console.log('no result', file); continue; }
    const img = await fetch(photo.src.large);
    fs.writeFileSync(path.join(assets, 'images', file), Buffer.from(await img.arrayBuffer()));
    credits[file] = { photographer: photo.photographer, url: photo.url };
    console.log('photo ok', file, (fs.statSync(path.join(assets, 'images', file)).size / 1024).toFixed(0) + ' KB');
  }
  fs.writeFileSync(path.join(assets, 'credits.json'), JSON.stringify(credits, null, 2));
})();

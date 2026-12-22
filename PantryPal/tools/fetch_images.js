// Dev-time helper: downloads a fixed set of Pexels photos into the Flutter assets folder.
// Usage: node fetch_images.js "D:/Pexels.txt"
// The API key is read from that file at run time and is NEVER written into the app or the repo,
// so it cannot leak through the APK or GitHub. Photographer credits are saved to credits.json.
const fs = require('fs');
const path = require('path');

const keyFile = process.argv[2];
const key = fs.readFileSync(keyFile, 'utf8').match(/PEXELS_API_KEY=(\S+)/)[1];
const out = path.join(__dirname, '..', 'frontend', 'assets', 'images');
fs.mkdirSync(path.join(out, 'recipes'), { recursive: true });

// [file, search query, which Pexels size to keep]
const jobs = [
  ['hero.jpg', 'fresh vegetables kitchen counter', 'large'],
  ['shopping.jpg', 'grocery shopping basket', 'large'],
  ['categories/dairy.jpg', 'milk bottle dairy', 'medium'],
  ['categories/vegetables.jpg', 'fresh vegetables', 'medium'],
  ['categories/fruits.jpg', 'fresh fruits', 'medium'],
  ['categories/bakery.jpg', 'bread bakery', 'medium'],
  ['categories/grains.jpg', 'rice grains', 'medium'],
  ['categories/meat.jpg', 'raw meat chicken', 'medium'],
  ['categories/beverages.jpg', 'juice drinks glass', 'medium'],
  ['categories/snacks.jpg', 'snacks chips', 'medium'],
  ['categories/sauces.jpg', 'sauce bottle ketchup', 'medium'],
  ['categories/spices.jpg', 'spices bowls', 'medium'],
  ['categories/pantry.jpg', 'pantry jars shelf', 'medium'],
  ['categories/other.jpg', 'groceries bag', 'medium'],
  ['recipes/veggie-omelette.jpg', 'spinach omelette', 'large'],
  ['recipes/french-toast.jpg', 'french toast', 'large'],
  ['recipes/egg-fried-rice.jpg', 'egg fried rice', 'large'],
  ['recipes/banana-yogurt-bowl.jpg', 'yogurt bowl banana', 'large'],
  ['recipes/spinach-yogurt-dip.jpg', 'spinach dip', 'large'],
  ['recipes/lemon-olive-rice.jpg', 'olive oil rice dish', 'large'],
  ['recipes/cheesy-toast.jpg', 'cheese toast', 'large'],
  ['recipes/pancakes.jpg', 'pancakes breakfast', 'large'],
  ['recipes/milk-rice-pudding.jpg', 'rice pudding', 'large'],
  ['recipes/spinach-egg-scramble.jpg', 'scrambled eggs spinach', 'large'],
];

(async () => {
  const credits = {};
  for (const [file, query, size] of jobs) {
    const res = await fetch(`https://api.pexels.com/v1/search?per_page=1&orientation=landscape&query=${encodeURIComponent(query)}`, { headers: { Authorization: key } });
    if (!res.ok) { console.log('FAILED search', file, res.status); continue; }
    const photo = (await res.json()).photos?.[0];
    if (!photo) { console.log('no result', file); continue; }
    const img = await fetch(photo.src[size]);
    fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
    fs.writeFileSync(path.join(out, file), Buffer.from(await img.arrayBuffer()));
    credits[file] = { photographer: photo.photographer, url: photo.url };
    console.log('ok', file, (fs.statSync(path.join(out, file)).size / 1024).toFixed(0) + ' KB');
  }
  fs.writeFileSync(path.join(__dirname, '..', 'frontend', 'assets', 'credits.json'), JSON.stringify(credits, null, 2));
})();

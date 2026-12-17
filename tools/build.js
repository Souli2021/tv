// Builds _site: the page, the media files, and playlist.json listing them in name order.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), out = path.join(root, '_site');
const PHOTO = ['.jpg', '.jpeg', '.png', '.webp', '.gif'], VIDEO = ['.mp4', '.webm', '.m4v'];
const hash = f => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 10);

function build() {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'media'), { recursive: true });
  for (const f of ['index.html', 'admin.html', 'sw.js']) fs.copyFileSync(path.join(root, f), path.join(out, f));

  const items = [];
  const names = fs.readdirSync(path.join(root, 'media')).filter(n => !n.startsWith('.'));
  names.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  for (const name of names) {
    const ext = path.extname(name).toLowerCase(), file = path.join(root, 'media', name);
    const type = PHOTO.includes(ext) ? 'photo' : VIDEO.includes(ext) ? 'video' : null;
    if (!type) {
      console.log(`::warning::"${name}" was skipped. Use JPG, PNG or WEBP for photos and MP4 for videos.`);
      continue;
    }
    fs.copyFileSync(file, path.join(out, 'media', name));
    items.push({ type, src: `media/${encodeURIComponent(name)}?v=${hash(file)}` });
  }

  let photoSeconds = 8;
  try { photoSeconds = Number(JSON.parse(fs.readFileSync(path.join(root, 'settings.json'), 'utf8')).photoSeconds) || 8; }
  catch (e) { console.log('::warning::settings.json could not be read, so photos stay for 8 seconds.'); }
  fs.writeFileSync(path.join(out, 'playlist.json'),
    JSON.stringify({ build: hash(path.join(root, 'index.html')), photoSeconds, items }, null, 2));
  console.log(`${items.length} file(s) in the playlist`);
}

module.exports = build;
if (require.main === module) build();

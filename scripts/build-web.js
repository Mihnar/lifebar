// Copiază fișierele site-ului într-un folder: "www" pentru aplicația Android, "_site" pentru GitHub Pages.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, process.argv[2] || 'www');
const FILES = ['index.html', 'app.js', 'config.js', 'sw.js', 'i18n', 'manifest.webmanifest', 'privacy.html', 'terms.html', 'delete-account.html', 'icons', 'vendor'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of FILES) fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true });

// Pentru aplicația Android: adaugă nucleul Capacitor, prin care pagina vorbește cu Health Connect.
if (path.basename(out) === 'www') {
  fs.copyFileSync(path.join(root, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(out, 'capacitor.js'));
  const p = path.join(out, 'index.html'), html = fs.readFileSync(p, 'utf8');
  const tag = '<script src="config.js" defer></script>';
  if (!html.includes(tag)) throw new Error('index.html: lipsește ' + tag);
  fs.writeFileSync(p, html.replace(tag, '<script src="capacitor.js" defer></script>\n' + tag));
}
console.log('Site copiat în ' + path.relative(root, out));

// ビルドした dist/index.html に JS と CSS を埋め込み、1つの HTML ファイルにする。
// サーバーなしで開けるので、iPad のファイルアプリなどにそのまま入れて使える。
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const OUT = join(DIST, 'txt2letter.html');

let html = readFileSync(join(DIST, 'index.html'), 'utf8');

html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, path) => {
  const css = readFileSync(join(DIST, path), 'utf8');
  return `<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
});

html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, path) => {
  const js = readFileSync(join(DIST, path), 'utf8');
  return `<script type="module">\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`;
});

if (/(src|href)="\.\/assets\//.test(html)) {
  throw new Error('埋め込めなかったファイルがあります: ' + OUT);
}

writeFileSync(OUT, html);
console.log(`${OUT} (${Math.round(Buffer.byteLength(html) / 1024)} kB)`);

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { minify } from 'terser';
import Obfuscator from 'javascript-obfuscator';
import { minify as htmlMin } from 'html-minifier-terser';
import CleanCSS from 'clean-css';

const SRC = 'src', OUT = 'dist';
const GUARD = true;

const guard = `
(function(){
  try{
    console.log('%cСТОП!','background:#ff1493;color:#000;font-size:30px;font-weight:bold;padding:6px 16px');
    console.log('%cНе вставляй сюда чужой код — так угоняют аккаунты. Сервер всё равно перепроверяет каждый счёт.','color:#ff4040;font-size:13px');
  }catch(e){}
  addEventListener('keydown',function(e){
    var k=(e.key||'').toUpperCase();
    if(e.key==='F12'||(e.ctrlKey&&e.shiftKey&&['I','J','C','K'].indexOf(k)>=0)||(e.ctrlKey&&k==='U')){
      e.preventDefault();e.stopPropagation();
    }
  },true);
})();
`;

const raw = await readFile(`${SRC}/game.js`, 'utf8');
const min = await minify(raw, {
  module: false, sourceMap: false,
  compress: { drop_console: true, drop_debugger: true, passes: 2 },
  mangle: true, format: { comments: false }
});
if (!min.code) throw new Error('terser failed');

const obf = Obfuscator.obfuscate((GUARD ? guard : '') + min.code, {
  target: 'browser',
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.7,
  rotateStringArray: true,
  numbersToExpressions: true,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  selfDefending: false,
  sourceMap: false
});

const css = await readFile(`${SRC}/style.css`, 'utf8');
const cssOut = new CleanCSS({ level: 2 }).minify(css);
if (cssOut.errors.length) throw new Error(cssOut.errors.join('\n'));

const js = obf.getObfuscatedCode();
const ver = createHash('sha256').update(js + cssOut.styles).digest('hex').slice(0, 8);

let html = await readFile(`${SRC}/index.html`, 'utf8');
html = html
  .replace(/game(?:\.min)?\.js(\?v=[0-9a-f]+)?/g, `game.min.js?v=${ver}`)
  .replace(/style(?:\.min)?\.css(\?v=[0-9a-f]+)?/g, `style.min.css?v=${ver}`);
html = await htmlMin(html, {
  collapseWhitespace: true, removeComments: true, removeRedundantAttributes: true,
  minifyCSS: true, minifyJS: false, keepClosingSlash: true
});

await mkdir(OUT, { recursive: true });
await writeFile(`${OUT}/game.min.js`, js, 'utf8');
await writeFile(`${OUT}/style.min.css`, cssOut.styles, 'utf8');
await writeFile(`${OUT}/index.html`, html, 'utf8');
await writeFile(`${OUT}/.nojekyll`, '', 'utf8');

console.log('ГОТОВО → dist/  версия ' + ver);
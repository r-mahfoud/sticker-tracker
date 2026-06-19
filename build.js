const fs = require('fs');
const { execSync } = require('child_process');
const babel = require('@babel/core');

// Always compile from the pristine original (first commit) to avoid double-building
const html = execSync('git show 287a4a2:index.html').toString();

const match = html.match(/<script[^>]*type="text\/babel"[^>]*>([\s\S]*?)<\/script>/);
if (!match) { console.error('No text/babel script found'); process.exit(1); }

const compiled = babel.transformSync(match[1], {
  presets: [['@babel/preset-react', { runtime: 'classic' }]],
}).code;

const escape = s => s.replace(/<\/script/gi, '<\\/script');

const reactCode    = escape(fs.readFileSync('node_modules/react/umd/react.production.min.js', 'utf8'));
const reactDomCode = escape(fs.readFileSync('node_modules/react-dom/umd/react-dom.production.min.js', 'utf8'));
const compiledCode = escape(compiled);

let out = html
  .replace(/<script crossorigin src="https:\/\/unpkg\.com\/react@18\/umd\/react\.production\.min\.js"><\/script>\n?/, '')
  .replace(/<script crossorigin src="https:\/\/unpkg\.com\/react-dom@18\/umd\/react-dom\.production\.min\.js"><\/script>\n?/, '')
  .replace(/<script src="https:\/\/unpkg\.com\/@babel\/standalone\/babel\.min\.js"><\/script>\n?/, '')
  .replace(
    /<script[^>]*type="text\/babel"[^>]*>[\s\S]*?<\/script>/,
    () => `<script>${reactCode}</script>\n  <script>${reactDomCode}</script>\n  <script>${compiledCode}</script>`
  );

fs.writeFileSync('index.html', out);
console.log('Done — index.html is now fully self-contained.');

// Rebuild the public entry from the editable CSS/JS. Pictures remain separate cacheable URLs.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const base=new URL('./',import.meta.url);
const read=file=>readFileSync(new URL(file,base),'utf8');
const source=read('index.html');
const scripts=['projects','guide','media','scenes','studio'];
const css=read('studio.css');
const app=scripts.map(f=>read(f+'.js')).join('\n;\n');
if (/<\/script/i.test(app)||/<\/style/i.test(css)) throw Error('Unsafe inline content');
const page=source
 .replace(/<style data-bundle>[\s\S]*?<\/style>|<link rel="stylesheet" href="studio.css[^"]*">/,()=>'<style data-bundle>\n'+css+'</style>')
 .replace(/<script defer src="[^"]+"><\/script>\n/g,'')
 .replace(/<script data-bundle>[\s\S]*?<\/script>\n?/,'')
 .replace('</body>',()=>'<script data-bundle>\n'+app+'\n</script>\n</body>');
if(!page.includes('<style data-bundle>')||!page.includes('<script data-bundle>'))throw Error('Unexpected page structure');
writeFileSync(new URL('index.html',base),page.replace(/^[ \t]+$/gm,''));
console.log('Built',fileURLToPath(base),Buffer.byteLength(page),'bytes');

// Rebuild the public entry from the editable CSS/JS. Pictures remain separate cacheable URLs.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const base=new URL('./',import.meta.url);
const read=file=>readFileSync(new URL(file,base),'utf8');
const source=read('index.html');
const css=read('studio.css');
// Put a working departure screen before the detailed reports in the HTML stream.
// Only the two tiny previews need to travel with the opening animation.
const media=read('media.js');
const previews=/^const artPreview=(\{.*\});$/m.exec(media);
if(!previews)throw Error('Expected generated media.js');
const {sky,train,...rest}=JSON.parse(previews[1]);
const opening='const artPreview='+JSON.stringify({sky,train})+';\n'+read('scenes.js')+'\nshowDeparture();';
const more=media.replace(previews[0],()=> 'Object.assign(artPreview,'+JSON.stringify(rest)+');');
const app=[read('projects.js'),read('guide.js'),more,read('studio.js')].join('\n;\n');
if (/<\/script/i.test(app+opening)||/<\/style/i.test(css)) throw Error('Unsafe inline content');
const page=source
 .replace(/<style data-bundle>[\s\S]*?<\/style>|<link rel="stylesheet" href="studio.css[^"]*">/,()=>'<style data-bundle>\n'+css+'</style>')
 .replace(/<script defer src="[^"]+"><\/script>\n/g,'')
 .replace(/<script data-bundle>[\s\S]*?<\/script>\n?/g,'')
 .replace('</body>',()=>'<script data-bundle>\n'+opening+'\n</script>\n</body>')
 .replace('</body>',()=>'<script data-bundle>\n'+app+'\n</script>\n</body>');
if(!page.includes('<style data-bundle>')||!page.includes('<script data-bundle>'))throw Error('Unexpected page structure');
writeFileSync(new URL('index.html',base),page.replace(/^[ \t]+$/gm,''));
console.log('Built',fileURLToPath(base),Buffer.byteLength(page),'bytes');

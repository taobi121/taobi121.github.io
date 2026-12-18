// Run in a copy of the source folder. Each block is independently paintable
// while the response streams. All larger report figures stay separate.
import {readFileSync,writeFileSync} from 'node:fs';
const base=new URL('./',import.meta.url);
const read=file=>readFileSync(new URL(file,base),'utf8');
const data=(file,mime)=>'data:image/'+mime+';base64,'+readFileSync(new URL('assets/'+file,base)).toString('base64');
const avif=name=>JSON.stringify(data(name+'.avif','avif'));
const css=read('studio.css');
const media=read('media.js');
const preview=/^const artPreview=(\{.*\});$/m.exec(media);
if(!preview)throw Error('Expected generated media.js');
const more=media.replace(preview[0],()=> 'Object.assign(artPreview,'+preview[1]+');');
const parts=[
 'const artPreview={};\n'+read('scenes.js')+'\nshowDeparture();',
 'receiveArt("train",'+avif('train')+');',
 'inPage.sky='+avif('sky')+';',
 [read('projects.js'),read('guide.js'),more,read('studio.js')].join('\n;\n'),
 'receiveArt("conductor",'+avif('conductor')+');'
];
if(parts.some(chunk=>/<\/script/i.test(chunk))||/<\/style/i.test(css))throw Error('Unsafe inline content');
const page=read('index.html')
 .replace(/<link rel="icon" href="[^"]+">/,()=>'<link rel="icon" href="'+data('mark.svg','svg+xml')+'">')
 .replace(/<script data-hero>[\s\S]*?<\/script>\n?/g,'')
 .replace(/<style data-bundle>[\s\S]*?<\/style>|<link rel="stylesheet" href="studio.css[^"]*">/,()=>'<style data-bundle>\n'+css+'</style>')
 .replace(/<script defer src="[^"]+"><\/script>\n/g,'')
 .replace(/<script data-bundle>[\s\S]*?<\/script>\n?/g,'')
 .replace('</body>',()=>parts.map(s=>'<script data-bundle>\n'+s+'\n</script>\n').join('')+'</body>')
 .replace(/^[ \t]+$/gm,'');
if(!page.includes('<style data-bundle>')||!page.includes('<script data-bundle>'))throw Error('Unexpected page structure');
writeFileSync(new URL('index.html',base),page);
console.log('Built',Buffer.byteLength(page),'bytes');

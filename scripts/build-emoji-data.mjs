// Input: https://www.unicode.org/Public/emoji/16.0/emoji-test.txt
// Unicode license: vendor/UNICODE-LICENSE.txt. No network request at runtime.
import fs from 'node:fs';import path from 'node:path';import {gzipSync} from 'node:zlib';
const input=process.argv[2];if(!input)throw Error('Usage: node scripts/build-emoji-data.mjs /path/to/emoji-test.txt');
const text=fs.readFileSync(input,'utf8');if(!text.includes('# Version: 16.0'))throw Error('Expected Unicode Emoji 16.0');
let group='';const rows=[];
for(const line of text.split('\n')){
 if(line.startsWith('# group:'))group=line.slice(9).trim();
 if(!line.includes('; fully-qualified'))continue;
 const emoji=String.fromCodePoint(...line.split(';')[0].trim().split(/\s+/).map(x=>parseInt(x,16)));
 const name=line.split('#')[1].trim().replace(/^\S+\s+E[\d.]+\s+/,'');rows.push([emoji,name,group]);
}
const packed=gzipSync(JSON.stringify(rows),{mtime:0}).toString('base64');
const dest=path.resolve('js/games/emoji-data.js');
fs.writeFileSync(dest,"// Unicode Emoji 16.0, fully-qualified sequences. See vendor/UNICODE-LICENSE.txt.\nconst packed='"+packed+"';\nexport async function loadEmoji(){const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();}\n");
fs.writeFileSync('database/game_effects_emoji.sql',"insert into dock_effects.emoji_catalog(value) select jsonb_array_elements_text('"+JSON.stringify(rows.map(r=>r[0])).replaceAll("'","''")+"'::jsonb) on conflict do nothing;\n");
console.log(rows.length+' fully-qualified native sequences; '+fs.statSync(dest).size+' byte lazy module.');

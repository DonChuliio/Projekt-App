const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Node}=require('./helpers/game-dom.cjs');
const ctx={document:{createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t)}};require('./helpers/ui-dom.cjs')(ctx);
for(const intent of ['primary','secondary','danger','success']){const b=ctx.button('Aktion',()=>{},{intent});assert.equal(b.dataset.uiIntent,intent);assert.equal(b.type,'button');}
const icon=ctx.button('Eintrag löschen',null,{iconName:'trash',iconOnly:true});assert.equal(icon.attrs['aria-label'],'Eintrag löschen');assert.equal(icon.children[0].attrs['aria-hidden'],'true');
const d=ctx.disclosure('Rute',{meta:'Zugeordnet'});assert.ok(!d.box.open);assert.equal(d.summary.children[0].textContent,'Rute');assert.equal(d.body.children.length,0);assert.equal(d.summary.children.at(-1).attrs['aria-hidden'],'true');
for(const [n,total]of [[0,0],[0,4],[2,4],[4,4]]){const p=ctx.progress('Training',n,total,'fitness');assert.equal(p.querySelectorAll('progress').length,total?1:0);assert.equal(p.querySelector('strong').textContent,`${n}/${total}`);if(total){assert.equal(p.querySelector('progress').value,n);assert.equal(p.querySelector('progress').max,total);}}
const tokens=Object.fromEntries([...fs.readFileSync('css/ui-tokens.css','utf8').matchAll(/--(ui-[\w-]+):(#\w+)/g)].map(m=>[m[1],m[2]]));
function lum(hex){const a=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
for(const [fg,bg]of [['ui-text','ui-surface'],['ui-muted','ui-surface'],['ui-on-primary','ui-primary'],['ui-on-danger','ui-danger'],['ui-on-primary','ui-success'],['ui-disabled',null],['ui-text','#1b4e37'],['ui-text','#5c3c0d'],['ui-text','#5b2225']]){const a=lum(tokens[fg]),b=lum(bg?(bg.startsWith('#')?bg:tokens[bg]):'#303236'),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);assert.ok(ratio>=4.5,`${fg}/${bg} = ${ratio}`);}
console.log('PASS: shared intents, accessible SVG controls, closed disclosures, progress zero/partial/full, all text token pairs >= WCAG AA contrast 4.5.');

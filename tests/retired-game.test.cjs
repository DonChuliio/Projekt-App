const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('js/app.js','utf8'),page=fs.readFileSync('sieve.html','utf8');
assert.doesNotMatch(html,/data-(?:tile|view)="sieve"|sieve-content/);assert.doesNotMatch(app,/initSieve|sieve-admin/);assert.doesNotMatch(fs.readFileSync('js/games/games.css','utf8'),/sieve/);assert.doesNotMatch(page,/<script|sieve-public|game=/);assert.match(page,/Spiel nicht mehr verfügbar/);assert.match(page,/href="\.\/"/);
for(const name of ['imposter','celebrity','buzzer'])assert.ok(html.includes('data-tile="'+name+'"'));
for(const name of ['sieve-admin','sieve-controller','sieve-data','sieve-public','sieve-results'])assert.equal(fs.existsSync('js/games/'+name+'.js'),false);
console.log('PASS #43: removed tile/view/bootstrap/exclusive modules/styles, static old-link notice with no API/script, remaining three games available.');

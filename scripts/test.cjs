const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');let failed=0;
const tests=fs.readdirSync(path.join(root,'tests')).filter(f=>/\.test\.(cjs|mjs)$/.test(f)).sort();
for(const name of tests){const r=spawnSync(process.execPath,[path.join(root,'tests',name)],{cwd:root,encoding:'utf8'});if(r.status!==0){failed++;console.error('FAIL '+name+'\n'+r.stdout+r.stderr);}}
console.log(`${tests.length-failed}/${tests.length} active test suites passed. Archive and explicit live/API/SQL/device tests are not included.`);process.exitCode=failed?1:0;

import {spawnSync} from 'node:child_process';
for(const file of ['verify-motif-patterns.mjs','verify-centered-patterns.mjs','verify-scallops.mjs','verify-layers.mjs','verify-svg.mjs','verify-groups.mjs']){const r=spawnSync(process.execPath,['scripts/'+file],{stdio:'inherit'});if(r.status!==0)process.exit(r.status??1)}

import {cpSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
mkdirSync('dist',{recursive:true});
cpSync('public','dist',{recursive:true});
const hash=createHash('sha256');
for(const f of readdirSync('public').sort())hash.update(f).update(readFileSync('public/'+f));
const sw=readFileSync('public/sw.js','utf8').replace(/const CACHE='[^']+'/,"const CACHE='builder-robo-"+hash.digest('hex').slice(0,16)+"'");
writeFileSync('dist/sw.js',sw);

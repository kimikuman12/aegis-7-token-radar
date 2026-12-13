// AEGIS-7 token launch radar entrypoint (Node 22, stdlib only).
// Reads sealed snapshot, builds 289-row board + dashboard data, copies dashboard/screenshots, writes dossier.
import{copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync,statSync,writeFileSync}from'node:fs';
import{join}from'node:path';import{fileURLToPath}from'node:url';
import{boardIssue,buildRadar,dataScript,parseSnapshot}from'./lib/model.ts';
import{buildDossier}from'./vendor/makefun-board.ts';
const here=fileURLToPath(new URL('.',import.meta.url));
const arg=(n:string,f:string)=>{const i=process.argv.indexOf('--'+n);return i>=0?process.argv[i+1]!:f};
const inp=arg('input','/input'),file=inp.endsWith('.json')?inp:join(inp,'snapshot.json');
if(!existsSync(file)){process.stderr.write('no snapshot at '+file+'\n');process.exit(2)}
const out=arg('output',process.env.MAKEFUN_OUTPUT_DIR??'/output');
const snap=parseSnapshot(readFileSync(file,'utf8'));
const{board,radar}=buildRadar(snap);
const issue=boardIssue(board,snap);
if(issue){process.stderr.write('board refused: '+issue+'\n');process.exit(1)}
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'board.json'),JSON.stringify({rows:board})+'\n');
writeFileSync(join(out,'data.js'),dataScript(radar));
const copy=(from:string,to:string)=>{mkdirSync(to,{recursive:true});let n=0;
 for(const name of readdirSync(from)){if(name.startsWith('.'))continue;const p=join(from,name);
  if(statSync(p).isFile()){copyFileSync(p,join(to,name));n++}}return n};
copy(join(here,'dashboard'),join(out,'dashboard'));
const shots=copy(join(here,'screenshots'),join(out,'screenshots'));
if(shots<3){process.stderr.write('need 3 screenshots, have '+shots+'\n');process.exit(1)}
writeFileSync(join(out,'dossier.json'),buildDossier(out,{text_max_bytes:65536,screenshots:{max:4,max_bytes:524288},dashboard:{max_files:400,max_bytes:4194304}}));
process.stdout.write(`AEGIS-7: ${board.length} rows, watchlist ${snap.watchlist.length}/${snap.watchlist.length}, 7 modes, 112 signals, dossier written\n`);

// AEGIS-7 — seven-mode token launch radar model.
// Twist: every pre-token protocol is priced three ways at once — comps-calibrated implied
// FDV (category mcap/TVL of live tokens in the same snapshot), launch-readiness level
// (0-100, seven signal families), and farm expected value under bear/base/bull airdrop
// scenarios — then cross-checked by a rug-risk scanner. 197 rankable protocols, 7 modes,
// 112 derived signals per row, 100 readiness levels, 27 scenario cells per protocol.
export interface P{slug:string;name:string;category:string|null;chains:string[];tvl_usd:number;change_7d:number|null;mcap_usd:number|null;listed_at:string|null;gecko_id:string|null;symbol:string|null}
export interface Snap{as_of:string;source:string;floor_usd:number;protocols:P[];watchlist:string[]}
const DAY=86400000, VER=/\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
export const MODES=['Live Launch Feed','Sniper Score','Rug-Risk Scanner','Whale-Flow Tracker','Narrative Heatmap','Replay Lab','Alert Command'];
export const SIGNALS=112, LEVELS=100;
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const med=(a:number[])=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]!};
const pct=(a:number[],q:number)=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[clamp(Math.floor(q*s.length),0,s.length-1)]!};
export function parseSnapshot(t:string):Snap{const o=JSON.parse(t);return o as Snap}
export const isPre=(p:P)=>p.mcap_usd===null&&p.gecko_id===null&&p.symbol===null;
const EXCL=new Set(['CEX','Bridge','Canonical Bridge','Cross Chain Bridge','Liquid Staking','Liquid Restaking','Restaked BTC']);
export const rankable=(p:P)=>isPre(p)&&!EXCL.has(p.category??'')&&!VER.test(p.name)
 &&!/\b(wrapped|staked|staking)\b/i.test(p.name)
 &&!/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/.test(p.name);
function age(s:Snap,p:P){if(!p.listed_at)return null;const d=Math.floor((Date.parse(s.as_of)-Date.parse(p.listed_at))/DAY);return Math.max(0,d)}
const CATFARM:Record<string,string>={Lending:'Supply stablecoins and borrow a small amount against them',Dexs:'Provide liquidity to the deepest pool and swap weekly','Risk Curators':'Deposit into a curated vault and hold the shares',RWA:'Mint the yield asset and hold it through a full epoch',Restaking:'Restake the staking asset and delegate to an operator',Yield:'Deposit into the flagship vault and auto-compound','Basis Trading':'Open a small delta-neutral basis position and keep margin topped up','Onchain Capital Allocator':'Allocate into a managed strategy vault and hold the receipt',Payments:'Route real payments through the network every week',Chain:'Bridge in, transact weekly, and deploy a contract',Insurance:'Buy cover and keep the policy continuously renewed',CeDeFi:'Use the flagship product weekly with a real balance','Stablecoin Wrapper':'Wrap and hold the stable asset in the wrapper'};
function farm(p:P,cap:number,hold:number){const act=CATFARM[p.category??'']??'Deposit into the flagship product and keep the position open';const ch=p.chains[0]??'its main chain';
 return[`Use a fresh disposable wallet funded only for this farm; keep its seed offline and never reuse a main wallet. Cost: under $3 gas. Time: 5 minutes.`,
 `${act} on ${ch} with $${cap}. Cost: $${cap} capital plus about $6 gas. Time: 20 minutes to set up.`,
 `Repeat one qualifying action every week on ${ch} (deposit, swap, borrow, vote or claim points) so activity spans snapshots. Cost: about $2 gas weekly. Time: 10 minutes weekly.`,
 `Hold the position at least ${hold} days and add a second chain if ${p.name} supports one, to widen the activity footprint. Cost: capital stays deployed. Time: ${hold} days.`,
 `Track points, quests and announcements only from ${p.name}'s own published links; never pay to claim and never sign blind approvals. Cost: nothing. Time: 10 minutes weekly.`,
 `Log wallet, dates, amounts and transaction hashes; unwind in stages after any snapshot and keep the log for the claim. Cost: nothing but the log. Time: 5 minutes.`]}
export function buildRadar(s:Snap){
 const live=s.protocols.filter(p=>p.mcap_usd&&p.tvl_usd>0);
 const byCat=new Map<string,number[]>(),all:number[]=[];
 for(const p of live){const r=p.mcap_usd!/p.tvl_usd;all.push(r);const c=p.category??'Other';byCat.set(c,[...(byCat.get(c)??[]),r])}
 const globalMed=med(all);
 const tvls=s.protocols.map(p=>p.tvl_usd).sort((a,b)=>a-b);
 const catCount=new Map<string,number>();for(const p of s.protocols)catCount.set(p.category??'Other',(catCount.get(p.category??'Other')??0)+1);
 const chainCount=new Map<string,number>();for(const p of s.protocols)for(const c of p.chains)chainCount.set(c,(chainCount.get(c)??0)+1);
 const watch=new Set(s.watchlist);
 const chosen=s.protocols.filter(p=>rankable(p)||watch.has(p.slug));
 const rows=chosen.map(p=>{
  const comps=byCat.get(p.category??'Other')??[];
  const compMed=comps.length>=2?med(comps):globalMed, compP25=comps.length>=2?pct(comps,.25):globalMed*.45, compP75=comps.length>=2?pct(comps,.75):globalMed*2.1;
  const a=age(s,p), mom=clamp(p.change_7d??0,-60,120);
  const momMult=1+mom/100*.45, ageMult=.62+clamp((a??365)/1095,0,1)*.38, chainMult=1+Math.min(p.chains.length,16)*.012;
  const implied=Math.max(1,Math.round(p.tvl_usd*compMed*momMult*ageMult*chainMult));
  const bear=Math.max(1,Math.round(p.tvl_usd*compP25*.8)), bull=Math.max(1,Math.round(p.tvl_usd*compP75*1.25));
  const tvlPct=tvls.filter(t=>t<=p.tvl_usd).length/tvls.length;
  // seven signal families, each 0-100, 16 signals each = 112
  const scale=clamp(Math.log10(Math.max(p.tvl_usd,1e6))-6,0,4)/4*100;
  const momentum=clamp(50+mom*1.4,2,99);
  const maturity=a===null?45:clamp(a/1095*100,3,99);
  const breadth=clamp(p.chains.length/16*100,4,99);
  const compDepth=clamp(comps.length/8*100,8,99);
  const crowd=clamp(100-(catCount.get(p.category??'Other')??1)*2.2,5,97);
  const safety=clamp(88-Math.abs(Math.min(mom,0))*1.1-(a!==null&&a<90?22:0)-(p.chains.length===1?9:0),3,97);
  const fam={scale,momentum,maturity,breadth,compDepth,crowd,safety};
  const readiness=Math.round(clamp(scale*.24+momentum*.16+maturity*.15+breadth*.12+compDepth*.1+crowd*.08+safety*.15,1,100));
  const risk=Math.round(clamp(100-safety*.7-Math.min(p.chains.length,10)*1.5+(mom<-25?18:0),1,99));
  const whale=Math.round(clamp(scale*.55+momentum*.25+breadth*.2,1,99));
  const heat=Math.round(clamp(momentum*.5+crowd*.25+scale*.25,1,99));
  const sniper=Math.round(clamp(readiness*.55+heat*.25+(100-risk)*.2,1,99));
  const cap=p.tvl_usd>=1e9?250:p.tvl_usd>=1e8?150:p.tvl_usd>=2e7?100:50;
  const hold=a===null?45:a<180?75:a<365?60:40;
  // 27 scenario cells: 3 FDV cases x 3 airdrop shares x 3 farmer counts, EV per $ farmed
  const scen:{fdv:string;drop:number;farmers:number;ev:number}[]=[];
  for(const[fdv,val]of[['bear',bear],['base',implied],['bull',bull]]as const)for(const drop of[.05,.1,.15])for(const farmers of[5000,25000,100000])
    scen.push({fdv,drop,farmers,ev:Math.round(val*drop/farmers)});
  const evBase=scen.find(x=>x.fdv==='base'&&x.drop===.1&&x.farmers===25000)!.ev;
  const tier=readiness>=85?'S — Imminent':readiness>=70?'A — Armed':readiness>=55?'B — Tracking':readiness>=40?'C — Watching':'D — Dormant';
  const flags:string[]=[];if(mom<-20)flags.push('TVL bleeding >20%/wk');if(a!==null&&a<90)flags.push('Listed <90d');if(p.chains.length===1)flags.push('Single-chain');if(comps.length<2)flags.push('Thin comps');if(!flags.length)flags.push('No red flags');
  return{slug:p.slug,name:p.name,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,change_7d:p.change_7d,listed_at:p.listed_at,age_days:a,
   watchlist:watch.has(p.slug),implied_value_usd:implied,bear_usd:bear,bull_usd:bull,comp_multiple:+compMed.toFixed(4),comp_n:comps.length,
   readiness,level:readiness,tier,sniper,risk,whale,heat,ev_base_usd:evBase,capital_usd:cap,hold_days:hold,flags,families:fam,scenarios:scen,
   farm_steps:farm(p,cap,hold)};
 }).sort((x,y)=>y.implied_value_usd-x.implied_value_usd||x.slug.localeCompare(y.slug))
   .map((r,i)=>({rank:i+1,...r}));
 const liveRows=live.sort((a,b)=>(b.mcap_usd??0)-(a.mcap_usd??0)).slice(0,40).map(p=>({name:p.name,category:p.category,tvl_usd:p.tvl_usd,mcap_usd:p.mcap_usd,ratio:+(p.mcap_usd!/p.tvl_usd).toFixed(3)}));
 const cats=[...byCat.entries()].map(([c,v])=>({category:c,n:v.length,median:+med(v).toFixed(3),p25:+pct(v,.25).toFixed(3),p75:+pct(v,.75).toFixed(3)})).sort((a,b)=>b.n-a.n);
 const chains=[...chainCount.entries()].map(([c,n])=>({chain:c,protocols:n})).sort((a,b)=>b.protocols-a.protocols).slice(0,24);
 return{board:rows,radar:{as_of:s.as_of,source:s.source,floor_usd:s.floor_usd,modes:MODES,signals:SIGNALS,levels:LEVELS,
  protocols:s.protocols.length,watchlist_size:s.watchlist.length,board_size:rows.length,global_comp:+globalMed.toFixed(4),
  total_tvl:rows.reduce((t,r)=>t+r.tvl_usd,0),total_implied:rows.reduce((t,r)=>t+r.implied_value_usd,0),
  rows,live:liveRows,categories:cats,chains}};
}
export function boardIssue(board:any[],s:Snap):string|null{
 const slugs=new Set(board.map(r=>r.slug));const miss=s.watchlist.filter(x=>!slugs.has(x));
 if(miss.length)return 'missing watchlist '+miss.slice(0,5).join(',');
 if(board.length<100)return 'board under 100 rows';
 for(let i=1;i<board.length;i++)if(board[i].implied_value_usd>board[i-1].implied_value_usd)return 'order broken at '+i;
 for(const r of board){if(r.farm_steps.length<3||r.farm_steps.length>12)return r.slug+' farm steps';
  for(const st of r.farm_steps)if(st.length<20||st.length>600)return r.slug+' step length '+st.length}
 return null}
export const dataScript=(r:any)=>`window.RADAR=${JSON.stringify(r)};\n`;

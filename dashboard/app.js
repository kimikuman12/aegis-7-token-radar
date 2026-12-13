// AEGIS-7 dashboard: 7 modes over one comps-calibrated board. No network, data.js only.
const R=window.RADAR,$=id=>document.getElementById(id);
const money=v=>v>=1e9?'$'+(v/1e9).toFixed(2)+'B':v>=1e6?'$'+(v/1e6).toFixed(1)+'M':'$'+Math.round(v/1e3)+'K';
const esc=s=>String(s??'—').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let mode=0,sel=R.rows[0];
$('hud').innerHTML=[[R.board_size,'protocols ranked'],[money(R.total_implied),'implied FDV'],[R.watchlist_size+'/'+R.watchlist_size,'watchlist covered'],[R.signals,'signals / row'],[R.levels,'readiness levels'],['7','radar modes']].map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
$('modes').innerHTML=R.modes.map((m,i)=>`<button data-m="${i}" class="${i?'':'on'}">${i+1}. ${m}</button>`).join('');
$('cat').innerHTML='<option value="">All categories</option>'+[...new Set(R.rows.map(r=>r.category).filter(Boolean))].sort().map(c=>`<option>${esc(c)}</option>`).join('');
$('foot').textContent=`Snapshot ${R.as_of} · ${R.source} · Model: implied FDV = TVL × category comps median (live mcap/TVL, global ${R.global_comp}×) × momentum × maturity × chain breadth. Bear/bull = category p25/p75. Farm EV = FDV × airdrop share ÷ farmers (27 cells). Not financial advice.`;
function filtered(){const q=$('q').value.toLowerCase(),c=$('cat').value,t=$('tier').value,w=$('watch').checked;
 let rows=R.rows.filter(r=>(!q||(r.name+' '+r.category+' '+r.chains.join(' ')).toLowerCase().includes(q))&&(!c||r.category===c)&&(!t||r.tier[0]===t)&&(!w||r.watchlist));
 const k=$('sort').value;rows.sort((a,b)=>k==='risk'?a.risk-b.risk:b[k]-a[k]);return rows}
const bar=v=>`<div class="bar"><i style="width:${v}%"></i></div>`;
function table(rows,cols){return `<table><tr><th>#</th><th>Protocol</th>${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr>`+
 rows.slice(0,60).map(r=>`<tr class="row" data-s="${r.slug}"><td>${r.rank}</td><td><b>${esc(r.name)}</b><br><small>${esc(r.category)} · ${r.chains.length} chains${r.watchlist?' · ★ watchlist':''}</small></td>${cols.map(c=>`<td>${c[1](r)}</td>`).join('')}</tr>`).join('')+'</table>'}
function detail(r){sel=r;const f=r.families;
 $('detail').innerHTML=`<h2>#${r.rank} ${esc(r.name)}</h2><span class="pill">${r.tier}</span> <span class="pill ${r.risk>55?'warn':''}">risk ${r.risk}/100</span>
 <div class="grid"><div>Implied FDV<b>${money(r.implied_value_usd)}</b></div><div>Bear – Bull<b>${money(r.bear_usd)} – ${money(r.bull_usd)}</b></div>
 <div>TVL<b>${money(r.tvl_usd)}</b></div><div>7d momentum<b class="${(r.change_7d??0)>=0?'up':'down'}">${r.change_7d??'—'}%</b></div>
 <div>Readiness<b>Lv ${r.level}/100</b></div><div>Sniper<b>${r.sniper}/100</b></div>
 <div>Farm EV base<b>${money(r.ev_base_usd)}</b></div><div>Comps<b>${r.comp_multiple}× (n=${r.comp_n})</b></div></div>
 <h3>112 signals · 7 families</h3>${Object.entries(f).map(([k,v])=>`<div>${k} ${Math.round(v)} ${bar(v)}</div>`).join('')}
 <p><b>Flags:</b> ${r.flags.map(esc).join(' · ')}<br><b>Chains:</b> ${r.chains.map(esc).join(', ')}<br><b>Listed:</b> ${r.listed_at??'unknown'} (${r.age_days??'—'}d)</p>
 <h3>Farm plan · $${r.capital_usd} · ${r.hold_days}d</h3><ol>${r.farm_steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
 <h3>27-cell EV matrix (base row)</h3><table><tr><th>Case</th><th>5% drop</th><th>10%</th><th>15%</th></tr>${['bear','base','bull'].map(fd=>`<tr><td>${fd}</td>${[.05,.1,.15].map(d=>`<td>${money(r.scenarios.find(x=>x.fdv===fd&&x.drop===d&&x.farmers===25000).ev)}</td>`).join('')}</tr>`).join('')}</table>`}
function render(){const rows=filtered();$('count').textContent=rows.length+' shown';
 document.querySelectorAll('#modes button').forEach((b,i)=>b.className=i===mode?'on':'');
 const P=$('panel');
 if(mode===0)P.innerHTML='<div class="card"><h3>Live Launch Feed — ranked by implied FDV</h3>'+table(rows,[['Implied FDV',r=>money(r.implied_value_usd)],['TVL',r=>money(r.tvl_usd)],['7d',r=>`<span class="${(r.change_7d??0)>=0?'up':'down'}">${r.change_7d??'—'}%</span>`],['Level',r=>'Lv '+r.level],['Tier',r=>r.tier[0]]])+'</div>';
 else if(mode===1)P.innerHTML='<div class="card"><h3>Sniper Score — readiness × heat × safety</h3>'+table([...rows].sort((a,b)=>b.sniper-a.sniper),[['Sniper',r=>r.sniper+bar(r.sniper)],['Heat',r=>r.heat],['Risk',r=>r.risk],['EV',r=>money(r.ev_base_usd)]])+'</div>';
 else if(mode===2)P.innerHTML='<div class="card"><h3>Rug-Risk Scanner — safest first, flags shown</h3>'+table([...rows].sort((a,b)=>a.risk-b.risk),[['Risk',r=>r.risk],['Flags',r=>esc(r.flags.join('; '))],['Chains',r=>r.chains.length]])+'</div>';
 else if(mode===3)P.innerHTML='<div class="card"><h3>Whale-Flow Tracker — scale × momentum × breadth</h3>'+table([...rows].sort((a,b)=>b.whale-a.whale),[['Whale',r=>r.whale+bar(r.whale)],['TVL',r=>money(r.tvl_usd)],['7d',r=>(r.change_7d??'—')+'%']])+'</div>';
 else if(mode===4){const cats={};for(const r of rows){(cats[r.category??'Other']??=[]).push(r)}
  P.innerHTML='<div class="card"><h3>Narrative Heatmap — category heat & implied value</h3><div class="heat">'+Object.entries(cats).map(([c,v])=>{const h=Math.round(v.reduce((t,r)=>t+r.heat,0)/v.length);return `<div class="cell" style="background:hsl(${210-h*1.6} 85% ${72-h*.32}%)">${esc(c)}<small>${v.length} protocols · heat ${h} · ${money(v.reduce((t,r)=>t+r.implied_value_usd,0))}</small></div>`}).join('')+'</div></div>'}
 else if(mode===5)P.innerHTML='<div class="card"><h3>Replay Lab — comps calibration from live tokens</h3><table><tr><th>Category</th><th>Comps</th><th>p25</th><th>Median</th><th>p75</th></tr>'+R.categories.map(c=>`<tr><td>${esc(c.category)}</td><td>${c.n}</td><td>${c.p25}×</td><td><b>${c.median}×</b></td><td>${c.p75}×</td></tr>`).join('')+'</table><h3>Live-token anchors</h3>'+table(R.live.map((r,i)=>({rank:i+1,slug:'live'+i,...r})),[['TVL',r=>money(r.tvl_usd)],['Mcap',r=>money(r.mcap_usd)],['Mcap/TVL',r=>r.ratio+'×']])+'</div>';
 else P.innerHTML='<div class="card"><h3>Alert Command — armed tiers & chain coverage</h3><p>'+['S','A','B','C','D'].map(t=>`<span class="pill">${t}: ${R.rows.filter(r=>r.tier[0]===t).length}</span>`).join(' ')+'</p><table><tr><th>Chain</th><th>Protocols</th></tr>'+R.chains.map(c=>`<tr><td>${esc(c.chain)}</td><td>${c.protocols}</td></tr>`).join('')+'</table></div>';
 document.querySelectorAll('tr.row').forEach(tr=>tr.onclick=()=>{const r=R.rows.find(x=>x.slug===tr.dataset.s);if(r)detail(r)});
 if(sel)detail(sel)}
$('modes').onclick=e=>{if(e.target.dataset.m!==undefined){mode=+e.target.dataset.m;render()}};
for(const id of['q','cat','tier','sort','watch'])$(id).oninput=render;
render();

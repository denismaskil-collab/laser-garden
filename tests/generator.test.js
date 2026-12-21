const LG=require("../js/engine.js");
function solvable(rows){const g=rows.map(r=>r.split(""));const rot=[];g.forEach((r,y)=>r.forEach((c,x)=>{if(c==="/"||c===LG.BS)rot.push([x,y])}));
 let total=0;g.forEach(r=>r.forEach(c=>{if(c==="o")total++}));
 for(let m=0;m<(1<<rot.length);m++){rot.forEach(([x,y],i)=>{g[y][x]=(m>>i)&1?LG.BS:"/"});if(LG.trace(g).lit.size===total)return true}return false}
let bad=0,fb=0,t0=Date.now(),worst=0;
for(let n=0;n<120;n++){const t=Date.now();const lv=LG.generate(LG.hashStr("inf-"+n),LG.levelParams(n));worst=Math.max(worst,Date.now()-t);
 if(lv.fallback)fb++;if(!solvable(lv.rows))bad++;
 const s=lv.sol.map(r=>r.split(""));let tot=0;s.forEach(r=>r.forEach(c=>{if(c==="o")tot++}));if(LG.trace(s).lit.size!==tot)bad++;
 const g=lv.rows.map(r=>r.split(""));if(LG.trace(g).lit.size===tot)bad++;}
for(let d=1;d<=31;d++){const ds="2027-01-"+String(d).padStart(2,"0");const di=LG.dailyInfo(ds);const lv=LG.generate(di.seed,di.params);if(!solvable(lv.rows))bad++;
 const again=LG.generate(di.seed,di.params);if(again.rows.join()!==lv.rows.join())bad++}
console.log(JSON.stringify({bad,fallbacks:fb,worstMs:worst,totalMs:Date.now()-t0}));
process.exit(bad?1:0);

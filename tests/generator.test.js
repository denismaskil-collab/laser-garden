const LG=require("../js/engine.js");
function solvable(lv){const m=LG.modelOf(lv);const s=LG.solveInfo(m);return !!s}
let bad=0,fb=0,worst=0,feat={colors:0,filters:0,portals:0,multi:0},t0=Date.now();
for(let n=0;n<70;n++){const t=Date.now();const lv=LG.generate(LG.hashStr("inf-"+n),LG.levelParams(n));worst=Math.max(worst,Date.now()-t);
 if(lv.fallback)fb++;if(!solvable(lv))bad++;
 const sm=LG.modelOf(lv,lv.sol),tot=LG.countCrystals(sm.g);if(LG.trace(sm).lit.size!==tot)bad++;
 if(LG.trace(LG.modelOf(lv)).lit.size===tot)bad++;
 const flat=lv.rows.join("");if(lv.em.some(e=>e[3]!==7))feat.colors++;if(/[RGB]/.test(flat))feat.filters++;if(/[1-4]/.test(flat))feat.portals++;if(lv.em.length>1)feat.multi++;
 const enc=LG.encodeLevel(lv),dec=LG.decodeLevel(enc);if(!dec||dec.rows.join()!==lv.rows.join()||dec.par!==lv.par)bad++}
for(let d=1;d<=14;d++){const ds="2027-01-"+String(d).padStart(2,"0"),di=LG.dailyInfo(ds),lv=LG.generate(di.seed,di.params);if(!solvable(lv))bad++;if(LG.generate(di.seed,di.params).rows.join()!==lv.rows.join())bad++}
for(let k=0;k<12;k++){const lv=LG.generate(LG.hashStr("chaos-"+k),LG.chaosParams(k));if(!solvable(lv))bad++}
console.log(JSON.stringify({bad,fallbacks:fb,worstMs:worst,totalMs:Date.now()-t0,feat}));process.exit(bad?1:0);

const LG=require("../js/engine.js");
function solvable(lv){const m=LG.modelOf(lv);const s=LG.solveInfo(m);return !!s}
let bad=0,fb=0,worst=0,feat={colors:0,filters:0,portals:0,multi:0,prism:0,oneway:0,timed:0},t0=Date.now();
for(let n=0;n<70;n++){const t=Date.now();const lv=LG.generate(LG.hashStr("inf-"+n),LG.levelParams(n));worst=Math.max(worst,Date.now()-t);
 if(lv.fallback)fb++;if(!solvable(lv))bad++;
 const sm=LG.modelOf(lv,lv.sol),tot=LG.countCrystals(sm.g);if(LG.trace(sm).lit.size!==tot)bad++;
 if(LG.trace(LG.modelOf(lv)).lit.size===tot)bad++;
 const flat=lv.rows.join("");if(lv.em.some(e=>e[3]!==7))feat.colors++;if(/[RGB]/.test(flat))feat.filters++;if(/[1-4]/.test(flat))feat.portals++;if(lv.em.length>1)feat.multi++;if(/P/.test(flat))feat.prism++;if(/[wx]/.test(flat))feat.oneway++;if(/T/.test(flat))feat.timed++;
 const enc=LG.encodeLevel(lv),dec=LG.decodeLevel(enc);if(!dec||dec.rows.join()!==lv.rows.join()||dec.par!==lv.par)bad++}
for(let d=1;d<=14;d++){const ds="2027-01-"+String(d).padStart(2,"0"),di=LG.dailyInfo(ds),lv=LG.generate(di.seed,di.params);if(!solvable(lv))bad++;if(LG.generate(di.seed,di.params).rows.join()!==lv.rows.join())bad++}
for(let k=0;k<12;k++){const lm=LG.generate(LG.hashStr('master-'+k),LG.masterParams(k));if(!solvable(lm))bad++;if(/T/.test(lm.rows.join('')))bad++}
for(let c=0;c<4;c++)for(let i=0;i<LG.chapterLevels(c);i++){const le=LG.generate(LG.hashStr('event-2026-12-'+c+'-'+i),LG.eventParams(c,i));if(!solvable(le))bad++}
if(LG.monthKey('2026-12-22')!=='2026-12'||LG.daysInMonth('2026-02-10')!==28||LG.daysInMonth('2028-02-10')!==29||LG.chapterOf('2026-12-07')!==0||LG.chapterOf('2026-12-08')!==1||LG.chapterOf('2026-12-22')!==3||LG.chapterOf('2026-12-31')!==3||LG.eventName('2026-12-01')!=='Новогодний сад'||LG.eventName('2026-07-01')!=='Летний сад')bad++;
if(LG.weekKey('2026-12-22')!=='2026-W52'||LG.weekKey('2027-01-01')!=='2026-W53'||LG.seasonOf('2026-12-22')!=='winter'||LG.seasonOf('2026-07-01')!=='summer')bad++;
for(let k=0;k<12;k++){const lv=LG.generate(LG.hashStr("chaos-"+k),LG.chaosParams(k));if(!solvable(lv))bad++}
{const tl2=LG.tutorialLevel(1);if(!solvable(tl2)||tl2.par!==2||LG.trace(LG.modelOf(tl2)).lit.size!==0)bad++;const tl=LG.tutorialLevel(0);if(!solvable(tl)||tl.par!==2||LG.trace(LG.modelOf(tl)).lit.size!==0)bad++}
console.log(JSON.stringify({bad,fallbacks:fb,worstMs:worst,totalMs:Date.now()-t0,feat}));process.exit(bad?1:0);

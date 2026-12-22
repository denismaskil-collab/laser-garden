const fs=require("fs"),path=require("path");
const mkctx=()=>new Proxy({},{get:(t,k)=>(k==="createRadialGradient"||k==="createLinearGradient")?()=>({addColorStop(){}}):(()=>{}),set:()=>true});
const els={};
function mk(id){const o={id,hidden:false,style:{},dataset:{},children:[0,1,2].map(()=>({classList:{add(){},remove(){}},offsetWidth:0})),firstChild:{textContent:""},offsetHeight:60,textContent:"",innerHTML:"",disabled:false,classList:{toggle(){},add(){},remove(){}},addEventListener(){},getContext:()=>mkctx(),toBlob(cb){cb(null)},width:1,height:1};return o}
const el=id=>els[id]||(els[id]=mk(id));
global.window=global;global.document={addEventListener(){},hidden:false,getElementById:el,documentElement:{style:{setProperty(){}}},body:{appendChild(){}},createElement:()=>mk("x"),querySelectorAll:()=>[]};
global.innerWidth=400;global.innerHeight=800;global.devicePixelRatio=2;
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}};
global.addEventListener=()=>{};global.navigator={userAgent:"x",maxTouchPoints:0,platform:"x"};global.location={protocol:"file:",href:"file:///x/index.html",hash:""};global.history={replaceState(){}};
let q=[];global.requestAnimationFrame=f=>{q.push(f)};global.setInterval=()=>0;global.setTimeout=(f)=>{f();return 0};global.clearTimeout=()=>{};
global.getComputedStyle=()=>({paddingBottom:'0px'});global.confirm=()=>true;global.performance={now:()=>0};
for(const f of ["engine","audio","meta","app"])eval.call(null,fs.readFileSync(path.join(__dirname,"..","js",f+".js"),"utf8"));
const L=__LG,out={};
const frame=(n=3)=>{for(let i=0;i<n;i++){const f=q.shift();if(f)f(16*(i+1))}};
frame();
function charge(){for(let i=0;i<12&&!L.cur().over;i++)L.updateCharge(0.3)}
function solve(){const c=L.cur();for(let y=0;y<9;y++)for(let x=0;x<7;x++){const ch=c.m.g[y][x];if((ch==="/"||ch==="\\")&&c.lv.sol[y][x]!==ch)L.flip(x,y,false)}}
L.openLevel("inf",0);const c0=L.cur();const tut0=[c0.tutorial,c0.lit.size,c0.lv.par,c0.total];
const first=[];for(let y=0;y<9;y++)for(let x=0;x<7;x++){if(c0.m.g[y][x]==="\\")first.push([x,y])}
L.flip(first[1][0],first[1][1],false);const afterOne=[c0.lit.size,c0.over];L.flip(first[0][0],first[0][1],false);
out.tutorial=[tut0,afterOne,c0.over,c0.stars,L.S().tut];
L.openLevel("inf",1);const c1=L.cur();const mir=[];for(let y=0;y<9;y++)for(let x=0;x<7;x++){if(c1.m.g[y][x]==="\\")mir.push([x,y])}
const t1=[c1.tutorial,c1.lit.size,c1.lv.par];L.flip(mir[1][0],mir[1][1],false);const t1a=[c1.lit.size,c1.over];L.flip(mir[0][0],mir[0][1],false);
out.tutorial2=[t1,t1a,c1.over,c1.stars,L.S().tut2,L.S().seen.color];
const res=[];
for(const n of [0,3,9,15,22,30]){L.openLevel("inf",n);frame(2);solve();charge();frame(2);res.push([n,L.cur().over,L.cur().stars])}
out.inf=res;
L.openLevel("daily","2027-01-05");L.doHint();solve();charge();out.daily=[L.cur().over,L.cur().stars,L.S().streak.count];
L.startChaos();for(let i=0;i<3;i++){solve();charge();frame(1)}out.chaos=[L.chaos().score,L.cur().kind];L.endChaos();out.chaosEnd=[L.chaos().done,L.S().chaosBest];
L.openEditor();L.selTool("emit");L.editTap(0,3);L.selTool("mir");L.editTap(3,3);L.selTool("crys");L.editTap(3,1);frame(2);
out.edLit=L.cur().lit.size;L.publish();out.pub=[L.S().published,String(els.pLink&&els.pLink.textContent).length>20];
const url=els.pLink.textContent;location.hash="#"+url.split("#")[1];out.deep=L.handleHash();out.custom=[L.cur().kind,L.cur().lv.par];solve();out.customWin=L.cur().over;
const card=L.renderCard();out.card=!!card;
L.openLevel("inf",2);location.hash="#l=5&m=9";L.handleHash();out.chal=L.cur().challenge;
out.ach=Object.keys(L.S().achv);
// timed crystals present & need charge
L.openLevel("inf",15);const hasT=/T/.test(L.cur().lv.rows.join(""));solve();const beforeCharge=L.cur().over;charge();out.timed=[hasT,beforeCharge,L.cur().over];
// master
L.openLevel("master",0);solve();out.master=[L.cur().over,L.S().master.level];
let failed=false;for(let k=1;k<8&&!failed;k++){L.openLevel("master",k);const c=L.cur();let pick=null;for(let y=0;y<9&&!pick;y++)for(let x=0;x<7;x++){const ch=c.m.g[y][x];if((ch==="/"||ch==="\\")&&c.lv.sol[y][x]===ch){pick=[x,y];break}}
 if(!pick)continue;for(let i=0;i<c.budget&&!c.over;i++)L.flip(pick[0],pick[1],false);if(c.failed)failed=true}
out.masterFail=failed;
// event: месячный сезон
L.setNow(new Date(2026,11,10,12));out.evLock=[L.openLevel("event",20),L.cur()&&L.cur().kind];
L.setNow(new Date(2026,11,28,12));
for(let c=0;c<4;c++)for(let i=0;i<[5,5,5,6][c];i++){L.openLevel("event",c*10+i);solve();charge()}
{const S=L.S(),st=S.event["2026-12"];out.event=[Object.keys(S.unlock),st.map(a=>a.length).join(),Object.keys(S.eventRew).join(),Object.values(S.eventRew).map(r=>r.gold).join(),!!S.badges["2026-12"],els.eventSub.textContent.length>0]}
els.hBack.onclick&&L.cur()&&els.hBack.onclick();frame(2);L.openEvent();
{const hits=window.__gardenHits.filter(q=>q.k==="e");out.evGarden=[hits.length];if(hits[0]){L.gardenTap({clientX:hits[0].x/2,clientY:hits[0].y/2});out.evGarden.push(els.toast.firstChild.textContent.slice(0,40))}}
L.setNow(null);
// streak freeze
(function(){const d=new Date(),p=n=>String(n).padStart(2,"0"),f=x=>x.getFullYear()+"-"+p(x.getMonth()+1)+"-"+p(x.getDate());const t0=f(d);const d2=new Date(d);d2.setDate(d2.getDate()-2);const S=L.S();delete S.daily[t0];S.streak={count:5,last:f(d2),best:5};S.freezes=1;
 L.openLevel("daily",t0);solve();charge();out.freeze=[S.freezes,S.streak.count,S.freezeUsed]})();
// garden / rank / editor T
L.gardenTap({clientX:100,clientY:700});
global.fetch=async()=>({ok:true,json:async()=>({top:[{rank:1,nick:"<b>x</b>",moves:5,stars:3}],total:1,me:null,friends:[]})});
window.LG_CONFIG={API_URL:"http://x"};L.S().nick="";L.openRank();L.S().nick="Ден";L.openRank();
L.openEditor();L.selTool("crys");L.editTap(2,2);L.editTap(2,2);L.selTool("prism");L.editTap(3,3);L.selTool("oneway");L.editTap(4,4);
out.editorNew=[L.cur().m.g[2][2],L.cur().m.g[3][3],L.cur().m.g[4][4]];
out.ach2=Object.keys(L.S().achv);
{const d=new Date(),p=n=>String(n).padStart(2,"0"),t0=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());const S=L.S();
 if(L.cur())els.hBack.onclick();S.daily[t0]={stars:2,moves:5,par:4};els.hBack.onclick&&els.hBack.onclick();
 const r1=L.openLevel("daily",t0);out.dailyLock=[r1,L.cur()===null,/\d\d:\d\d:\d\d/.test(els.dailySub.textContent),els.dailySub.textContent.slice(0,6)];
 const r2=L.openLevel("daily","2020-01-01");out.dailyOld=[r2!==false,L.cur()&&L.cur().kind];els.hBack.onclick();
 delete S.daily[t0];}
{const S=L.S();S.chaosBest=2;L.startChaos();for(let i=0;i<3;i++){solve();charge();frame(1)}const live=S.chaosBest;L.cur().over=false;els.hBack.onclick();
 L.startChaos();for(let i=0;i<5;i++){solve();charge();frame(1)}els.hBack.onclick();out.chaosRec=[live,S.chaosBest,L.cur()===null]}
{els.hBack.onclick();frame(3);const hits=window.__gardenHits.slice(),hi=hits.find(p=>p.k==="i"&&p.n>=2),hd=hits.find(p=>p.k==="d");const res=[];
 for(const p of [hi,hd]){els.hBack.onclick&&L.cur()&&els.hBack.onclick();frame(2);if(p.k==="i")L.S().inf.stars[p.n]=2;else L.S().daily[p.d].stars=2;frame(2);const live=window.__gardenHits.find(q=>q.k===p.k&&q.n===p.n);L.gardenTap({clientX:live.x/2,clientY:live.y/2});els.toast.firstChild.onclick();const c=L.cur();res.push([p.k,c&&c.kind,c&&(p.k==="d"?c.arg===p.d:c.arg===p.n)]);solve();charge();const fin=[els.wNext.textContent,els.wMenu.hidden,els.wNext.hidden];els.wNext.onclick();res.push([fin,L.cur()===null])}
 out.gardenReplay=res;
 {const S=L.S();S.inf.stars[hi.n]=3;els.hBack.onclick&&L.cur()&&els.hBack.onclick();frame(2);const lv3=window.__gardenHits.find(q=>q.k==="i"&&q.n===hi.n);L.gardenTap({clientX:lv3.x/2,clientY:lv3.y/2});out.threeStar=[els.toast.firstChild.textContent.includes("перепройти"),els.toast.firstChild.textContent.includes("⭐⭐⭐")]}}
L.openLevel("inf",2);const sh0=LGAudio.tierShift();L.openLevel("inf",30);const sh30=LGAudio.tierShift();L.openLevel("event",1);const shEv=LGAudio.tierShift();L.openLevel("master",12);const shM=LGAudio.tierShift();
out.tiers=[sh0,sh30,shEv,shM];
{const S=L.S();S.theme="neon";S.newThemes=[];S.offer=null;S.inf.stars={100:3,101:3,102:3,103:3,104:2};L.openLevel("inf",5);solve();charge();
 out.offer=[S.newThemes.join(),S.offer,els.thOn&&typeof els.thOn.onclick];if(els.thOn&&els.thOn.onclick)els.thOn.onclick();out.themeOn=[S.theme,S.newThemes.length];}location.hash="#daily";L.handleHash();out.dailyHash=L.cur().kind;location.hash="#chaos";L.handleHash();out.chaosHash=L.cur().kind;
frame(3);console.log(JSON.stringify(out));

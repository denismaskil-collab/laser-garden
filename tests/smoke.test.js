const fs=require("fs"),path=require("path");
const mkctx=()=>new Proxy({},{get:(t,k)=>k==="createRadialGradient"?()=>({addColorStop(){}}):(()=>{}),set:()=>true});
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
function solve(){const c=L.cur();for(let y=0;y<9;y++)for(let x=0;x<7;x++){const ch=c.m.g[y][x];if((ch==="/"||ch==="\\")&&c.lv.sol[y][x]!==ch)L.flip(x,y,false)}}
const res=[];
for(const n of [0,3,9,15,30]){L.openLevel("inf",n);frame(2);solve();frame(2);res.push([n,L.cur().over,L.cur().stars])}
out.inf=res;
L.openLevel("daily","2027-01-05");L.doHint();solve();out.daily=[L.cur().over,L.cur().stars,L.S().streak.count];
L.startChaos();for(let i=0;i<3;i++){solve();frame(1)}out.chaos=[L.chaos().score,L.cur().kind];L.endChaos();out.chaosEnd=[L.chaos().done,L.S().chaosBest];
L.openEditor();L.selTool("emit");L.editTap(0,3);L.selTool("mir");L.editTap(3,3);L.selTool("crys");L.editTap(3,1);frame(2);
out.edLit=L.cur().lit.size;L.publish();out.pub=[L.S().published,String(els.pLink&&els.pLink.textContent).length>20];
const url=els.pLink.textContent;location.hash="#"+url.split("#")[1];out.deep=L.handleHash();out.custom=[L.cur().kind,L.cur().lv.par];solve();out.customWin=L.cur().over;
const card=L.renderCard();out.card=!!card;
L.openLevel("inf",2);location.hash="#l=5&m=9";L.handleHash();out.chal=L.cur().challenge;
out.ach=Object.keys(L.S().achv);location.hash="#daily";L.handleHash();out.dailyHash=L.cur().kind;location.hash="#chaos";L.handleHash();out.chaosHash=L.cur().kind;
frame(3);console.log(JSON.stringify(out));

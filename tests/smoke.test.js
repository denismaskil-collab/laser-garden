const fs=require("fs"),path=require("path");
const els={};
function el(id){return els[id]||(els[id]={id,hidden:false,children:[{classList:{add(){},remove(){}},offsetWidth:0},{classList:{add(){},remove(){}},offsetWidth:0},{classList:{add(){},remove(){}},offsetWidth:0}],style:{},classList:{toggle(){},add(){},remove(){}},offsetHeight:60,addEventListener(e,f){this["on"+e]=f},set onclick(f){this._c=f},get onclick(){return this._c},textContent:"",disabled:false})}
const ctx=new Proxy({},{get:(t,k)=>k==="createRadialGradient"?()=>({addColorStop(){}}):(()=>{}),set:()=>true});
el("cv").getContext=()=>ctx;
global.window=global;global.document={getElementById:el,documentElement:{style:{setProperty(){}}}};
global.innerWidth=400;global.innerHeight=800;global.devicePixelRatio=2;
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}};
global.addEventListener=()=>{};global.navigator={};global.location={protocol:"file:"};
global.getComputedStyle=()=>({getPropertyValue:()=>""});
let q=[];global.requestAnimationFrame=f=>{q.push(f)};global.setInterval=()=>0;global.setTimeout=(f,t)=>{f();return 0};
global.confirm=()=>true;
for(const f of ["engine","audio","app"])eval.call(null,fs.readFileSync(path.join(__dirname,"..","js",f+".js"),"utf8"));
const out=[];
for(let i=0;i<5;i++){const f=q.shift();f(i*16)}
const L=__LG;
function solve(){const c=L.cur();for(let y=0;y<9;y++)for(let x=0;x<7;x++){const ch=c.grid[y][x];if((ch==="/"||ch==="\\")&&c.lv.sol[y][x]!==ch)L.flip(x,y,false)}}
L.openLevel("inf",0);solve();out.push(["inf0 over",L.cur().over,L.cur().stars,L.S().inf.level]);
for(const n of [5,17,40]){L.openLevel("inf",n);for(let i=0;i<3;i++){const f=q.shift();if(f)f(100+i)}solve();out.push(["inf"+n,L.cur().over])}
L.openLevel("daily","2027-01-05");L.doHint();solve();out.push(["daily",L.cur().over,L.cur().stars,L.S().streak.count,Object.keys(L.S().daily)]);
const f=q.shift();if(f)f(999);
console.log(JSON.stringify(out));

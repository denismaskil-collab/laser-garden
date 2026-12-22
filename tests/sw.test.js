const fs=require("fs"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"..","sw.js"),"utf8");
const shown=[],handlers={},store={};
const d=new Date(),p=n=>String(n).padStart(2,"0"),today=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());
const selfObj={addEventListener:(t,f)=>{handlers[t]=f},registration:{scope:"https://x.github.io/laser-garden/",showNotification:async(t,o)=>shown.push([t,o.body,o.data.url])},navigator:{},clients:{claim(){}}};
const caches={open:async()=>({match:async()=>store.state?{json:async()=>store.state}:undefined,add:async()=>{},put:async()=>{}}),keys:async()=>[],match:async()=>undefined};
new Function("self","caches","location","URL","Request","fetch","clients",src)(selfObj,caches,{origin:"https://x.github.io"},URL,function(){},async()=>({}),selfObj.clients);
const push=async()=>{let pr;handlers.push({waitUntil:x=>{pr=x}});await pr};
(async()=>{
 store.state={done:"",streak:3};await push();
 store.state={done:today,streak:4};await push();
 console.log(JSON.stringify(shown));
 const ok=shown[0][0].includes("Ежедневный")&&shown[0][2]==="./#daily"&&shown[1][0].includes("4")&&shown[1][2]==="./#chaos";
 process.exit(ok?0:1);
})();

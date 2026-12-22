const fs=require("fs"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"..","sw.js"),"utf8").replace("__BUILD__","abc1234");
const shown=[],handlers={},store={};
const d=new Date(),p=n=>String(n).padStart(2,"0"),today=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());
const selfObj={addEventListener:(t,f)=>{handlers[t]=f},registration:{scope:"https://x.github.io/laser-garden/",showNotification:async(t,o)=>shown.push([t,o.body,o.data.url])},navigator:{},clients:{claim(){}}};
const files={"index.html":new Response("<html>ok</html>"),"js/app.js":new Response("app")};
const caches={open:async(n)=>({match:async(k)=>{if(n==="lg-state")return store.state?{json:async()=>store.state}:undefined;const key=typeof k==="string"?k:new URL(k.url).pathname.replace(/^.*\/laser-garden\//,"");return files[key]?files[key].clone():undefined},add:async()=>{},put:async()=>{},addAll:async()=>{}}),keys:async()=>[],match:async()=>undefined};
new Function("self","caches","location","URL","Request","Response","fetch","clients",src)(selfObj,caches,{origin:"https://x.github.io"},URL,Request,Response,async()=>{throw new Error("offline")},selfObj.clients);
const push=async()=>{let pr;handlers.push({waitUntil:x=>{pr=x}});await pr};
const doFetch=async(url,mode)=>{let pr;handlers.fetch({request:{method:"GET",url,mode:mode||"no-cors"},respondWith:x=>{pr=x}});return pr};
(async()=>{
 const nav=await doFetch("https://x.github.io/laser-garden/","navigate");const navTxt=await nav.text();
 const nav2=await doFetch("https://x.github.io/laser-garden/?utm=1#daily","navigate");
 const js=await doFetch("https://x.github.io/laser-garden/js/app.js?v=3");const jsTxt=await js.text();
 const miss=await doFetch("https://x.github.io/laser-garden/js/none.js");
 const offlineOk=navTxt.includes("ok")&&(await nav2.text()).includes("ok")&&jsTxt==="app"&&miss.type==="error";
 if(!offlineOk){console.log("offline fail",navTxt,jsTxt,miss.type);process.exit(1)}
 store.state={done:"",streak:3};await push();
 store.state={done:today,streak:4};await push();
 console.log(JSON.stringify(shown));
 const ok=shown[0][0].includes("Ежедневный")&&shown[0][2]==="./#daily"&&shown[1][0].includes("4")&&shown[1][2]==="./#chaos";
 process.exit(ok?0:1);
})();

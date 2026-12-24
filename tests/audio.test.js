const fs=require("fs"),path=require("path");
let created=0,resumed=0,starts=0,state="suspended";const lst={};
class P{constructor(){this.gain={value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};this.frequency={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};this.delayTime={value:0,setTargetAtTime(){}};this.Q={value:0}}connect(){return this}start(){starts++}stop(){}}
class AC{constructor(){created++;AC.last=this;this.currentTime=0;this.destination={}}get state(){return state}resume(){resumed++;state="running";if(this.onstatechange)this.onstatechange();return Promise.resolve()}suspend(){state="suspended";return Promise.resolve()}createGain(){return new P()}createDelay(){return new P()}createOscillator(){return new P()}createBufferSource(){return new P()}createBiquadFilter(){return new P()}createBuffer(){return {}}}
global.window=global;global.AudioContext=AC;global.navigator={audioSession:{type:"auto"}};
global.document={hidden:false,addEventListener:(e,f)=>{lst[e]=f}};global.addEventListener=(e,f)=>{lst['w:'+e]=f};let ivf=null;global.setInterval=(f)=>{ivf=f;return 1};global.setTimeout=()=>0;
eval.call(null,fs.readFileSync(path.join(__dirname,"..","js","audio.js"),"utf8"));
lst.touchend();const a1=[created,resumed,navigator.audioSession.type,LGAudio.state];
LGAudio.music=false;const t2=navigator.audioSession.type;LGAudio.music=true;
state="interrupted";lst.click();const a2=[resumed,LGAudio.state];
const before=starts;LGAudio.note(3);const played=starts>before;
state="suspended";const b2=starts;LGAudio.note(3);const blocked=starts===b2;
state="running";const s0=starts;document.hidden=true;lst.visibilitychange();LGAudio.note(3);const silentOnHide=starts===s0;const hid=[state,navigator.audioSession.type];
document.hidden=false;lst.visibilitychange();const back=[state,navigator.audioSession.type];
state="running";LGAudio.setMode("menu");const per={};
for(const th of ["neon","ocean","sunset","forest","sakura","volcano","space"]){LGAudio.setTheme(th);AC.last.currentTime+=1;ivf();const s1=starts;for(let i=0;i<40;i++){AC.last.currentTime+=0.2;ivf()}per[th]=starts-s1}
const themeOk=LGAudio.theme==="space"&&Object.values(per).every(n=>n>0)&&per.neon!==per.space;
console.log(JSON.stringify({a1,t2,a2,played,blocked,hid,back,silentOnHide,per,themeOk}));
process.exit(themeOk&&silentOnHide&&hid[0]==='suspended'&&hid[1]==='auto'&&back[0]==='running'&&back[1]==='playback'&&a1[0]===1&&a1[2]==="playback"&&t2==="ambient"&&a2[1]==="running"&&played&&blocked?0:1);

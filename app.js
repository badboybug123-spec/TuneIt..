const $ = (id) => document.getElementById(id);
const TRACKS = ["kick", "snare", "hat", "clap"];
const defaults = {
  kick:[0,8], snare:[4,12], hat:[2,6,10,14], clap:[]
};
let patterns = Object.fromEntries(TRACKS.map(t => [t, Array.from({length:16},(_,i)=>defaults[t].includes(i))]));
let activeTrack = "kick", bpm = 120, playing = false, timer = null, stepIndex = 0, audioCtx = null;
let projects = loadProjects();

function loadProjects(){ try{return JSON.parse(localStorage.getItem("tuneingit-projects")||"[]")}catch{return []} }
function persist(){ localStorage.setItem("tuneingit-projects",JSON.stringify(projects)); renderProjects(); }
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2300)}
function go(name){
  document.querySelectorAll(".screen").forEach(x=>x.classList.remove("active"));
  const screen=$(name+"Screen"); if(screen) screen.classList.add("active");
  document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.go===name));
  if(name==="library")renderProjects();
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-go]").forEach(el=>el.addEventListener("click",()=>go(el.dataset.go)));
$("profileBtn").addEventListener("click",()=>go("profile"));
function renderSteps(){
  const grid=$("sequencer");grid.innerHTML="";
  patterns[activeTrack].forEach((on,i)=>{
    const b=document.createElement("button");b.className="step"+(on?" on":"")+(i%4===0?" beat":"");
    b.setAttribute("aria-label",`${activeTrack} step ${i+1}${on?", on":", off"}`);
    b.setAttribute("aria-pressed",String(on));
    b.addEventListener("click",()=>{patterns[activeTrack][i]=!patterns[activeTrack][i];renderSteps()});
    grid.appendChild(b);
  });
}
$("trackTabs").addEventListener("click",e=>{
  const b=e.target.closest("[data-track]");if(!b)return;
  activeTrack=b.dataset.track;
  document.querySelectorAll("[data-track]").forEach(x=>x.classList.toggle("selected",x===b));
  renderSteps();
});
function setBpm(v){bpm=Math.max(50,Math.min(200,v));$("bpmValue").textContent=bpm;if(playing){stop();start()}}
$("bpmDown").onclick=()=>setBpm(bpm-5);$("bpmUp").onclick=()=>setBpm(bpm+5);
$("clearBtn").onclick=()=>{patterns[activeTrack]=Array(16).fill(false);renderSteps();toast(activeTrack.toUpperCase()+" cleared")};

function context(){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C){toast("Audio is not supported in this browser");return null}
  if(!audioCtx)audioCtx=new C();
  if(audioCtx.state==="suspended")audioCtx.resume();
  return audioCtx;
}
function noiseHit(type,time){
  const c=context();if(!c)return;
  const out=c.createGain();out.gain.setValueAtTime(.0001,time);out.gain.exponentialRampToValueAtTime(type==="hat"?.13:.75,time+.004);out.connect(c.destination);
  if(type==="kick"){
    const o=c.createOscillator();o.type="sine";o.frequency.setValueAtTime(145,time);o.frequency.exponentialRampToValueAtTime(42,time+.16);
    const g=c.createGain();g.gain.setValueAtTime(.8,time);g.gain.exponentialRampToValueAtTime(.001,time+.22);o.connect(g);g.connect(c.destination);o.start(time);o.stop(time+.23);
  }else{
    const length=Math.floor(c.sampleRate*(type==="hat"?.055:.16));
    const buffer=c.createBuffer(1,length,c.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
    const src=c.createBufferSource();src.buffer=buffer;
    const filter=c.createBiquadFilter();filter.type=type==="hat"?"highpass":"bandpass";filter.frequency.value=type==="hat"?7500:1800;
    const g=c.createGain();g.gain.setValueAtTime(type==="hat"?.12:.28,time);g.gain.exponentialRampToValueAtTime(.001,time+(type==="hat"?.05:.14));
    src.connect(filter);filter.connect(g);g.connect(c.destination);src.start(time);src.stop(time+(type==="hat"?.06:.16));
  }
}
function playStep(i){
  const t=audioCtx.currentTime+.005;
  TRACKS.forEach(track=>{if(patterns[track][i])noiseHit(track,t)});
  document.querySelectorAll(".step").forEach((el,j)=>el.classList.toggle("playhead",j===i));
}
function start(){
  if(!context())return;playing=true;$("playBtn").textContent="Ⅱ  STOP BEAT";
  const interval=60000/bpm/4;
  timer=setInterval(()=>{playStep(stepIndex);stepIndex=(stepIndex+1)%16},interval);
  playStep(stepIndex);stepIndex=(stepIndex+1)%16;
}
function stop(){playing=false;clearInterval(timer);timer=null;$("playBtn").textContent="▶ PLAY BEAT";document.querySelectorAll(".step").forEach(x=>x.classList.remove("playhead"))}
$("playBtn").onclick=()=>playing?stop():start();
$("playNote").onclick=()=>{
  const c=context();if(!c)return;
  const osc=c.createOscillator(),gain=c.createGain();
  osc.type=$("waveform").value;osc.frequency.value=Number($("noteSelect").value);
  gain.gain.setValueAtTime(.0001,c.currentTime);gain.gain.exponentialRampToValueAtTime(.18,c.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.001,c.currentTime+.7);
  osc.connect(gain);gain.connect(c.destination);osc.start();osc.stop(c.currentTime+.72);
};
function currentProject(){return {id:Date.now(),name:$("trackName").value.trim()||"Untitled beat",bpm,patterns:JSON.parse(JSON.stringify(patterns)),created:new Date().toISOString(),kind:"beat"}}
$("saveProject").onclick=()=>{projects.unshift(currentProject());persist();toast("Project saved on this device")};
function renderProjects(){
  const recent=$("recentProjects"),all=$("allProjects");
  const html=projects.length?projects.map(p=>`<div class="project-row"><div><strong>${escapeHtml(p.name)}</strong><small>${p.kind==="lyrics"?"LYRICS":p.bpm+" BPM"} · ${new Date(p.created).toLocaleDateString()}</small></div><button data-delete="${p.id}" aria-label="Delete ${escapeHtml(p.name)}">DELETE</button></div>`).join(""):'<p class="empty">No saved projects yet. Make your first beat in the studio.</p>';
  recent.innerHTML=html;all.innerHTML=html;
  document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>{projects=projects.filter(p=>String(p.id)!==b.dataset.delete);persist();toast("Project deleted")}));
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("writeLyrics").onclick=()=>{
  const idea=$("songIdea").value.trim()||"finding my way";const mood=$("songMood").value.toLowerCase(),style=$("songStyle").value;
  const lines={
    Confident:["I know the road, I know my name","No looking back, I'm done with waiting","Every step is mine to take","I turn the spark into a flame"],
    Dreamy:["The city melts into the blue","A thousand little lights lead through","I'm floating where the silence goes","Following a feeling only I know"],
    Heartbroken:["Your echo lingers in the hall","I still reach out, but there's no call","The photographs are turning pale","I'm learning how to let this sail"],
    Energetic:["Turn it up, we're wide awake","Feel the floor begin to shake","One more spark, one more sound","We came to lift this whole place up"],
    Hopeful:["A little light can lead the way","A brighter chapter starts today","The clouds will move, the skies will clear","The things I want are getting near"],
    Dark:["Shadows moving on the wall","Hear the midnight softly call","Underneath the quiet glow","There's a side I'll never show"]
  };
  const verse=lines[$("songMood").value]||lines.Confident;
  $("lyricsText").value=`${idea.toUpperCase()}\n${style.toUpperCase()} · ${mood.toUpperCase()}\n\nVERSE 1\n${verse.join("\n")}\n\nCHORUS\n${idea}, running through my mind\nLeaving all the noise behind\n${verse[1]}\nThis is my moment, this is my time\n\nVERSE 2\nTake a breath and start again\nTurn the page and let it begin\nEvery road can lead somewhere\nI'll find my own way there`;
  $("lyricsOutput").hidden=false;
};
$("copyLyrics").onclick=async()=>{try{await navigator.clipboard.writeText($("lyricsText").value);toast("Lyrics copied")}catch{toast("Select and copy the lyrics")}};
$("saveLyrics").onclick=()=>{projects.unshift({id:Date.now(),name:"Song: "+(($("songIdea").value||"Untitled").slice(0,32)),kind:"lyrics",lyrics:$("lyricsText").value,created:new Date().toISOString()});persist();toast("Lyrics saved to projects")};
$("exportData").onclick=()=>{
  const blob=new Blob([JSON.stringify({app:"Tuneingit",version:1,projects},null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="tuneingit-backup.json";a.click();URL.revokeObjectURL(a.href);
};
$("clearData").onclick=()=>{if(confirm("Delete every locally saved Tuneingit project? This cannot be undone.")){projects=[];persist();toast("Local projects deleted")}};
renderSteps();renderProjects();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
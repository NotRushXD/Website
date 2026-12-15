// ===== Public site logic =====
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const mix=c=>`--g1:${esc(c)};--g2:color-mix(in srgb,${esc(c)} 50%,#000)`;
const imgTag=(s,cls)=>/^db:/.test(s)?`<img${cls?` class="${cls}"`:""} data-db="${esc(s.slice(3))}" alt="">`:`<img${cls?` class="${cls}"`:""} src="${esc(s)}" alt="">`;
const ico=a=>a.image?imgTag(a.image):esc(a.icon||"📦");
// Files kept in the Firestore database (reference format "db:ID")
const imgCache={};
async function getFile(id){
  if(imgCache[id])return imgCache[id];
  try{const c=localStorage.getItem("rlf_"+id);if(c)return imgCache[id]=c}catch(e){}
  const d=await db.collection("files").doc(id).get();
  const v=d.exists?(d.data().data||""):"";
  if(v){imgCache[id]=v;try{localStorage.setItem("rlf_"+id,v)}catch(e){}}
  return v;
}
async function applyBg(el){
  const s=el.dataset.bg;if(!s)return;
  try{
    const u=/^db:/.test(s)?await getFile(s.slice(3)):s;if(!u)return;
    el.style.backgroundImage=`linear-gradient(rgba(20,12,7,.6),rgba(20,12,7,.85)),url("${u.replace(/"/g,"%22")}")`;
    el.style.backgroundSize="cover";el.style.backgroundPosition="center";
  }catch(e){}
}
function hydrate(){document.querySelectorAll("[data-bg]").forEach(applyBg);document.querySelectorAll("img[data-db]").forEach(async im=>{try{const v=await getFile(im.dataset.db);if(v)im.src=v}catch(e){}})}
async function downloadDb(id){
  toast("Preparing download…");
  try{
    const m=(await db.collection("files").doc(id).get()).data();
    const cs=await Promise.all(Array.from({length:m.chunks},(_,i)=>db.collection("files").doc(id+"_c"+i).get()));
    const parts=cs.map(c=>Uint8Array.from(atob(c.data().data),ch=>ch.charCodeAt(0)));
    const u=URL.createObjectURL(new Blob(parts,{type:m.type||"application/octet-stream"}));
    const l=document.createElement("a");l.href=u;l.download=m.name||"download";document.body.appendChild(l);l.click();l.remove();
    setTimeout(()=>URL.revokeObjectURL(u),60000);toast("Download started 🚀");
  }catch(e){toast("Download failed: "+e.message)}
}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("show"),2800)}

// Shared state. admin-tools.js uses the same object.
const RL={
  role:null,email:null,esc,toast,$,
  data:{site:clone(SITE),categories:clone(CATEGORIES),apps:clone(APPS),news:clone(NEWS)},
  L:[],cats:["All"],cat:"All",term:""
};

function prep(){
  const D=RL.data, cs=D.categories&&D.categories.length?D.categories:["Apps"];
  RL.L=(D.apps||[]).map((a,i)=>({...a,id:a.id||"app"+i,features:a.features||[],changelog:a.changelog||[],screenshots:a.screenshots||[],color:a.color||"#c8501e",category:cs.includes(a.category)?a.category:cs[0]}));
  RL.cats=["All",...cs];
  if(!RL.cats.includes(RL.cat))RL.cat="All";
}
function chrome(){
  const S=RL.data.site, L=RL.L;
  document.title=S.name;$("#sn").textContent=S.name;$("#tl").textContent=S.tagline;$("#logo").textContent="⚗️ "+S.name.toUpperCase();
  $("#foot").textContent="© "+new Date().getFullYear()+" "+S.name+". All rights reserved.";
  const mail=S.contact||"rustassistant10@gmail.com";
  $("#issue").href="mailto:"+mail+"?subject="+encodeURIComponent(S.name+" - Bug report / Support")+"&body="+encodeURIComponent("Hi,\n\nApp name:\nProblem / question:\n\n");
  $("#s1").textContent=L.length;$("#s2").textContent=RL.cats.length-1;
  $("#chips").innerHTML=RL.cats.map(c=>`<button class="chip${c===RL.cat?" on":""}" data-c="${esc(c)}">${esc(c)}</button> `).join("");
  $("#posts").innerHTML=(RL.data.news||[]).length?RL.data.news.map(p=>`<article class="box"><h3>${esc(p.title)}</h3><small>${esc(p.date)}</small><p>${esc(p.text)}</p></article>`).join(""):"<p style='color:var(--mut)'>No news yet.</p>";
}
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.1});
function render(){
  const term=RL.term,R=RL.L.filter(a=>(RL.cat==="All"||a.category===RL.cat)&&(a.name+" "+a.tag+" "+a.description).toLowerCase().includes(term));
  $("#grid").innerHTML=R.length?R.map((a,k)=>`<article class="card rv" style="${mix(a.color)};--d:${k*80}ms" data-id="${esc(a.id)}"${a.bg?` data-bg="${esc(a.bg)}"`:""} tabindex="0"><div class="ico">${ico(a)}</div><h3>${esc(a.name)}</h3><p>${esc(a.tag)}</p><div class="meta"><span>v${esc(a.version||"1.0")}</span>${a.size?`<span>${esc(a.size)}</span>`:""}<span>${esc(a.category||"Apps")}</span></div></article>`).join(""):`<p style="grid-column:1/-1;text-align:center;color:var(--mut)">No apps found 👀</p>`;
  document.querySelectorAll(".rv").forEach(el=>io.observe(el));hydrate();
}
function refresh(){prep();chrome();render();}
RL.refresh=refresh;

$("#chips").onclick=e=>{if(!e.target.dataset.c)return;RL.cat=e.target.dataset.c;chrome();render()};
$("#q").oninput=e=>{RL.term=e.target.value.toLowerCase();render()};

// ----- app details sheet -----
function show(id){
  const a=RL.L.find(x=>x.id===id);if(!a)return;
  const dbf=/^db:/.test(a.file||""),href=a.file||a.link, ext=!href||/^https?:/.test(href)||!a.file;
  const sh=$("#sheet");sh.style.cssText=mix(a.color);sh.dataset.bg=a.bg||"";
  sh.innerHTML=`<button class="x" aria-label="Close">×</button><div class="ico">${ico(a)}</div><h2 style="margin:0">${esc(a.name)}</h2><p style="color:var(--mut)">${esc(a.description)}</p>
  ${a.screenshots.length?`<div class="shots">${a.screenshots.map(s=>imgTag(s,"shot")).join("")}</div>`:""}
  <ul class="feat">${a.features.map(f=>`<li>✦ ${esc(f)}</li>`).join("")}</ul>
  <div class="meta" style="margin-top:12px"><span>v${esc(a.version||"1.0")}</span>${a.size?`<span>${esc(a.size)}</span>`:""}<span>${esc(a.category||"Apps")}</span></div>
  <div class="row">${dbf?`<button class="btn dl" id="dlDb">⬇ Download</button>`:href?`<a class="btn dl" id="dl" href="${esc(href)}"${ext?' target="_blank" rel="noopener"':" download"}>⬇ Download</a>`:""}${a.website?`<a class="btn" href="${esc(a.website)}" target="_blank" rel="noopener">🌐 Website</a>`:""}${a.source?`<a class="btn" href="${esc(a.source)}" target="_blank" rel="noopener">💻 Source</a>`:""}<button class="btn" id="share">🔗 Share</button><button class="btn" id="qrb">📱 QR</button>${RL.role?`<button class="btn" id="editapp">✏️ Edit app</button>`:""}</div>
  <div id="qr" hidden></div>
  ${a.changelog.length?`<details><summary>📜 What’s new</summary><ul class="feat">${a.changelog.map(l=>`<li>${esc(l)}</li>`).join("")}</ul></details>`:""}`;
  $("#modal").classList.add("open");
  const url=location.origin+location.pathname+"?app="+encodeURIComponent(a.id);
  const d=$("#dl");if(d)d.onclick=()=>{d.classList.add("run");toast("Starting download… 🚀")};
  hydrate();const dd=$("#dlDb");if(dd)dd.onclick=()=>downloadDb(a.file.slice(3));
  const d0=$("#dl0");if(d0)d0.onclick=()=>toast("Download is not available yet 🚧");
  const ed=$("#editapp");if(ed)ed.onclick=()=>{closeModal();RL.admin.editApp(a.id)};
  $("#share").onclick=async()=>{try{await navigator.clipboard.writeText(url);toast("Link copied ✅")}catch(e){toast("Copy the page address to share")}};
  $("#qrb").onclick=()=>{const q=$("#qr");if(typeof QRCode==="undefined")return toast("QR needs internet");if(!q.innerHTML)new QRCode(q,{text:url,width:170,height:170});q.hidden=!q.hidden};
}
function closeModal(){$("#modal").classList.remove("open")}
$("#grid").onclick=e=>{const c=e.target.closest(".card");if(c)show(c.dataset.id)};
$("#grid").onkeydown=e=>{if(e.key==="Enter"){const c=e.target.closest(".card");if(c)show(c.dataset.id)}};
$("#modal").onclick=e=>{if(e.target.id==="modal"||e.target.classList.contains("x"))closeModal()};
addEventListener("keydown",e=>{if(e.key==="Escape"){closeModal();RL.closeAdm()}});
$("#grid").addEventListener("pointermove",e=>{const c=e.target.closest(".card");if(!c||e.pointerType==="touch")return;const r=c.getBoundingClientRect();c.style.setProperty("--ry",((e.clientX-r.left)/r.width-.5)*14+"deg");c.style.setProperty("--rx",(.5-(e.clientY-r.top)/r.height)*14+"deg")});
$("#grid").addEventListener("pointerout",e=>{const c=e.target.closest(".card");if(c){c.style.setProperty("--rx","0deg");c.style.setProperty("--ry","0deg")}});

// ----- admin sheet helpers (used by admin-tools.js) -----
RL.sheet=function(html){const s=$("#admsheet");s.innerHTML=html;$("#adm").classList.add("open");return s};
RL.closeAdm=function(){$("#adm").classList.remove("open")};
$("#adm").onclick=e=>{ /* closes only with the × button, so unsaved edits are not lost */ };

// ----- saving to Firestore (visible to everyone live) -----
RL.save=async function(){
  if(!RL.role)return false;
  const D=RL.data;
  try{
    await db.collection("site").doc("main").set(clone({site:D.site,categories:D.categories,apps:D.apps,news:D.news}));
    return true;
  }catch(x){
    toast(x.code==="permission-denied"?"Permission denied ❌":"Save failed: "+x.message);
    return false;
  }
};

// ----- activity log (owner can read, nobody can edit or delete) -----
RL.log=async function(action,detail){
  if(!RL.role||!RL.email)return;
  try{await db.collection("logs").add({email:RL.email,role:RL.role,action,detail:detail||"",ts:firebase.firestore.FieldValue.serverTimestamp()})}catch(e){console.warn("log failed",e.message)}
};

// ----- live data from Firestore -----
db.collection("site").doc("main").onSnapshot(s=>{
  if(s.exists){
    const d=s.data();
    RL.data={site:{...SITE,...(d.site||{})},categories:d.categories||CATEGORIES,apps:d.apps||[],news:d.news||[]};
  }
  refresh();
  if(RL.admin)RL.admin.refresh();
},err=>console.warn("Firestore:",err.message));

// ----- roles: owner by email, admins by document in admins/{email} -----
async function resolveRole(u){
  if(!u||!u.email)return null;
  const em=u.email.toLowerCase();
  if(em===OWNER_EMAIL)return "owner";
  try{const d=await db.collection("admins").doc(em).get();return d.exists?"admin":null}catch(e){return null}
}
auth.onAuthStateChanged(async u=>{
  RL.role=await resolveRole(u);
  RL.email=RL.role?u.email.toLowerCase():null;
  if(u&&!RL.role){await auth.signOut();return}
  refresh();
  if(RL.role){RL.admin.bar()}else if(RL.admin){RL.admin.hide()}
});

// ----- secret login: 15 quick taps on the logo -----
const ERR={
  "auth/invalid-credential":"Wrong Gmail or password.",
  "auth/wrong-password":"Wrong Gmail or password.",
  "auth/user-not-found":"Wrong Gmail or password.",
  "auth/invalid-email":"Please enter a valid Gmail address.",
  "auth/too-many-requests":"Too many attempts. Please try again later.",
  "auth/network-request-failed":"Check your internet connection."
};
let taps=0,tapTimer;
$("#logo").addEventListener("click",e=>{
  e.preventDefault();
  clearTimeout(tapTimer);taps++;tapTimer=setTimeout(()=>taps=0,2500);
  if(taps===1)scrollTo({top:0,behavior:"smooth"});
  if(taps>=15){taps=0;RL.role?toast("Admin mode on 🛠"):openLogin()}
});
function openLogin(){
  const sh=RL.sheet(`<button class="x" id="lx" aria-label="Close">×</button><h2 style="margin:0">🔐 Sign in</h2><form class="f" id="lf"><label>Gmail<input id="le" type="email" required autocapitalize="off" autocomplete="username"></label><label>Password<input id="lp" type="password" required autocomplete="current-password"></label><div class="err" id="lerr"></div><button class="btn dl" type="submit">Sign in</button></form>`);
  $("#lx").onclick=RL.closeAdm;$("#le").focus();
  $("#lf").onsubmit=async e=>{
    e.preventDefault();
    const err=$("#lerr");err.style.color="";err.textContent="Checking…";
    try{
      const c=await auth.signInWithEmailAndPassword($("#le").value.trim(),$("#lp").value);
      const role=await resolveRole(c.user);
      if(!role){await auth.signOut();err.textContent="This Gmail is not on the admin list.";return}
      RL.role=role;RL.email=c.user.email.toLowerCase();RL.log("Signed in");RL.closeAdm();toast(role==="owner"?"Welcome Owner 👋":"Welcome Admin 👋");
    }catch(x){err.textContent=ERR[x.code]||("Login failed: "+x.message)}
  };
}
RL.openLogin=openLogin;

// ----- boot -----
prep();chrome();render();
const q0=new URLSearchParams(location.search).get("app");
if(q0)show(q0);

// ----- background animation (unchanged) -----
addEventListener("pointermove",e=>{const g=$("#glow");g.style.left=e.clientX+"px";g.style.top=e.clientY+"px"});
const cv=$("#bg"),cx=cv.getContext("2d");let P=[];const col=getComputedStyle(document.documentElement).getPropertyValue("--a").trim();
function size(){cv.width=innerWidth;cv.height=innerHeight;P=Array.from({length:Math.min(70,Math.floor(innerWidth/14))},()=>({x:Math.random()*cv.width,y:Math.random()*cv.height,vx:(Math.random()-.5)*.5,vy:(Math.random()-.5)*.5}))}
size();addEventListener("resize",size);
if(!matchMedia("(prefers-reduced-motion: reduce)").matches)(function tick(){cx.clearRect(0,0,cv.width,cv.height);cx.fillStyle=col;cx.strokeStyle=col;
 P.forEach((p,i)=>{p.x=(p.x+p.vx+cv.width)%cv.width;p.y=(p.y+p.vy+cv.height)%cv.height;cx.globalAlpha=.7;cx.beginPath();cx.arc(p.x,p.y,1.8,0,7);cx.fill();
 for(let j=i+1;j<P.length;j++){const d=Math.hypot(p.x-P[j].x,p.y-P[j].y);if(d<120){cx.globalAlpha=(1-d/120)*.35;cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(P[j].x,P[j].y);cx.stroke()}}});requestAnimationFrame(tick)})();

// ===== Owner / admin tools. Only shown after a successful sign-in. =====
(function(){
const $=RL.$, esc=RL.esc, toast=RL.toast;
const D=()=>RL.data;
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"app";
const safe=n=>n.replace(/[^a-zA-Z0-9._-]/g,"_");
const val=id=>$("#"+id).value;
const lines=v=>v.split("\n").map(x=>x.trim()).filter(Boolean);

// ----- top admin bar -----
function hide(){const b=$("#abar");if(b)b.remove();document.body.style.paddingBottom=""}
function bar(){
  if(!RL.role)return hide();
  let b=$("#abar");if(!b){b=document.createElement("div");b.id="abar";document.body.appendChild(b)}
  document.body.style.paddingBottom="80px";
  b.innerHTML=`<small>🛠 ${RL.role==="owner"?"Owner":"Admin"}</small>
  <button class="btn sm" data-a="new">➕ App</button><button class="btn sm" data-a="cats">🗂 Categories</button><button class="btn sm" data-a="site">📰 Site &amp; News</button>
  ${RL.role==="owner"?'<button class="btn sm" data-a="admins">👑 Admins</button><button class="btn sm" data-a="logs">📜 Activity log</button>':""}
  <button class="btn sm" data-a="out">🚪 Logout</button>`;
  b.onclick=e=>{const a=e.target.closest("[data-a]");if(!a)return;({new:()=>editApp(),cats,site,admins,logs,out:logout})[a.dataset.a]()};
}
async function logout(){RL.closeAdm();await RL.log("Signed out");auth.signOut()}

// ----- uploads: saved inside the Firestore database (no Storage needed) -----
const compress=(file,max)=>new Promise((res,rej)=>{
  const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{
    const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");
    c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);
    let d=c.toDataURL(file.type==="image/png"&&max<=512?"image/png":"image/jpeg",.82);
    if(d.length>900000)d=c.toDataURL("image/jpeg",.6);
    d.length>900000?rej(new Error("Image is too big")):res(d);
  };
  img.onerror=()=>rej(new Error("Could not read this image"));img.src=u;
});
async function upload(file,kind){
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  if(file.type.startsWith("image/")){
    const data=await compress(file,kind==="logo"?512:900);
    await db.collection("files").doc(id).set({name:file.name,type:"image",data,chunks:0});
  }else{
    if(file.size>50*1048576)throw new Error("File too large (max 50 MB)");
    const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=rej;r.readAsDataURL(file)});
    const n=Math.ceil(b64.length/700000);
    for(let i=0;i<n;i++)await db.collection("files").doc(id+"_c"+i).set({data:b64.slice(i*700000,(i+1)*700000)});
    await db.collection("files").doc(id).set({name:file.name,type:file.type||"application/octet-stream",size:file.size,chunks:n});
  }
  RL.log("Uploaded file",file.name);
  return "db:"+id;
}

// ----- app editor -----
function editApp(id){
  const d=D(),isNew=!id;
  const a=isNew?{name:"",tag:"",category:d.categories[0],version:"1.0",size:"",icon:"📦",image:"",color:"#c8501e",description:"",features:[],changelog:[],screenshots:[],file:"",link:"",website:"",source:""}:d.apps.find(x=>x.id===id);
  if(!a)return;
  const inp=(k,l)=>`<label>${l}<input id="f_${k}" value="${esc(a[k]||"")}"></label>`;
  const up=(k,l,acc,multi)=>`<label>${l}<input type="file" id="u_${k}" accept="${acc}"${multi?" multiple":""}></label>`;
  const sh=RL.sheet(`<button class="x" id="ex" aria-label="Close">×</button><h2 style="margin:0">${isNew?"➕ New app":"✏️ Edit app"}</h2>
  <div class="f">
  ${inp("name","App name")}${inp("tag","Short tagline")}
  <label>Category<select id="f_category">${d.categories.map(c=>`<option${c===a.category?" selected":""}>${esc(c)}</option>`).join("")}</select></label>
  ${inp("version","Version")}${inp("size","Size (e.g. 18 MB)")}
  ${inp("icon","Icon (emoji)")}
  ${inp("image","Logo image URL (overrides emoji)")}${up("image","…or upload logo","image/*")}
  ${inp("bg","Background image for the app card and page (fits automatically)")}${up("bg","…or upload background","image/*")}
  <label>Card colour<input id="f_color" type="color" value="${/^#[0-9a-f]{6}$/i.test(a.color||"")?a.color:"#c8501e"}"></label>
  <label>Description<textarea id="f_description" rows="3">${esc(a.description)}</textarea></label>
  <label>Features (one per line)<textarea id="f_features" rows="4">${esc(a.features.join("\n"))}</textarea></label>
  <label>What's new (one per line)<textarea id="f_changelog" rows="3">${esc(a.changelog.join("\n"))}</textarea></label>
  <label>Screenshots (one URL per line)<textarea id="f_screenshots" rows="3">${esc(a.screenshots.join("\n"))}</textarea></label>${up("screenshots","…or upload screenshots","image/*",true)}
  ${inp("file","Download file (filled automatically when you upload an APK)")}${up("file","…or upload APK / ZIP","*/*")}
  ${inp("link","…or external download link (GitHub Release, Drive…)")}
  ${inp("website","Website link")}${inp("source","Source code link")}
  <div class="err" id="ferr"></div>
  <button class="btn dl" id="fsave">💾 Save</button>
  ${isNew?"":'<button class="btn danger" id="fdel">🗑 Delete app</button>'}
  </div>`);
  $("#ex").onclick=RL.closeAdm;

  const status=(t,ok)=>{const e=$("#ferr");e.style.color=ok?"#7bd88f":"";e.textContent=t};
  const bindUp=(k,folder,multi,after)=>{$("#u_"+k).onchange=async e=>{
    const fs=[...e.target.files];if(!fs.length)return;
    try{
      for(let i=0;i<fs.length;i++){status(`Uploading ${fs[i].name} (${i+1}/${fs.length})…`,false);after(await upload(fs[i],folder),fs[i])}
      status("Uploaded ✅ — press Save.",true);
    }catch(x){status("Upload failed: "+x.message,false)}
    e.target.value="";
  }};
  bindUp("image","logo",false,url=>$("#f_image").value=url);
  bindUp("bg","bg",false,url=>$("#f_bg").value=url);
  bindUp("screenshots","shots",true,url=>{const t=$("#f_screenshots");t.value=(t.value.trim()?t.value.trim()+"\n":"")+url});
  bindUp("file","apps",false,(url,f)=>{$("#f_file").value=url;$("#f_size").value=(f.size/1048576).toFixed(f.size<1e7?1:0)+" MB"});

  $("#fsave").onclick=async()=>{
    const name=val("f_name").trim();
    if(!name)return status("Name is required.",false);
    const o={name,tag:val("f_tag").trim(),category:val("f_category"),version:val("f_version").trim()||"1.0",size:val("f_size").trim(),icon:val("f_icon").trim()||"📦",image:val("f_image").trim(),bg:val("f_bg").trim(),color:val("f_color"),description:val("f_description").trim(),features:lines(val("f_features")),changelog:lines(val("f_changelog")),screenshots:lines(val("f_screenshots")),file:val("f_file").trim(),link:val("f_link").trim(),website:val("f_website").trim(),source:val("f_source").trim()};
    if(isNew){let nid=slug(name),n=2;while(d.apps.some(x=>x.id===nid))nid=slug(name)+"-"+n++;d.apps.push({id:nid,...o})}
    else Object.assign(a,o);
    RL.closeAdm();RL.refresh();
    if(await RL.save()){toast("Saved ✅ — live for everyone");RL.log(isNew?"Added app":"Edited app",name)}
  };
  if(!isNew)$("#fdel").onclick=async()=>{
    if(!confirm('Delete "'+a.name+'"?'))return;
    d.apps=d.apps.filter(x=>x!==a);RL.closeAdm();RL.refresh();
    if(await RL.save()){toast("App deleted");RL.log("Deleted app",a.name)}
  };
}

// ----- categories -----
function cats(){
  const d=D();
  const sh=RL.sheet(`<button class="x" id="ex" aria-label="Close">×</button><h2 style="margin:0">🗂 Categories</h2>
  ${d.categories.map((c,i)=>`<div class="li"><span>${esc(c)} <small style="color:var(--mut)">(${d.apps.filter(a=>a.category===c).length})</small></span><span><button class="btn sm" data-r="${i}">✏️</button> <button class="btn sm danger" data-d="${i}">🗑</button></span></div>`).join("")}
  <form class="f" id="cf"><label>New category<input id="cn" required maxlength="24" placeholder="e.g. Tools"></label><button class="btn dl" type="submit">➕ Add category</button></form>`);
  $("#ex").onclick=RL.closeAdm;
  $("#cf").onsubmit=async e=>{
    e.preventDefault();const n=val("cn").trim();
    if(d.categories.some(c=>c.toLowerCase()===n.toLowerCase()))return toast("Already exists");
    d.categories.push(n);RL.refresh();await RL.save();RL.log("Added category",n);cats();
  };
  sh.onclick=async e=>{
    const r=e.target.closest("[data-r]"),x=e.target.closest("[data-d]");
    if(r){
      const i=+r.dataset.r,old=d.categories[i],n=(prompt("Rename category",old)||"").trim();
      if(!n||n===old)return;
      d.apps.forEach(a=>{if(a.category===old)a.category=n});d.categories[i]=n;
      RL.refresh();await RL.save();RL.log("Renamed category",old+" → "+n);cats();
    }
    if(x){
      const i=+x.dataset.d,old=d.categories[i];
      if(d.categories.length<2)return toast("Keep at least one category");
      const rest=d.categories.filter((_,j)=>j!==i),n=d.apps.filter(a=>a.category===old).length;
      if(!confirm(`Delete "${old}"?`+(n?`\n${n} app(s) will move to "${rest[0]}".`:"")))return;
      d.apps.forEach(a=>{if(a.category===old)a.category=rest[0]});d.categories=rest;
      RL.refresh();await RL.save();RL.log("Deleted category",old);cats();
    }
  };
}

// ----- site info & news -----
function site(){
  const d=D(),s=d.site;
  RL.sheet(`<button class="x" id="ex" aria-label="Close">×</button><h2 style="margin:0">📰 Site &amp; News</h2>
  <div class="f"><label>Site name<input id="s_name" value="${esc(s.name)}"></label><label>Tagline<textarea id="s_tag" rows="2">${esc(s.tagline)}</textarea></label><label>Support email (Report bug button)<input id="s_mail" type="email" value="${esc(s.contact||"")}"></label><button class="btn dl" id="s_save">💾 Save site info</button></div>
  <h3>News posts</h3>
  ${(d.news||[]).map((p,i)=>`<div class="li"><span><b>${esc(p.title)}</b><br><small style="color:var(--mut)">${esc(p.date)}</small></span><button class="btn sm danger" data-n="${i}">🗑</button></div>`).join("")||"<p style='color:var(--mut)'>No posts.</p>"}
  <form class="f" id="nf"><label>Title<input id="n_t" required></label><label>Text<textarea id="n_x" rows="3"></textarea></label><button class="btn dl" type="submit">➕ Add post</button></form>`);
  $("#ex").onclick=RL.closeAdm;
  $("#s_save").onclick=async()=>{s.name=val("s_name").trim()||s.name;s.tagline=val("s_tag").trim();s.contact=val("s_mail").trim();RL.refresh();if(await RL.save()){toast("Saved ✅");RL.log("Updated site info",s.name)}};
  $("#nf").onsubmit=async e=>{
    e.preventDefault();
    d.news=d.news||[];d.news.unshift({title:val("n_t").trim(),date:new Date().toISOString().slice(0,10),text:val("n_x").trim()});
    RL.refresh();await RL.save();RL.log("Added news post",d.news[0].title);site();
  };
  $("#adm").querySelector("#admsheet").onclick=async e=>{
    const x=e.target.closest("[data-n]");
    if(x&&confirm("Delete this post?")){const t=d.news[+x.dataset.n].title;d.news.splice(+x.dataset.n,1);RL.refresh();await RL.save();RL.log("Deleted news post",t);site()}
  };
}

// ----- owner only: manage admins -----
async function admins(){
  if(RL.role!=="owner")return;
  let list=[];
  try{list=(await db.collection("admins").get()).docs.map(x=>x.data())}catch(e){toast("Could not load the admin list")}
  const sh=RL.sheet(`<button class="x" id="ex" aria-label="Close">×</button><h2 style="margin:0">👑 Owner panel</h2>
  <p style="color:var(--mut)">You set the admin's Gmail and password here. Admins sign in the same way (15 quick taps on the logo) and can do everything you can, except manage admins.</p>
  <h3>Admins</h3>
  ${list.map(a=>`<div class="li"><span>${esc(a.email)}</span><span><button class="btn sm" data-reset="${esc(a.email)}">📧 Reset</button> <button class="btn sm danger" data-d="${esc(a.email)}">🗑 Remove</button></span></div>`).join("")||"<p style='color:var(--mut)'>No admins yet.</p>"}
  <form class="f" id="af" autocomplete="off"><label>Admin Gmail<input id="a_e" type="email" required autocapitalize="off" autocomplete="off"></label><label>Password (min 6 characters)<input id="a_p" type="text" required minlength="6" autocomplete="off"></label><div class="err" id="aerr"></div><button class="btn dl" type="submit">➕ Add admin</button></form>`);
  $("#ex").onclick=RL.closeAdm;
  $("#af").onsubmit=async e=>{
    e.preventDefault();
    const em=val("a_e").trim().toLowerCase(),pw=val("a_p"),err=$("#aerr");
    err.style.color="";err.textContent="Creating…";
    try{
      await createAuthUser(em,pw);
    }catch(x){
      if(x.code!=="auth/email-already-in-use"){err.textContent=x.message;return}
      // account already exists in Firebase Auth; just give it admin access
    }
    try{
      await db.collection("admins").doc(em).set({email:em,addedAt:new Date().toISOString()});
      RL.log("Added admin",em);toast("Admin added ✅");admins();
    }catch(x){err.textContent="Failed: "+x.message}
  };
  sh.onclick=async e=>{
    const rs=e.target.closest("[data-reset]"),rm=e.target.closest("[data-d]");
    if(rs){try{await auth.sendPasswordResetEmail(rs.dataset.reset);RL.log("Sent password reset",rs.dataset.reset);toast("Reset email sent 📧")}catch(x){toast(x.message)}}
    if(rm&&confirm("Remove "+rm.dataset.d+" as admin?")){
      try{await db.collection("admins").doc(rm.dataset.d).delete();RL.log("Removed admin",rm.dataset.d);toast("Admin removed");admins()}catch(x){toast(x.message)}
    }
  };
}
// ----- owner only: activity log, one separate log per admin -----
async function logs(sel){
  if(RL.role!=="owner")return;
  let rows=[];
  try{rows=(await db.collection("logs").orderBy("ts","desc").limit(500).get()).docs.map(x=>x.data())}catch(e){toast("Could not load logs: "+e.message)}
  const people=[...new Set(rows.map(r=>r.email))];
  sel=sel||"all";
  const shown=sel==="all"?rows:rows.filter(r=>r.email===sel);
  const fmt=r=>{const t=r.ts&&r.ts.toDate?r.ts.toDate():null;return t?t.toLocaleString([], {dateStyle:"medium",timeStyle:"short"}):"just now"};
  const sh=RL.sheet(`<button class="x" id="ex" aria-label="Close">×</button><h2 style="margin:0">📜 Activity log</h2>
  <p style="color:var(--mut)">Read-only. Showing the latest 500 actions. Pick a person to see only their log.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><button class="chip${sel==="all"?" on":""}" data-p="all">All</button>${people.map(p=>`<button class="chip${sel===p?" on":""}" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>
  ${shown.map(r=>`<div class="li" style="display:block"><b>${esc(r.action)}</b>${r.detail?" — "+esc(r.detail):""}<br><small style="color:var(--mut)">${esc(r.email)} (${esc(r.role)}) · ${esc(fmt(r))}</small></div>`).join("")||"<p style='color:var(--mut)'>No activity yet.</p>"}`);
  $("#ex").onclick=RL.closeAdm;
  sh.onclick=e=>{const b=e.target.closest("[data-p]");if(b)logs(b.dataset.p)};
}
// Creates a login for the new admin using a second Firebase instance, so the owner stays signed in.
async function createAuthUser(em,pw){
  const a2=firebase.app("secondary").auth();
  try{await a2.createUserWithEmailAndPassword(em,pw)}
  finally{await a2.signOut()}
}

RL.admin={bar,hide,editApp,refresh(){/* keeps the bar in sync */ if(RL.role)bar()}};
window.RL_admin=RL.admin;
})();

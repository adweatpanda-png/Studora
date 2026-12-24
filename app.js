const $ = (id) => document.getElementById(id);
let KEY = "studora_v3_guest_data";
const blank = {tasks:[], revisions:[], schedule:[], minutes:0, sessions:0, activity:{}, streak:0};
let data = {...blank, activity:{}};
let supabaseClient = null;
let authMode = "login";
function loadLocalData(){try{data={...blank,...JSON.parse(localStorage.getItem(KEY)||"{}")};}catch{data={...blank,activity:{}};}renderAll();}
function save(){localStorage.setItem(KEY,JSON.stringify(data));renderAll();}
function setAuthMessage(message,type=""){const el=$("authMessage");el.textContent=message;el.className="auth-message show "+type;}
function clearAuthMessage(){const el=$("authMessage");el.textContent="";el.className="auth-message";}
function setAuthMode(mode){authMode=mode;clearAuthMessage();const signup=mode==="signup";$("authHeading").textContent=signup?"Create your Studora account":"Welcome back."; $("authIntro").textContent=signup?"Create an account to keep your study workspace organised.":"Sign in to continue your learning journey."; $("authSubmit").textContent=signup?"Create account":"Sign in"; $("authSwitch").innerHTML=signup?'Already have an account? <b>Sign in</b>':'New to Studora? <b>Create account</b>'; $("nameLabel").classList.toggle("hidden",!signup);$("authName").required=signup;$("authPassword").autocomplete=signup?"new-password":"current-password";$("forgotBtn").classList.toggle("hidden",signup);}
function activateWorkspace(user,guest=false){KEY=guest?"studora_v3_guest_data":"studora_v3_user_"+user.id;loadLocalData();document.body.classList.add("authenticated");$("userEmail").textContent=guest?"Guest mode":(user.email||"Signed in");$("signOutBtn").textContent=guest?"Exit guest":"Sign out";$("signOutBtn").dataset.guest=guest?"true":"false";}
function deactivateWorkspace(){document.body.classList.remove("authenticated");$("userEmail").textContent="";}

function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function todayKey(){return new Date().toISOString().slice(0,10);}
function markActivity(){const k=todayKey();data.activity[k]=(data.activity[k]||0)+1;}
function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));document.querySelectorAll(".nav-link[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===id));$("pageTitle").textContent=({overview:"Overview",planner:"AI Planner",revision:"Revision",assistant:"AI Assistant",analytics:"Insights",settings:"Settings"})[id]||"Overview";$("sidebar").classList.remove("open");if(id==="analytics")renderAnalytics();}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("menuBtn").onclick=()=>$("sidebar").classList.toggle("open");
$("today").textContent=new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short"}).format(new Date());

$("taskForm").addEventListener("submit",e=>{e.preventDefault();const t=$("taskInput").value.trim();if(!t)return;data.tasks.push({id:Date.now(),text:t,done:false});$("taskInput").value="";save();});
function renderTasks(){$("taskList").innerHTML=data.tasks.length?data.tasks.map(t=>`<li class="task-row ${t.done?"done":""}"><input type="checkbox" data-task="${t.id}" ${t.done?"checked":""}><span>${escapeHTML(t.text)}</span><button data-delete-task="${t.id}" aria-label="Delete task">✕</button></li>`).join(""):'<li class="empty">No tasks yet. Add your first task above.</li>';}
$("taskList").addEventListener("change",e=>{if(e.target.dataset.task){const t=data.tasks.find(x=>x.id==e.target.dataset.task);if(t&&!t.done){t.done=true;markActivity();}else if(t)t.done=false;save();}});
$("taskList").addEventListener("click",e=>{if(e.target.dataset.deleteTask){data.tasks=data.tasks.filter(t=>t.id!=e.target.dataset.deleteTask);save();}});

let duration=25*60, remaining=duration, interval=null;
function paintTimer(){$("timer").textContent=`${String(Math.floor(remaining/60)).padStart(2,"0")}:${String(remaining%60).padStart(2,"0")}`;}
$("timerStart").onclick=()=>{if(interval){clearInterval(interval);interval=null;$("timerStart").textContent="Resume";$("timerStatus").textContent="Paused.";return;} $("timerStart").textContent="Pause";$("timerStatus").textContent="Stay focused. You've got this.";interval=setInterval(()=>{remaining--;paintTimer();if(remaining<=0){clearInterval(interval);interval=null;data.minutes+=Math.round(duration/60);data.sessions++;markActivity();save();remaining=duration;paintTimer();$("timerStart").textContent="Start";$("timerStatus").textContent="Session complete. Take a short break!";}},1000);};
$("timerReset").onclick=()=>{clearInterval(interval);interval=null;remaining=duration;paintTimer();$("timerStart").textContent="Start";$("timerStatus").textContent="Ready when you are.";};
document.querySelectorAll("[data-min]").forEach(b=>b.onclick=()=>{clearInterval(interval);interval=null;duration=Number(b.dataset.min)*60;remaining=duration;paintTimer();$("timerStart").textContent="Start";$("timerStatus").textContent=`${b.dataset.min}-minute focus session`;});

$("planForm").addEventListener("submit",e=>{e.preventDefault();const hours=Math.max(1,Math.min(12,Number($("hours").value)||1));const breakM=Math.max(5,Math.min(60,Number($("breakTime").value)||10));const start=$("startTime").value||"16:00";const subjects=$("subjects").value.split(",").map(x=>x.trim()).filter(Boolean);const weak=$("weakSubjects").value.toLowerCase().split(",").map(x=>x.trim());if(!subjects.length)return;const total=Math.round(hours*60);const count=Math.min(subjects.length,Math.max(1,Math.floor(total/40)));const chosen=[...subjects].sort((a,b)=>Number(weak.includes(b.toLowerCase()))-Number(weak.includes(a.toLowerCase()))).slice(0,count);const block=Math.max(25,Math.floor((total-(chosen.length-1)*breakM)/chosen.length));let cursor=start.split(":").reduce((a,v)=>a*60+Number(v),0);data.schedule=chosen.map((s,i)=>{const from=cursor;cursor+=block;const to=cursor;cursor+=breakM;return {subject:s,from:fmt(from),to:fmt(to),priority:weak.includes(s.toLowerCase())};});save();showView("planner");});
function fmt(n){return `${String(Math.floor(n/60)%24).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;}
function renderSchedule(){$("schedule").innerHTML=data.schedule.length?data.schedule.map(s=>`<div class="schedule-item"><span class="schedule-time">${s.from} – ${s.to}</span><div><b>${escapeHTML(s.subject)}</b><br><small>${s.priority?"Priority subject":"Study session"}</small></div><span>✦</span></div>`).join(""):'<p class="empty">Your timetable will appear here.</p>';}
$("clearPlan").onclick=()=>{data.schedule=[];save();};

$("revisionForm").addEventListener("submit",e=>{e.preventDefault();const topic=$("revisionInput").value.trim();if(!topic)return;data.revisions.push({id:Date.now(),topic,subject:$("revisionSubject").value,done:false});$("revisionInput").value="";save();});
function renderRevisions(){$("revisionList").innerHTML=data.revisions.length?data.revisions.map(r=>`<div class="revision-row ${r.done?"done":""}"><input type="checkbox" data-revision="${r.id}" ${r.done?"checked":""}><span>${escapeHTML(r.topic)}<br><small>${escapeHTML(r.subject)}</small></span><button data-delete-revision="${r.id}">✕</button></div>`).join(""):'<p class="empty">No revision topics yet.</p>';}
$("revisionList").addEventListener("change",e=>{if(e.target.dataset.revision){const r=data.revisions.find(x=>x.id==e.target.dataset.revision);if(r){r.done=e.target.checked;if(r.done)markActivity();save();}}});
$("revisionList").addEventListener("click",e=>{if(e.target.dataset.deleteRevision){data.revisions=data.revisions.filter(r=>r.id!=e.target.dataset.deleteRevision);save();}});

function addMessage(text,who){const el=document.createElement("div");el.className=`message ${who}`;el.textContent=text;$("chatMessages").appendChild(el);$("chatMessages").scrollTop=$("chatMessages").scrollHeight;}
async function assistantReply(message){const endpoint=window.STUDORA_CONFIG?.assistantEndpoint;if(endpoint){try{const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message})});if(!res.ok)throw new Error("Assistant service unavailable");const body=await res.json();return body.reply||"I couldn't create a response."; }catch(err){return "I couldn't reach the configured AI service. Check your endpoint and try again.";}}
const q=message.toLowerCase();if(q.includes("timetable")||q.includes("schedule"))return "Open AI Planner, enter your available hours and subjects, then generate a balanced timetable. Add difficult subjects in the priority field.";if(q.includes("revision")||q.includes("remember"))return "Try active recall: close your notes, explain the topic from memory, then check what you missed. Schedule short review sessions over several days.";if(q.includes("focus")||q.includes("procrast"))return "Choose one small task, put distractions away, and start with a 25-minute focus session. Take a short break when it ends.";if(q.includes("math")||q.includes("physics")||q.includes("chemistry"))return "Break the topic into concepts, learn one idea at a time, solve a few examples, and then attempt questions without looking at the solution. Tell me the exact chapter for more focused help.";return "I can help organise your study routine. Tell me your subject, chapter, exam date, or what part of studying feels difficult. For detailed explanations, connect a trusted AI endpoint in config.js through your own secure backend.";}
$("chatForm").addEventListener("submit",async e=>{e.preventDefault();const m=$("chatInput").value.trim();if(!m)return;$("chatInput").value="";addMessage(m,"user");const loading=document.createElement("div");loading.className="message bot";loading.textContent="Thinking...";$("chatMessages").appendChild(loading);const reply=await assistantReply(m);loading.textContent=reply;});
function renderAnalytics(){const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=d.toISOString().slice(0,10);return {label:d.toLocaleDateString("en",{weekday:"short"}),value:data.activity[key]||0};});const max=Math.max(1,...days.map(d=>d.value));$("weekChart").innerHTML=days.map(d=>`<div class="bar-wrap"><div class="bar" style="height:${Math.max(3,d.value/max*100)}%"></div><small>${d.label}</small></div>`).join("");$("insightTasks").textContent=data.tasks.filter(t=>t.done).length;$("insightMinutes").textContent=data.minutes;$("insightRevision").textContent=data.revisions.length;$("insightBlocks").textContent=data.schedule.length;}
function renderAll(){renderTasks();renderSchedule();renderRevisions();$("sessionsStat").textContent=data.sessions;$("minutesStat").textContent=data.minutes;$("tasksStat").textContent=data.tasks.filter(t=>t.done).length;$("streakStat").innerHTML=`${data.streak||0} <i>days</i>`;renderAnalytics();}
$("exportData").onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="studora-backup.json";a.click();URL.revokeObjectURL(a.href);};
$("resetData").onclick=()=>{if(confirm("Delete all Studora data stored in this browser? Export a backup first if needed.")){data={...blank,activity:{}};save();}};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
paintTimer();initAuth();
// Supabase Authentication: email/password + Google OAuth.
function configured(){const c=window.STUDORA_CONFIG||{};return c.SUPABASE_URL&&c.SUPABASE_ANON_KEY&&!c.SUPABASE_URL.includes("YOUR_PROJECT_ID")&&!c.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");}
async function initAuth(){
  setAuthMode("login");
  $("authSwitch").onclick=()=>setAuthMode(authMode==="login"?"signup":"login");
  $("guestBtn").onclick=()=>activateWorkspace({id:"guest"},true);
  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault();clearAuthMessage();
    if(!supabaseClient){setAuthMessage("Authentication isn't configured yet. Add your Supabase URL and anon/publishable key in config.js, then reload.","error");return;}
    const email=$("authEmail").value.trim(),password=$("authPassword").value;
    const btn=$("authSubmit");btn.disabled=true;btn.textContent=authMode==="signup"?"Creating account...":"Signing in...";
    try{
      if(authMode==="signup"){
        const {data:result,error}=await supabaseClient.auth.signUp({email,password,options:{data:{full_name:$("authName").value.trim()},emailRedirectTo:window.location.href}});
        if(error)throw error;
        if(result.session){setAuthMessage("Account created. You're signed in!","success");activateWorkspace(result.user);}
        else setAuthMessage("Account created. Check your inbox (and spam folder) for the verification link, then return here to sign in.","success");
      }else{
        const {data:result,error}=await supabaseClient.auth.signInWithPassword({email,password});
        if(error)throw error;activateWorkspace(result.user);setAuthMessage("Signed in successfully.","success");
      }
    }catch(err){setAuthMessage(err.message||"Authentication failed. Please try again.","error");}
    finally{btn.disabled=false;btn.textContent=authMode==="signup"?"Create account":"Sign in";}
  });
  $("googleBtn").onclick=async()=>{
    clearAuthMessage();if(!supabaseClient){setAuthMessage("Add your Supabase URL and anon/publishable key in config.js first.","error");return;}
    try{const {error}=await supabaseClient.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.href}});if(error)throw error;}
    catch(err){setAuthMessage(err.message||"Google sign-in could not start.","error");}
  };
  $("forgotBtn").onclick=async()=>{
    clearAuthMessage();if(!supabaseClient){setAuthMessage("Configure Supabase before requesting a password reset.","error");return;}
    const email=$("authEmail").value.trim();if(!email){setAuthMessage("Enter your email address first.","error");return;}
    try{const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:window.location.href});if(error)throw error;setAuthMessage("If an account exists for this email, a password reset link has been sent.","success");}
    catch(err){setAuthMessage(err.message||"Could not send the reset email.","error");}
  };
  $("signOutBtn").onclick=async()=>{if($("signOutBtn").dataset.guest==="true"){deactivateWorkspace();setAuthMode("login");return;}if(supabaseClient)await supabaseClient.auth.signOut();deactivateWorkspace();setAuthMode("login");};
  if(!configured()){setAuthMessage("Setup needed: add your Supabase project URL and anon/publishable key in config.js. You can use guest mode meanwhile.","error");return;}
  if(!window.supabase?.createClient){setAuthMessage("Supabase library did not load. Check your internet connection and reload.","error");return;}
  const c=window.STUDORA_CONFIG;supabaseClient=window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY);
  supabaseClient.auth.onAuthStateChange((event,session)=>{if(session?.user)activateWorkspace(session.user);else if(event==="SIGNED_OUT")deactivateWorkspace();});
  const {data:sessionData,error}=await supabaseClient.auth.getSession();
  if(error){setAuthMessage(error.message,"error");return;}
  if(sessionData.session?.user)activateWorkspace(sessionData.session.user);
}

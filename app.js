'use strict';
(() => {
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
const fmt=n=>Math.round(num(n)).toLocaleString('ro-RO');
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const uuid=()=>{if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const LS='lifebar.v1', LSP='lifebar.spots.v1', LSKIP='lifebar.skip', LINST='lifebar.inst', LSETUP='lifebar.setup', LNOTIF='lifebar.notif';

/* ---------- backend ---------- */
const CFG=window.LIFEBAR_CONFIG||{};
const sb=CFG.supabaseUrl&&CFG.supabaseAnonKey&&window.supabase?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey):null;
const PHOTO_BASE=sb?String(CFG.supabaseUrl).replace(/\/$/,'')+'/storage/v1/object/public/spots/':'';
const PHOTO_RE=/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/;

/* ---------- Android app (Capacitor) ---------- */
const CAP=window.Capacitor;
const NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
const plug=n=>NATIVE&&CAP.registerPlugin?CAP.registerPlugin(n):null;
const Health=plug('Health'), AppP=plug('App'), Launch=plug('AppLauncher'), Notif=plug('LocalNotifications');
const SITE=CFG.siteUrl||location.origin+location.pathname;
const APK=SITE+'lifebar.apk';

/* ---------- game rules ---------- */
const K=['h','s','f'];
const NAME={h:'Health',s:'Stamina',f:'Focus'};
const ICON={h:'i-heart',s:'i-bolt',f:'i-eye'};
const TIER=['Început','Început','Pe drum','Pe drum','Constant','Constant','Solid','Solid','Atlet','Atlet','Elită','Elită','Legendă'];
const MAXL=13;
const goal=L=>40+10*(L-1);
const need=L=>Math.round(150*L**1.4/10)*10;
const sum=o=>K.reduce((a,k)=>a+num(o?.[k]),0);

const ACT=[
 {id:'pushups',k:'h',g:'Putere',n:'Flotări',u:'repetări',r:.5,d:10,st:5},
 {id:'squats',k:'h',g:'Putere',n:'Genuflexiuni',u:'repetări',r:.4,d:15,st:5},
 {id:'lunges',k:'h',g:'Putere',n:'Fandări',u:'repetări',r:.4,d:12,st:2},
 {id:'plank',k:'h',g:'Putere',n:'Plank',u:'secunde',r:.2,d:30,st:10},
 {id:'pullups',k:'h',g:'Putere',n:'Tracțiuni',u:'repetări',r:2,d:3,st:1},
 {id:'gym',k:'h',g:'Putere',n:'Antrenament de forță',u:'minute',r:1,d:30,st:5},
 {id:'meal',k:'h',g:'Mâncat sănătos',n:'Masă sănătoasă',u:'mese',r:10,d:1,st:1},
 {id:'veg',k:'h',g:'Mâncat sănătos',n:'Fructe și legume',u:'porții',r:4,d:3,st:1},
 {id:'water',k:'h',g:'Mâncat sănătos',n:'2 litri de apă',u:'',r:10,d:1,b:1},
 {id:'nosugar',k:'h',g:'Mâncat sănătos',n:'Zi fără dulciuri',u:'',r:15,d:1,b:1},
 {id:'steps',k:'s',g:'Cardio',n:'Pași',u:'pași',r:.005,d:5000,st:500},
 {id:'walk',k:'s',g:'Cardio',n:'Mers alert',u:'minute',r:1,d:20,st:5},
 {id:'run',k:'s',g:'Cardio',n:'Alergare',u:'minute',r:1.6,d:20,st:5},
 {id:'bike',k:'s',g:'Cardio',n:'Bicicletă',u:'minute',r:1.2,d:30,st:5},
 {id:'swim',k:'s',g:'Cardio',n:'Înot',u:'minute',r:1.8,d:20,st:5},
 {id:'stairs',k:'s',g:'Rezistență',n:'Urcat scări',u:'etaje',r:2,d:5,st:1},
 {id:'hiit',k:'s',g:'Rezistență',n:'HIIT',u:'minute',r:2,d:15,st:5},
 {id:'rope',k:'s',g:'Rezistență',n:'Sărituri cu coarda',u:'minute',r:2,d:10,st:1},
 {id:'med',k:'f',g:'Minte',n:'Meditație',u:'minute',r:2,d:10,st:1},
 {id:'breath',k:'f',g:'Minte',n:'Exerciții de respirație',u:'minute',r:1.5,d:5,st:1},
 {id:'journal',k:'f',g:'Minte',n:'Jurnal',u:'',r:10,d:1,b:1},
 {id:'read',k:'f',g:'Minte',n:'Citit',u:'minute',r:.6,d:20,st:5},
 {id:'nophone',k:'f',g:'Minte',n:'Timp fără telefon',u:'minute',r:.3,d:60,st:15},
 {id:'bed',k:'f',g:'Ordine',n:'Patul făcut',u:'',r:5,d:1,b:1},
 {id:'desk',k:'f',g:'Ordine',n:'Birou curat',u:'',r:10,d:1,b:1},
 {id:'dishes',k:'f',g:'Ordine',n:'Vase spălate',u:'',r:6,d:1,b:1},
 {id:'clean',k:'f',g:'Ordine',n:'Curățenie în casă',u:'minute',r:.6,d:20,st:5},
 {id:'spot',k:'f',g:'Minte',n:'Meditat într-un loc din comunitate',u:'',r:20,d:1,b:1,hid:1}
];
const AC=Object.fromEntries(ACT.map(a=>[a.id,a]));
const HELP={h:'Putere și mâncat sănătos.',s:'Cardio și rezistență.',f:'Meditație, minte limpede și ordine în jurul tău.'};

const TESTS={
 h:['10 genuflexiuni pe scaun și 5 flotări la perete','3 serii × 10 genuflexiuni și 3 × 8 flotări la perete','10 flotări pe genunchi și plank 20 de secunde','3 × 10 flotări pe genunchi și 25 de genuflexiuni','5 flotări clasice, plank 40 de secunde și 5 zile la rând cu mese sănătoase','10 flotări clasice, 30 de genuflexiuni și plank 60 de secunde','3 × 12 flotări și 3 × 15 fandări','25 de flotări și o tracțiune completă','35 de flotări, 5 tracțiuni și plank 2 minute','45 de flotări, 8 tracțiuni și 50 de genuflexiuni','55 de flotări și 12 tracțiuni','60 de flotări, 15 tracțiuni și plank 3 minute'],
 s:['15 minute de mers fără pauză','30 de minute de mers alert','45 de minute de mers alert','1 km de alergare ușoară, cu pauze','2 km de alergare fără pauză','3 km de alergare fără pauză','5 km în mai puțin de 40 de minute','5 km în mai puțin de 32 de minute','8 km fără pauză','10 km în mai puțin de 65 de minute','10 km în mai puțin de 55 de minute','Un semimaraton, 21 km'],
 sl:['15 minute de mers fără pauză','30 de minute de mers alert','45 de minute de mers alert sau 20 de minute pe bicicletă','30 de minute pe bicicletă sau 20 de minute de înot fără pauză','60 de minute de mers alert și 10.000 de pași într-o zi','45 de minute pe bicicletă sau 30 de minute de înot continuu'],
 f:['3 minute de meditație și patul făcut 3 zile la rând','5 minute de meditație și biroul curat 5 zile la rând','10 minute de meditație și 30 de minute fără telefon','Rutina de dimineață 7 zile: pat, apă, 5 minute de respirație','15 minute de meditație și casa în ordine o săptămână','Jurnal 10 zile la rând','20 de minute de meditație și 2 ore fără telefon','O meditație într-un loc nou din comunitate','30 de minute de meditație','O zi liberă fără ecrane, în afară de muncă','45 de minute de meditație','Rutina completă 30 de zile la rând']
};
const test=(k,L)=>k==='s'&&S.low&&L<=6?TESTS.sl[L-1]:TESTS[k][L-1];

const ASSESS={
 h:{q:'Câte flotări poți face acum, fără pauză?',o:[['0 deocamdată',1],['1–5',2],['6–15',3],['16–30',5],['Peste 30',7]]},
 s:{q:'Cât poți merge sau alerga fără pauză?',o:[['Sub 10 minute de mers',1],['30 de minute de mers',2],['2–3 km alergare ușoară',4],['5 km alergare',6],['10 km alergare',8]]},
 f:{q:'Cât poți sta liniștit, fără telefon?',o:[['Sub 2 minute',1],['5 minute',2],['10 minute',3],['20 de minute sau mai mult',5]]}
};

/* ---------- dates ---------- */
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dkey(new Date());
const parseK=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(k,n)=>{const d=parseK(k);d.setDate(d.getDate()+n);return dkey(d)};
const monday=k=>{const d=parseK(k);d.setDate(d.getDate()-(d.getDay()+6)%7);return dkey(d)};
const ago=ts=>{const s=(Date.now()-num(ts))/1000;if(s<3600)return 'acum '+Math.max(1,Math.round(s/60))+' min';if(s<86400)return 'acum '+Math.round(s/3600)+' h';const d=Math.round(s/86400);return d===1?'ieri':'acum '+d+' zile'};
const bmi=(kg,cm)=>kg>0&&cm>0?kg/((cm/100)**2):0;
const dec=n=>n.toLocaleString('ro-RO',{maximumFractionDigits:1});

/* ---------- state ---------- */
let S=null, VIEW='home', LK='h', LA=null, BP='w', BS='all', OPEN=null;
let USER=null, PL=null, SP=null, LOCALSP=[], SYNC='local', bErr='', sErr='', AUTH=false, AMODE='up', deferredPrompt=null;

function norm(r){
 if(!r||typeof r!=='object') return null;
 const o=JSON.parse(JSON.stringify(r)), z=()=>({h:0,s:0,f:0});
 o.nick=String(o.nick||'Jucător').slice(0,24);
 o.lvl={h:1,s:1,f:1,...o.lvl}; o.xp={...z(),...o.xp}; o.tot={...z(),...o.tot};
 K.forEach(k=>{o.lvl[k]=Math.min(MAXL,Math.max(1,Math.round(num(o.lvl[k]))||1));o.xp[k]=num(o.xp[k]);o.tot[k]=num(o.tot[k])});
 o.days=o.days&&typeof o.days==='object'?o.days:{};
 for(const d in o.days){const D=o.days[d];if(!D||typeof D!=='object'){delete o.days[d];continue}D.e=Array.isArray(D.e)?D.e:[];D.m=D.m&&typeof D.m==='object'?D.m:{};K.forEach(k=>D[k]=num(D[k]))}
 o.ci=o.ci&&typeof o.ci==='object'?o.ci:{};
 o.kg=num(o.kg); o.cm=num(o.cm); o.low=!!o.low; o.up=num(o.up); o.at=num(o.at);
 o.uid=typeof o.uid==='string'?o.uid:'';
 return o;
}
const fresh=(nick,kg,cm,lv)=>({v:1,uid:USER?.id||'',nick,kg,cm,low:bmi(kg,cm)>=30,lvl:lv,xp:{h:0,s:0,f:0},tot:{h:0,s:0,f:0},days:{},ci:{},at:Date.now(),up:Date.now()});
const blank=()=>({h:0,s:0,f:0,e:[],m:{}});
const dayR=t=>S.days[t]||blank();
const day=t=>S.days[t]||(S.days[t]=blank());

function streakB(k,t=today()){let n=0,d=addDays(t,-1);while(S.days[d]?.m?.[k]){n++;d=addDays(d,-1)}return n}
const streak=k=>streakB(k)+(S.days[today()]?.m?.[k]?1:0);
function fullStreak(){const ok=d=>{const m=S.days[d]?.m;return !!(m&&m.h&&m.s&&m.f)};let n=0,d=addDays(today(),-1);while(ok(d)){n++;d=addDays(d,-1)}return n+(ok(today())?1:0)}
const mult=(k,t)=>1+Math.min(streakB(k,t),10)*.05;
function comp(d){const D=S.days[d];if(!D)return 0;return K.reduce((a,k)=>a+Math.min(num(D[k])/goal(S.lvl[k]),1),0)/3}
function status(){
 const t=today(),sc=Math.max(comp(t),(comp(addDays(t,-1))+comp(addDays(t,-2)))/2);
 return sc>=.9?['În formă','var(--ok)']:sc>=.5?['Activ','var(--s)']:sc>.1?['Pe drum','var(--f)']:['Odihnă','var(--mut)'];
}

function calcPts(a,n,t=today()){
 const A=AC[a],k=A.k,D=dayR(t);
 let base=D[k];
 if(a==='steps'){const old=D.e.find(e=>e.a==='steps');if(old)base-=num(old.p)}
 const cap=Math.max(0,2*goal(S.lvl[k])-base), raw=n*A.r*mult(k,t);
 return {p:Math.round(Math.min(raw,cap)),capped:raw>cap};
}

// o.day: altă zi decât azi (pașii de ieri din telefon); o.src: de unde vine; o.quiet: fără mesaj
function log(a,n,o={}){
 if(!S) return;
 const A=AC[a],k=A.k,t=o.day||today(),D=day(t);
 n=A.b?1:Math.max(0,Math.round(num(n)));
 if(!n) return o.quiet?0:toast('Scrie o valoare mai mare ca zero');
 if(A.b&&D.e.some(e=>e.a===a)) return o.quiet?0:toast('Ai bifat deja azi');
 if(a==='steps'){const old=D.e.find(e=>e.a==='steps');if(old)rm(old.id,true,t)}
 const {p}=calcPts(a,n,t), L=S.lvl[k], before=S.xp[k];
 D.e.push(o.src?{id:rid(),a,n,p,t:Date.now(),src:o.src}:{id:rid(),a,n,p,t:Date.now()});
 D[k]+=p; S.xp[k]+=p; S.tot[k]+=p;
 if(D[k]>=goal(L)) D.m[k]=1;
 save(); render();
 const unlocked=L<MAXL&&before<need(L)&&S.xp[k]>=need(L);
 if(o.quiet){if(unlocked)toast('Proba de nivel pentru '+NAME[k]+' e deblocată!');return p}
 let msg=p?'+'+p+' '+NAME[k]:'Ai atins limita de azi pentru '+NAME[k];
 if(unlocked) msg+='. Proba de nivel e deblocată!';
 toast(msg);
}
function rm(id,silent,t=today()){
 const D=day(t), i=D.e.findIndex(e=>e.id===id);
 if(i<0) return;
 const e=D.e[i], k=AC[e.a]?.k||'h', p=num(e.p);
 D[k]=Math.max(0,D[k]-p); S.xp[k]=Math.max(0,S.xp[k]-p); S.tot[k]=Math.max(0,S.tot[k]-p);
 D.e.splice(i,1); D.m[k]=D[k]>=goal(S.lvl[k])?1:0;
 if(!silent){save();render();toast('Șters')}
}
function passTest(k){
 const L=S.lvl[k];
 if(L>=MAXL||S.xp[k]<need(L)) return;
 S.xp[k]-=need(L); S.lvl[k]=L+1;
 save(); render(); toast('Nivel nou: '+NAME[k]+' '+S.lvl[k]);
}

function quests(){
 const L=S.lvl, t=today(), di=Math.floor(parseK(t)/864e5);
 const i=x=>Math.min(x,12)-1, q=[];
 if(di%2){const n=[5,8,10,12,15,20,25,30,40,50,60,70][i(L.h)];q.push({a:'pushups',n,t:n+' flotări'+(L.h<=2?' la perete':L.h<=4?' pe genunchi':'')})}
 else{const n=10+5*L.h;q.push({a:'squats',n,t:n+' genuflexiuni'})}
 q.push({a:'meal',n:2,t:'2 mese sănătoase'});
 const st=Math.min(4000+1000*(L.s-1),12000);
 q.push({a:'steps',n:st,t:fmt(st)+' pași'});
 if(L.s<=3||(S.low&&L.s<=6)) q.push({a:L.s>=4&&di%2?'bike':'walk',n:15+5*L.s,t:(15+5*L.s)+' min '+(L.s>=4&&di%2?'pe bicicletă':'de mers alert')});
 else q.push({a:'run',n:10+3*L.s,t:(10+3*L.s)+' min de alergare'});
 const m=[3,5,8,10,12,15,18,20,25,30,35,45][i(L.f)];
 q.push({a:'med',n:m,t:m+' min de meditație'});
 q.push([{a:'bed',n:1,t:'Fă-ți patul'},{a:'desk',n:1,t:'Fă ordine pe birou'},{a:'dishes',n:1,t:'Spală vasele'},{a:'clean',n:15,t:'15 minute de curățenie'}][di%4]);
 return q;
}
const doneAmt=a=>dayR(today()).e.filter(e=>e.a===a).reduce((s,e)=>s+num(e.n),0);

/* ---------- persistence ---------- */
function cacheLocal(){if(S)store.set(LS,JSON.stringify(S))}
function prune(){const lim=addDays(today(),-60);for(const d in S.days)if(d<lim)delete S.days[d]}
function save(){prune();S.up=Date.now();if(USER)S.uid=USER.id;cacheLocal();queueRemote()}
function summary(){
 const mk=monday(today()),t=today(),wp={h:0,s:0,f:0};
 for(const d in S.days) if(d>=mk&&d<=t) K.forEach(k=>wp[k]+=num(S.days[d][k]));
 return {nk:S.nick,lv:{...S.lvl},tot:Math.round(sum(S.tot)),tk:{...S.tot},wk:mk,wp,st:fullStreak()};
}
let qt=0,busy=false,dirty=false;
function queueRemote(){if(!sb||!USER)return;dirty=true;clearTimeout(qt);qt=setTimeout(flush,800)}
async function flush(){
 if(busy||!dirty||!S||!USER) return;
 dirty=false; busy=true;
 const now=new Date().toISOString(), sm=summary();
 let err=null;
 try{
  const r1=await sb.from('states').upsert({id:USER.id,data:S,updated_at:now});
  err=r1.error;
  if(!err){const r2=await sb.from('profiles').upsert({id:USER.id,...sm,updated_at:now});err=r2.error}
 }catch(e){err=e}
 busy=false;
 if(err){dirty=true;setSync(navigator.onLine?'err':'offline');clearTimeout(qt);qt=setTimeout(flush,30000);return}
 setSync('on');
 if(dirty) flush();
}
function saveLSP(){if(!store.set(LSP,JSON.stringify(LOCALSP)))toast('Memoria browserului e plină')}

const SYNCS={
 local:['Local','','Serverul nu e configurat încă: progresul stă doar în acest browser.'],
 guest:['Fără cont','','Fără cont, progresul stă doar pe acest dispozitiv și nu apari în clasament.'],
 sync:['Se conectează','','Mă conectez la server.'],
 on:['Online','on','Progresul se salvează în contul tău și îl vezi pe orice dispozitiv.'],
 offline:['Offline','err','Nu ai internet. Ce faci acum se trimite când revine conexiunea.'],
 err:['Eroare','err','Ultima salvare online nu a mers. Încerc din nou în curând.']
};
function setSync(s){SYNC=s;const [t,c]=SYNCS[s];const el=$('#sync');el.textContent=t;el.className='pill '+c;if(VIEW==='me'&&S&&!AUTH)renderMe()}

/* ---------- accounts ---------- */
async function onSession(session){
 const u=session?.user||null;
 if((u?.id||null)===(USER?.id||null)) return;
 if(!u){
  const had=!!USER; USER=null;
  if(had){S=null;OPEN=null;store.del(LS);AUTH=true;setAuthMode('in')}
  setSync('guest'); render(); return;
 }
 USER={id:u.id,email:u.email||''};
 AUTH=false; setSync('sync'); render();
 const {data,error}=await sb.from('states').select('data').eq('id',USER.id).maybeSingle();
 if(error){setSync(navigator.onLine?'err':'offline');return}
 const r=data&&data.data?norm(data.data):null;
 if(S&&S.uid&&S.uid!==USER.id){S=null;OPEN=null}
 if(r&&(!S||r.up>=num(S.up))){S=r;cacheLocal();setSync('on')}
 else if(S){S.uid=USER.id;save()}
 else setSync('on');
 render(); loadBoard(); loadSpots(); hcSync(true);
}
function setAuthMode(m){
 AMODE=m;
 $$('[data-am]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.am===m));
 const T={up:['Fă-ți cont','Contul îți păstrează progresul pe orice telefon, te pune în clasament și îți permite să publici locuri.','Creează cont'],
  in:['Intră în cont','Bine ai revenit.','Intră'],
  forgot:['Resetează parola','Îți trimitem un link pe email.','Trimite linkul'],
  reset:['Parolă nouă','Alege o parolă nouă pentru cont.','Salvează parola']}[m];
 $('#aT').textContent=T[0]; $('#aSub').textContent=T[1]; $('#aBtn').textContent=T[2];
 $('#aTabs').hidden=m==='forgot'||m==='reset';
 $('#aEmailL').hidden=m==='reset'; $('#aPassL').hidden=m==='forgot'; $('#aConsentL').hidden=m!=='up';
 $('#aPass').setAttribute('autocomplete',m==='in'?'current-password':'new-password');
 $('#aForgot').hidden=m!=='in';
 $('#aErr').hidden=true; $('#aMsg').hidden=true;
 $('#aSkip').textContent=S||m==='forgot'||m==='reset'?'Înapoi':'Continuă fără cont';
}
function openAuth(m){AUTH=true;setAuthMode(m);render();window.scrollTo(0,0)}
function authErr(e){
 const m=String(e?.message||e);
 if(/already registered|already been registered/i.test(m)) return 'Există deja un cont cu emailul ăsta. Intră în cont.';
 if(/invalid login/i.test(m)) return 'Email sau parolă greșită.';
 if(/not confirmed/i.test(m)) return 'Confirmă întâi emailul, din linkul primit.';
 if(/rate limit|too many/i.test(m)) return 'Prea multe încercări. Mai încearcă peste câteva minute.';
 if(/fetch|network/i.test(m)) return 'Nu ai internet.';
 return 'Nu a mers: '+m;
}
$('#authForm').onsubmit=async e=>{
 e.preventDefault();
 if(!sb) return;
 const email=$('#aEmail').value.trim(), pass=$('#aPass').value, btn=$('#aBtn');
 const fail=m=>{const x=$('#aErr');x.textContent=m;x.hidden=false}, info=m=>{const x=$('#aMsg');x.textContent=m;x.hidden=false};
 $('#aErr').hidden=true; $('#aMsg').hidden=true;
 if(AMODE!=='reset'&&!/^\S+@\S+\.\S+$/.test(email)) return fail('Scrie o adresă de email validă.');
 if(AMODE!=='forgot'&&pass.length<8) return fail('Parola trebuie să aibă cel puțin 8 caractere.');
 if(AMODE==='up'&&!$('#aConsent').checked) return fail('Ca să-ți facem cont, avem nevoie de acordul tău.');
 btn.disabled=true;
 const redirect=siteUrl();
 let res;
 try{
  if(AMODE==='up') res=await sb.auth.signUp({email,password:pass,options:{emailRedirectTo:redirect,data:{consent_at:new Date().toISOString()}}});
  else if(AMODE==='in') res=await sb.auth.signInWithPassword({email,password:pass});
  else if(AMODE==='forgot') res=await sb.auth.resetPasswordForEmail(email,{redirectTo:redirect});
  else res=await sb.auth.updateUser({password:pass});
 }catch(x){res={error:x}}
 btn.disabled=false;
 if(res.error) return fail(authErr(res.error));
 if(AMODE==='up'&&!res.data?.session) return info('Ți-am trimis un email de confirmare. Deschide linkul din el, apoi intră în cont.');
 if(AMODE==='forgot') return info('Dacă există un cont cu emailul ăsta, ți-am trimis un link de resetare.');
 $('#aPass').value='';
 AUTH=false; render();
 if(AMODE==='reset') return toast('Parola e schimbată.');
 if(res.data?.session) onSession(res.data.session);
};
$('#aSkip').onclick=()=>{if(AMODE==='forgot')return setAuthMode('in');if(!S)store.set(LSKIP,'1');AUTH=false;render()};
$('#aForgot').onclick=()=>setAuthMode('forgot');

async function logout(){
 if(dirty){clearTimeout(qt);await flush()}
 await sb.auth.signOut();
 onSession(null);
 toast('Ai ieșit din cont');
}
async function deleteAccount(){
 const id=USER.id;
 try{
  const {data}=await sb.storage.from('spots').list(id,{limit:1000});
  if(data&&data.length) await sb.storage.from('spots').remove(data.map(f=>id+'/'+f.name));
  const {error}=await sb.rpc('delete_me');
  if(error) throw error;
 }catch(e){return toast('Nu am putut șterge contul. Încearcă din nou.')}
 await sb.auth.signOut({scope:'local'});
 store.del(LS); store.del(LSKIP);
 onSession(null); toast('Contul a fost șters.');
}

/* ---------- shared data ---------- */
async function loadBoard(){
 if(!sb) return;
 try{
  const {data,error}=await sb.from('profiles').select('id,nk,lv,tot,tk,wk,wp,st').order('tot',{ascending:false}).limit(200);
  if(error) throw error;
  PL=data; bErr='';
 }catch(e){bErr='Clasamentul nu e disponibil acum.'}
 if(VIEW==='board'&&S&&!AUTH) renderBoard();
}
async function loadSpots(){
 if(!sb) return;
 try{
  const {data,error}=await sb.from('spots').select('id,author,nk,title,descr,url,photo,created_at').order('created_at',{ascending:false}).limit(100);
  if(error) throw error;
  SP=data.map(r=>({id:r.id,by:r.author,nk:r.nk,t:r.title,d:r.descr,u:r.url,photo:r.photo,at:Date.parse(r.created_at)}));
  sErr='';
 }catch(e){sErr='Locurile nu sunt disponibile acum.'}
 if(VIEW==='spots'&&S&&!AUTH) renderSpots();
}

/* ---------- rendering ---------- */
function ring(k,pct){
 const r=25,C=2*Math.PI*r,a=Math.max(0,Math.min(1,pct)),ang=(a*360-90)*Math.PI/180,c=Math.cos(ang),s=Math.sin(ang),f=x=>x.toFixed(1);
 return `<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle class="trk" cx="32" cy="32" r="${r}"/>${a>0?`<circle class="arc" cx="32" cy="32" r="${r}" stroke-dasharray="${f(a*C)} ${f(C)}" transform="rotate(-90 32 32)"/>`:''}<line class="tick" x1="${f(32+(r-4)*c)}" y1="${f(32+(r-4)*s)}" x2="${f(32+(r+4)*c)}" y2="${f(32+(r+4)*s)}"/><use class="ico" href="#${ICON[k]}" x="22" y="22" width="20" height="20"/></svg>`;
}
function dayWindow(){
 const n=new Date(),end=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),start=new Date(n.getFullYear(),n.getMonth(),n.getDate(),6),left=end-n;
 return {frac:Math.max(0,Math.min(1,left/(end-start))),txt:Math.floor(left/36e5)+' h '+Math.floor(left%36e5/6e4)+' min'};
}
function card(k,D,W){
 const L=S.lvl[k],g=goal(L),p=num(D[k]),st=streak(k),nd=need(L),xp=S.xp[k],ready=L<MAXL&&xp>=nd,open=OPEN===k,full=p>=g;
 let h=`<div class="sc${open?' open':''}" style="--c:var(--${k})"><button class="sch" data-open="${k}" aria-expanded="${open}"><span class="sct"><span class="scn">${NAME[k]}</span><span class="scl">Nivel ${L}/${MAXL}</span><span class="scs">${TIER[L-1]} · <svg><use href="#i-flame"/></svg>${st} ${st===1?'zi':'zile'}</span><span class="sr">${p} din ${g} puncte azi</span></span>${ring(k,p/g)}</button>`;
 if(open){
  const xr=L>=MAXL?'Nivel maxim':ready?'Proba de nivel e deblocată':'XP '+fmt(xp)+' / '+fmt(nd)+' până la nivelul '+(L+1);
  h+=`<div class="win"><div class="wt"><span>${full?'Inelul de azi e plin':'Fereastra de azi'}</span><svg><use href="#i-glass"/></svg></div>
  <div class="bar"><i style="width:${Math.round((full?1:W.frac)*100)}%"></i></div>
  <div class="wrow"><span>${full?'Mai poți strânge XP până la '+2*g+' puncte':'Mai ai '+W.txt+' ca să umpli inelul'}</span><span><b>${p}</b> / ${g} puncte</span></div>
  <div class="bar xp"><i style="width:${L>=MAXL?100:Math.round(Math.min(xp/nd,1)*100)}%"></i></div>
  <div class="wrow"><span>${xr}</span></div>
  <div class="wacts"><button class="mini" data-addk="${k}">Adaugă activitate</button>${ready?`<button class="mini ghost" data-test="${k}">Treci proba</button>`:''}</div></div>`;
 }
 return h+'</div>';
}

function renderHome(){
 const t=today(),D=dayR(t),[stTxt,stCol]=status();
 if(OPEN===null) OPEN=K.find(k=>num(D[k])<goal(S.lvl[k]))||'h';
 $('#phead').innerHTML=`<div class="phead"><div><div class="nk">${esc(S.nick)}</div><div class="status" style="color:${stCol}">${stTxt}</div></div><div class="ava" aria-hidden="true">${esc(S.nick.slice(0,1).toUpperCase())}</div></div>
  <div class="meta"><span>Nivel total <b>${sum(S.lvl)}</b></span><span><b>${fmt(sum(S.tot))}</b> puncte</span><span title="Zile la rând cu toate inelele pline"><svg><use href="#i-flame"/></svg><b>${fullStreak()}</b> zile complete</span></div>`;
 const W=dayWindow();
 $('#cards').innerHTML=K.map(k=>card(k,D,W)).join('');
 const steps=D.e.find(e=>e.a==='steps'),sg=Math.min(4000+1000*(S.lvl.s-1),12000),water=D.e.some(e=>e.a==='water'),b=bmi(S.kg,S.cm);
 $('#stepsNote').innerHTML=NATIVE?(HC.on?'Pașii vin singuri din Health Connect, de fiecare dată când deschizi aplicația.':HC.avail===null?'':'Pașii pot veni singuri din telefon. <button class="linkbtn" data-act="setup">Pornește-i într-un minut</button>')
  :isAndroid?'Aici scrii pașii de mână. În aplicația Lifebar pentru Android vin singuri din telefon. <button class="linkbtn" data-act="apkhelp">Ia aplicația</button>'
  :'Aici scrii pașii de mână. Citirea automată din telefon e în aplicația Lifebar pentru Android.';
 $('#bgrid').innerHTML=`<div class="tile" style="--c:var(--s)"><small>Pași azi</small><span class="v">${fmt(steps?steps.n:0)}</span><small>din ${fmt(sg)}</small></div>
  <div class="tile" style="--c:var(--h)"><small>Mese sănătoase</small><span class="v">${fmt(doneAmt('meal'))}</span><button class="mini" data-q="meal" data-n="1">+1 masă</button></div>
  <div class="tile" style="--c:var(--h)"><small>2 litri de apă</small><span class="v">${water?'Bifat':'Încă nu'}</span>${water?'':'<button class="mini" data-q="water" data-n="1">Bifează</button>'}</div>
  <div class="tile"><small>IMC</small><span class="v">${b?dec(b):'–'}</span><small>${S.kg?dec(S.kg)+' kg':'Adaugă greutatea în Profil'}</small></div>`;
 $('#quests').innerHTML=quests().map(q=>{
  const A=AC[q.a],have=doneAmt(q.a),done=have>=q.n,est=Math.round(q.n*A.r*mult(A.k));
  let act;
  if(done) act=`<span class="ok" aria-label="Gata"><svg><use href="#i-check"/></svg></span>`;
  else if(q.a==='steps') act=`<span class="tag">${fmt(have)} / ${fmt(q.n)}</span>`;
  else act=`<button class="mini" data-q="${q.a}" data-n="${q.n}">Gata</button>`;
  return `<li style="--c:var(--${A.k})"><span class="dot"></span><span class="qt">${esc(q.t)}<small>${NAME[A.k]} · +${est} puncte</small></span>${act}</li>`;
 }).join('');
 $('#tests').innerHTML=K.map(k=>{
  const L=S.lvl[k],nd=need(L),xp=S.xp[k];
  if(L>=MAXL) return `<li style="--c:var(--${k})"><span class="dot"></span><span class="qt"><b>${NAME[k]}</b><small>Ai atins nivelul maxim.</small></span></li>`;
  const ready=xp>=nd;
  return `<li style="--c:var(--${k})"><span class="dot"></span><span class="qt"><b>${NAME[k]} → nivel ${L+1}</b><small>${esc(test(k,L))}</small></span>${ready?`<button class="mini" data-test="${k}">Am trecut-o</button>`:`<span class="tag">încă ${fmt(nd-xp)} XP</span>`}</li>`;
 }).join('');
 $('#ladderBody').innerHTML=K.map(k=>{
  const L=S.lvl[k],items=[];
  for(let i=1;i<MAXL;i++) items.push(`<li class="${i<L?'done':i===L?'cur':''}"><b>Nivel ${i+1}</b>${esc(test(k,i))}</li>`);
  return `<h4 style="color:var(--${k})">${NAME[k]}${k==='s'&&S.low?' · impact redus până la nivelul 7':''}</h4><ol class="lad" style="--c:var(--${k})">${items.join('')}</ol>`;
 }).join('');
}

function renderLog(){
 $$('.pick button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===LK));
 $('#pickHelp').textContent=HELP[LK];
 const acts=ACT.filter(a=>a.k===LK&&!a.hid), groups=[...new Set(acts.map(a=>a.g))], D=dayR(today());
 $('#acts').innerHTML=groups.map(g=>`<h4>${g}</h4><div class="chips" style="--c:var(--${LK})">${acts.filter(a=>a.g===g).map(a=>`<button class="chip" data-a="${a.id}" aria-pressed="${LA===a.id}">${a.n}${a.b&&D.e.some(e=>e.a===a.id)?' ✓':''}</button>`).join('')}</div>`).join('');
 const es=[...D.e].reverse();
 $('#todayLog').innerHTML=es.length?es.map(e=>{const A=AC[e.a]||{n:e.a,k:'h',u:''};return `<li style="--c:var(--${A.k})"><span class="dot"></span><span class="qt">${esc(A.n)}${A.b?'':' · '+fmt(e.n)+' '+esc(A.u)}<small>${NAME[A.k]}</small></span><span class="pts">+${num(e.p)}</span><button class="x" data-del="${esc(e.id)}" aria-label="Șterge"><svg><use href="#i-x"/></svg></button></li>`}).join(''):'<li class="mut">Nimic încă azi. Alege o activitate de mai sus.</li>';
 updPrev();
}
function selectAct(a){
 LA=a; const A=AC[a];
 $('#actForm').hidden=false; $('#actForm').style.setProperty('--c','var(--'+A.k+')');
 $('#actName').textContent=A.n; $('#amtRow').hidden=!!A.b;
 $('#amt').value=a==='steps'?(dayR(today()).e.find(e=>e.a==='steps')?.n||A.d):A.d;
 $('#amt').step=A.st||1; $('#unit').textContent=A.u;
 $('#addBtn').textContent=A.b?'Bifează':a==='steps'?'Salvează pașii':'Adaugă';
 renderLog();
}
function updPrev(){
 if(!LA||!S) return;
 const A=AC[LA],n=A.b?1:num($('#amt').value),{p,capped}=calcPts(LA,n),m=mult(A.k);
 let t='≈ +'+p+' puncte '+NAME[A.k];
 if(m>1) t+=' · streak ×'+m.toFixed(2).replace('.',',');
 if(capped) t+=' · ai atins limita de azi';
 if(LA==='steps') t+=' · înlocuiește pașii de azi';
 if(A.b&&dayR(today()).e.some(e=>e.a===LA)) t='Ai bifat deja azi';
 $('#prev').textContent=t;
}

function renderBoard(){
 $$('[data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===BP));
 $$('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===BS));
 const mk=monday(today()), me={id:USER?.id||'me',...summary()};
 let rows=(PL||[]).filter(r=>r.id!==me.id);
 rows.push(me);
 const sc=r=>BP==='t'?(BS==='all'?num(r.tot):num(r.tk?.[BS])):(r.wk===mk?(BS==='all'?sum(r.wp):num(r.wp?.[BS])):0);
 rows.sort((a,b)=>sc(b)-sc(a));
 $('#board').innerHTML=rows.slice(0,100).map((r,i)=>`<li class="${r.id===me.id?'me':''}"><span class="rk">${i+1}</span><span><b>${esc(String(r.nk||'Jucător').slice(0,24))}${r.id===me.id?(USER||!sb?' (tu)':' (tu, fără cont)'):''}</b><span class="lvs">${K.map(k=>`<span style="color:var(--${k})">${NAME[k]} ${num(r.lv?.[k])||1}</span>`).join('')}</span></span><span class="pts">${fmt(sc(r))}</span></li>`).join('');
 const a=parseK(mk),b=parseK(addDays(mk,6)),f=x=>x.toLocaleDateString('ro-RO',{day:'numeric',month:'short'});
 let note=BP==='w'?'Săptămâna '+f(a)+' – '+f(b):'De la început';
 const extra=!sb?'Serverul nu e configurat încă, deci vezi doar profilul tău.':bErr?bErr:PL===null?'Se încarcă clasamentul…':!USER?'Fă-ți cont din Profil ca să te vadă și ceilalți.':rows.length<2?'Deocamdată ești singur aici. Trimite linkul prietenilor.':'';
 $('#bNote').textContent=extra?note+' · '+extra:note;
}

const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
function renderSpots(){
 const list=sb?(SP||[]):LOCALSP;
 if(sErr){$('#spots').innerHTML=`<p class="mut" style="margin-top:14px">${esc(sErr)}</p>`;return}
 if(sb&&SP===null){$('#spots').innerHTML='<p class="mut" style="margin-top:14px">Se încarcă locurile…</p>';return}
 if(!list.length){$('#spots').innerHTML=`<div class="card empty"><svg viewBox="0 0 24 24"><use href="#i-pin"/></svg><h3>Niciun loc încă</h3><p class="mut">Adaugă primul loc unde îți place să meditezi: o poză, câteva cuvinte și linkul din Google Maps.</p></div>`;return}
 const t=today();
 $('#spots').innerHTML=list.map(s=>{
  const img=typeof s.photo==='string'&&PHOTO_RE.test(s.photo)?PHOTO_BASE+s.photo:okImg(s.pd)?s.pd:'';
  const url=typeof s.u==='string'&&s.u.startsWith('https://')?s.u:'';
  const done=S?.ci?.[s.id]===t, mine=(USER&&s.by===USER.id)||(!sb&&s.by==='local');
  return `<article class="spot">${img?`<img src="${esc(img)}" alt="${esc(s.t)}" loading="lazy">`:`<div class="noimg"><svg viewBox="0 0 24 24"><use href="#i-pin"/></svg></div>`}<div class="b"><h3>${esc(s.t)}</h3>${s.d?`<p>${esc(s.d)}</p>`:''}<small>Adăugat de ${esc(String(s.nk||'cineva').slice(0,24))} · ${ago(s.at)}</small><div class="acts">${url?`<a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Deschide în Google Maps</a>`:''}<button class="btn" data-ci="${esc(s.id)}" ${done?'disabled':''}>${done?'Ai meditat aici azi':'Am meditat aici · +20 Focus'}</button>${mine?`<button class="btn ghost" data-delspot="${esc(s.id)}">Șterge</button>`:sb?`<button class="btn ghost" data-report="${esc(s.id)}">Raportează</button>`:''}</div></div></article>`;
 }).join('');
}

function renderAcct(){
 let h;
 if(!sb) h='<h3>Cont</h3><p class="mut">Serverul nu e configurat încă, așa că aplicația merge doar pe acest dispozitiv.</p>';
 else if(USER) h=`<h3>Cont</h3><p>Conectat ca <b>${esc(USER.email)}</b></p><div class="acts"><button class="btn ghost" data-act="logout">Ieși din cont</button><button class="btn ghost" data-act="delacct">Șterge contul</button></div>`;
 else h='<h3>Cont</h3><p class="mut">Fără cont, progresul stă doar pe acest telefon și nu apari în clasament.</p><div class="acts"><button class="btn" data-act="signup">Fă-ți cont</button><button class="btn ghost" data-act="signin">Am deja cont</button></div>';
 $('#acct').innerHTML=h;
}
function renderConn(){
 let h='<h3>Pași din telefon</h3>';
 if(NATIVE){
  if(HC.avail===false) h+='<p>Pașii vin din Health Connect, aplicația Google care adună datele de sănătate de pe telefon. Pe telefonul ăsta lipsește sau trebuie actualizată.</p><div class="acts"><button class="btn" data-act="g-hcinstall">Instalează Health Connect</button></div>';
  else if(HC.on) h+=`<p>Conectat la Health Connect. Pașii se iau singuri când deschizi aplicația, inclusiv cei de ieri.</p><p class="mut">Health Connect adună pașii din Samsung Health, Google Fit, Fitbit și din ceas. La Samsung Health, pornește sincronizarea cu Health Connect din setările lui.</p>${HC.err?'<p class="err">Ultima citire nu a mers: '+esc(HC.err)+'</p>':''}<div class="acts"><button class="btn ghost" data-act="hcsync">Citește acum</button><button class="btn ghost" data-act="hcdiag">Verifică pașii</button><button class="btn ghost" data-act="setup">Ghid de pornire</button></div>`;
  else h+='<p>Lasă Lifebar să citească pașii din Health Connect, ca să nu-i mai scrii de mână.</p><p class="mut">Lifebar citește doar numărul de pași. Nu citește și nu scrie nimic altceva.</p><div class="acts"><button class="btn" data-act="hc">Conectează Health Connect</button><button class="btn ghost" data-act="hcdiag">Verifică pașii</button></div>';
 }else if(isAndroid){
  h+=`<p>Pașii vin singuri din telefon doar în aplicația Lifebar pentru Android. Un site nu are voie să-i citească.</p><div class="acts"><a class="btn" href="${esc(APK)}">Descarcă aplicația</a><button class="btn ghost" data-act="apkhelp">Cum o instalez</button></div>`;
 }else{
  h+=`<p class="mut">Pe Android, pașii vin singuri din Health Connect în aplicația Lifebar pentru Android. O descarci din Profil, deschizând ${esc(SITE.replace(/^https?:\/\//,''))} pe telefon. Legătura cu Apple Health vine când aplicația apare în App Store.</p>`;
 }
 $('#conn').innerHTML=h;
}
function apkHelp(){
 sheet('Aplicația Lifebar pentru Android',[
  'Apasă „Descarcă”. Dacă Chrome întreabă, alege „Descarcă oricum”.',
  'Deschide fișierul lifebar.apk din notificare sau din Descărcări.',
  'Telefonul cere voie să instaleze aplicații din Chrome: apasă Setări, pornește „Permite din această sursă”, apoi revino.',
  'Apasă Instalează. Dacă apare Play Protect, alege „Mai multe detalii”, apoi „Instalează oricum”.',
  'Deschide Lifebar, intră în cont și apasă „Conectează Health Connect” din Profil.'
 ],'Aplicația nu e încă în Google Play, de aceea Android cere aceste confirmări. Progresul stă în cont, deci folosești același cont și pe site, și în aplicație.','Descarcă',()=>{location.href=APK});
}

/* ---------- steps from Health Connect (Android app) ---------- */
const LHC='lifebar.hc';
const HC={avail:null,on:false,at:0,busy:false,err:''};
async function hcInit(){
 if(!Health) return;
 try{HC.avail=!!(await Health.isAvailable()).available}catch(e){HC.avail=false}
 if(HC.avail&&store.get(LHC)==='1'){
  try{const s=await Health.checkAuthorization({read:['steps']});HC.on=(s.readAuthorized||[]).includes('steps')}catch(e){HC.on=false}
  if(!HC.on) store.del(LHC);
 }
 if(HC.avail===false||(store.get(LSETUP)==='done'&&!HC.on)) planReminder(false);
 render();
 hcSync(true);
}
const errMsg=e=>String(e&&e.message||e||'eroare necunoscută').slice(0,200);
// Pașii dintr-un interval, pe două căi:
// 1) totalul calculat de Health Connect (fără dubluri între telefon și ceas);
// 2) înregistrările una câte una, adunate pe fiecare aplicație-sursă; se ia sursa cu cei mai mulți pași.
// Folosim valoarea mai mare, ca să nu rămână 0 dacă una dintre căi nu merge.
async function hcSteps(start,end,full){
 const range={dataType:'steps',startDate:start.toISOString(),endDate:end.toISOString()};
 const out={n:0,agg:null,raw:null,src:{},top:'',count:0,err:''};
 try{
  const r=await Health.queryAggregated({...range,bucket:'day',aggregation:'sum'});
  out.agg=Math.round((r.samples||[]).reduce((a,x)=>a+num(x.value),0));
 }catch(e){out.err='Total: '+errMsg(e)}
 if(full||!out.agg){
  try{
   const r=await Health.readSamples({...range,limit:5000});
   for(const s of r.samples||[]){
    const dev=s.sourceName&&s.sourceName!==s.sourceId?' ('+s.sourceName+')':'';
    const k=appName(s.sourceId)+dev;out.src[k]=(out.src[k]||0)+num(s.value);out.count++;
   }
   const v=Object.entries(out.src).sort((x,y)=>y[1]-x[1]);
   out.raw=v.length?Math.round(v[0][1]):0; out.top=v.length?v[0][0]:'';
  }catch(e){out.err+=(out.err?' · ':'')+'Înregistrări: '+errMsg(e)}
 }
 out.n=Math.max(out.agg||0,out.raw||0);
 return out;
}
// Citește pașii de azi și de ieri. Pune pașii doar dacă sunt mai mulți decât cei scriși deja.
async function hcSync(force){
 if(!HC.on||!S||HC.busy) return 0;
 if(!force&&Date.now()-HC.at<60000) return 0;
 HC.busy=true; HC.at=Date.now();
 let n=0;
 try{
  const now=new Date(), t0=new Date(now.getFullYear(),now.getMonth(),now.getDate()), y0=new Date(t0);
  y0.setDate(y0.getDate()-1);
  const y=addDays(today(),-1), yr=await hcSteps(y0,t0), yc=S.days[y]?.e.find(e=>e.a==='steps');
  if(yr.n>0&&(!yc||yr.n>num(yc.n))) log('steps',yr.n,{day:y,src:'hc',quiet:true});
  const tr=await hcSteps(t0,now);
  n=tr.n; HC.err=tr.n?'':tr.err;
  const c=dayR(today()).e.find(e=>e.a==='steps');
  if(n>0&&(!c||n>num(c.n))) log('steps',n,{src:'hc',quiet:true});
  // Dimineața ajung și pașii de ieri; de la prânz încolo așteptăm pași de azi.
  planReminder(n>0||(yr.n>0&&now.getHours()<12));
 }catch(e){HC.err=errMsg(e)}
 HC.busy=false;
 if(VIEW==='me'&&S&&!AUTH) renderConn();
 return n;
}
// Ecranul „Verifică pașii”: arată exact ce vede Lifebar în Health Connect.
async function hcDiag(){
 if(!Health) return;
 toast('Verific Health Connect…');
 const L=[];
 let avail=null, granted=null;
 try{const a=await Health.isAvailable();avail=!!a.available;L.push('Health Connect: '+(avail?'găsit pe telefon.':'indisponibil ('+(a.reason||'motiv necunoscut')+').'))}catch(e){L.push('Health Connect: nu răspunde ('+errMsg(e)+').')}
 if(avail){
  try{const s=await Health.checkAuthorization({read:['steps']});granted=(s.readAuthorized||[]).includes('steps');L.push('Acces la pași: '+(granted?'da.':'nu. Apasă „Conectează Health Connect” și permite Pași.'))}catch(e){L.push('Acces la pași: nu pot verifica ('+errMsg(e)+').')}
 }
 let r=null;
 if(avail&&granted!==false){
  const now=new Date(), t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  r=await hcSteps(t0,now,true);
  L.push('Totalul de azi din Health Connect: '+(r.agg===null?'nu a mers':fmt(r.agg)+' pași')+'.');
  const src=Object.entries(r.src).sort((a,b)=>b[1]-a[1]);
  L.push(r.count?'Înregistrări de azi: '+r.count+'. Pe aplicații: '+src.map(([k,v])=>k+' '+fmt(v)).join(', ')+'.':'Înregistrări de azi: niciuna. Nicio aplicație nu a trimis pași în Health Connect azi.');
  if(r.err) L.push('Eroare: '+r.err);
 }
 let tip='';
 if(avail===false) tip='Instalează sau actualizează Health Connect din Google Play, apoi revino.';
 else if(granted===false) tip='Lifebar nu are voie să citească pașii. Apasă „Conectează Health Connect” din Profil.';
 else if(r&&r.err&&!r.count&&!r.agg) tip='Health Connect a refuzat citirea. Deschide Setări Health Connect → Aplicații → Lifebar, verifică dacă Pași e permis, apoi încearcă din nou.';
 else if(r&&!r.count&&!r.agg) tip='Aplicația în care vezi pașii nu îi trimite în Health Connect. În Samsung Health: Setări → Health Connect, apoi permite-i să scrie Pași. În Google Fit: Profil → Setări → Health Connect. Deschide apoi Samsung Health sau Google Fit o dată, ca să trimită pașii, și revino aici.';
 else if(r&&r.count&&!r.agg) tip='Health Connect are pașii, dar nu îi pune în total. Lifebar îi ia acum direct din înregistrări. Poți verifica în Health Connect: Date și acces → Pași → Prioritatea aplicațiilor.';
 else tip='Totul pare în regulă. Dacă cifra diferă de cea din aplicația ta de sănătate, aceea mai are pași netrimiși în Health Connect; se actualizează în câteva minute.';
 HC.at=0; hcSync(true);
 sheet('Verificarea pașilor',L,tip,'Setări Health Connect',()=>Health.openHealthConnectSettings().catch(()=>toast('Caută „Health Connect” în Google Play.')));
}

/* ---------- first-run guide (Android app) ---------- */
const FIT=[
 {pkg:'com.sec.android.app.shealth',name:'Samsung Health',how:['Apasă „Deschide Samsung Health”.','Sus, în dreapta, apasă ⋮ sau ≡, apoi Setări.','Intră la Health Connect și permite-i lui Samsung Health să scrie Pași. Poți alege și „Permite tot”.','Revino în Lifebar. Verific singur dacă au venit pașii.']},
 {pkg:'com.google.android.apps.fitness',name:'Google Fit',how:['Apasă „Deschide Google Fit”.','Jos, apasă Profil, apoi rotița de setări de sus.','Apasă „Gestionează Health Connect” și pornește sincronizarea.','Revino în Lifebar. Verific singur dacă au venit pașii.']},
 {pkg:'com.fitbit.FitbitMobile',name:'Fitbit',how:['Apasă „Deschide Fitbit”.','Apasă poza ta de profil, apoi Setări aplicație.','Intră la Health Connect și pornește sincronizarea.','Revino în Lifebar. Verific singur dacă au venit pașii.']}
];
const FITX=['Deschide aplicația în care vezi pașii.','Caută în setările ei „Health Connect”.','Permite-i să scrie Pași în Health Connect.','Revino în Lifebar. Verific singur dacă au venit pașii.'];
const APPN={'com.google.android.apps.healthdata':'Health Connect','com.xiaomi.wearable':'Mi Fitness','com.huawei.health':'Huawei Health'};
function appName(p){const a=FIT.find(x=>x.pkg===p);return a?a.name:APPN[p]||p||'necunoscut'}
const G={open:false,auto:false,want:false,apps:null,app:'',steps:0,day:'',src:'',err:'',denied:false,perm:'',busy:false,timer:0,now:0};
const notifOn=()=>store.get(LNOTIF)==='1'&&G.perm==='granted';
async function openSetup(){
 if(!NATIVE||!Health) return;
 if(!S||AUTH){G.want=true;return}
 G.want=false; G.auto=true;
 if(G.open) return;
 G.open=true; G.err=''; G.denied=false; G.now=0; G.steps=0; G.day=''; G.src='';
 render(); $('#setup').scrollTo(0,0);
 if(G.apps===null){
  G.apps=[];
  if(Launch) for(const a of FIT){try{if((await Launch.canOpenUrl({url:a.pkg})).value)G.apps.push(a.pkg)}catch(e){}}
  if(!G.app) G.app=G.apps[0]||'';
 }
 await gRefresh();
}
// Reverifică tot, de exemplu când revii în Lifebar din Samsung Health sau din Health Connect.
async function gRefresh(){
 if(!G.open) return;
 try{HC.avail=!!(await Health.isAvailable()).available}catch(e){HC.avail=false}
 if(HC.avail){
  try{const r=await Health.checkAuthorization({read:['steps']});HC.on=(r.readAuthorized||[]).includes('steps')}catch(e){}
  if(HC.on) store.set(LHC,'1');
 }
 if(Notif){try{G.perm=(await Notif.checkPermissions()).display}catch(e){G.perm=''}}
 renderSetup();
 gCheck();
}
// Caută pași de azi, apoi de ieri. Cât timp nu vin, reîncearcă la 5 secunde.
async function gCheck(){
 if(!G.open||!HC.on||G.busy||G.steps>0) return gTimer();
 G.busy=true;
 try{
  const now=new Date(), t0=new Date(now.getFullYear(),now.getMonth(),now.getDate()), y0=new Date(t0);
  y0.setDate(y0.getDate()-1);
  let r=await hcSteps(t0,now,true), day='azi';
  if(!r.n){const ry=await hcSteps(y0,t0,true);if(ry.n){r=ry;day='ieri'}}
  G.err=r.n?'':r.err;
  if(r.n){G.steps=r.n;G.day=day;G.src=r.top.replace(/ \(.*\)$/,'');HC.at=0;hcSync(true);toast('Merge! Pașii vin din telefon.')}
 }catch(e){G.err=errMsg(e)}
 G.busy=false;
 renderSetup(); gTimer();
}
function gTimer(){
 clearTimeout(G.timer);
 if(G.open&&HC.on&&!G.steps&&!document.hidden) G.timer=setTimeout(gCheck,5000);
}
function closeSetup(){
 G.open=false; clearTimeout(G.timer);
 store.set(LSETUP,G.steps>0?'done':'later');
 render();
}
function renderSetup(){
 $('#setup').hidden=!(G.open&&S&&!AUTH);
 if(!G.open) return;
 const s1=!!(HC.avail&&HC.on), s3=G.steps>0, s4=!Notif||store.get(LNOTIF)==='0'||notifOn();
 const now=!s1?1:!s3?2:!s4?4:0;
 const app=FIT.find(x=>x.pkg===G.app)||null;
 const li=(n,st,title,sub,body)=>`<li class="gs ${st}" data-gs="${n}"><div class="gh"><span class="gn" aria-hidden="true">${st==='done'?'✓':n}</span><span><b>${title}</b>${sub?'<small>'+sub+'</small>':''}</span></div>${body?'<div class="gb">'+body+'</div>':''}</li>`;
 let h='', b='';
 // 1. Lifebar are voie să citească pașii
 if(!s1){
  if(HC.avail===null) b='<p class="wait"><i class="pulse"></i>Caut Health Connect pe telefon…</p>';
  else if(!HC.avail) b='<p>Pașii trec prin Health Connect, aplicația Google pentru datele de sănătate. Pe telefonul tău lipsește sau trebuie actualizată.</p><div class="acts"><button class="btn" data-act="g-hcinstall">Instalează Health Connect</button></div><small>După instalare, revino aici.</small>';
  else b='<p>Apasă butonul, apoi în fereastra Health Connect pornește Pași și apasă Permite. Lifebar citește doar numărul de pași.</p><div class="acts"><button class="btn" data-act="g-perm">Permite pașii</button></div>'
   +(G.denied?'<p class="err">Accesul nu a fost dat. Dacă fereastra nu mai apare, deschide Setări Health Connect → Permisiuni aplicații → Lifebar și pornește Pași.</p><div class="acts"><button class="btn ghost" data-act="hcset">Setări Health Connect</button></div>':'');
 }
 h+=li(1,s1?'done':'now','Dă-i voie lui Lifebar la pași',s1?'Acces dat în Health Connect.':'',b);
 // 2. aplicația de pași îi trimite în Health Connect
 b='';
 if(s1&&!s3){
  if(G.apps&&G.apps.length>1) b+='<div class="segc">'+G.apps.map(p=>`<button data-gapp="${esc(p)}" aria-pressed="${p===G.app}">${esc(appName(p))}</button>`).join('')+'</div>';
  b+='<ol class="steps">'+(app?app.how:FITX).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
  b+='<div class="acts">'+(app?`<button class="btn" data-act="g-open">Deschide ${esc(app.name)}</button>`:'')+'<button class="btn ghost" data-act="hcset">Setări Health Connect</button></div>';
  b+='<small>Numele meniurilor pot diferi puțin de la o versiune la alta.</small>';
 }
 h+=li(2,s3?'done':s1?'now':'todo',esc(app?app.name:'Aplicația ta de pași')+' trimite pașii',s3?'Merge.':'',b);
 // 3. verificare
 b='';
 if(s1&&!s3){
  b='<p class="wait"><i class="pulse"></i>Aștept pașii. Verific singur la câteva secunde.</p><small>'+(app?esc(app.name)+' trimite pașii când îl deschizi sau la câteva minute.':'Pașii ajung când aplicația ta îi trimite, de obicei în câteva minute.')+' Dacă azi ai 0 pași, fă câțiva cu telefonul la tine.</small>'
   +(G.err?'<p class="err">Ultima verificare nu a mers: '+esc(G.err)+'</p>':'')
   +'<div class="acts"><button class="btn ghost" data-act="g-check">Verifică acum</button><button class="btn ghost" data-act="hcdiag">Vezi detalii</button></div>';
 }
 h+=li(3,s3?'done':s1?'now':'todo','Verific că ajung pașii',s3?'Am primit '+fmt(G.steps)+' pași de '+G.day+(G.src?', de la '+esc(G.src):'')+'.':'',b);
 // 4. anunțul
 if(Notif){
  b='';
  if(now===4) b='<p>Dacă într-o zi nu mai ajung pași în Lifebar, telefonul îți arată o notificare care te aduce aici. Doar atât.</p><div class="acts"><button class="btn" data-act="g-notif">Pornește anunțul</button><button class="btn ghost" data-act="g-nonotif">Nu, mulțumesc</button></div>'
   +(G.perm==='denied'?'<p class="err">Notificările sunt oprite pentru Lifebar. Pornește-le din Setări → Aplicații → Lifebar → Notificări, apoi apasă din nou.</p>':'');
  h+=li(4,s4?'done':now===4?'now':'todo','Anunță-mă dacă pașii se opresc',s4?(notifOn()?'Pornit.':'Fără anunțuri.'):'',b);
 }
 $('#gSteps').innerHTML=h;
 $('#gAll').hidden=!!now;
 $('#gDone').hidden=!s3; $('#gLater').hidden=s3;
 if(now&&G.now&&now!==G.now){const el=$(`[data-gs="${now}"]`);if(el)el.scrollIntoView({block:'center',behavior:'smooth'})}
 G.now=now;
}
async function gPerm(){
 let r;
 try{r=await Health.requestAuthorization({read:['steps']})}catch(e){return toast('Nu am putut deschide Health Connect.')}
 HC.on=(r.readAuthorized||[]).includes('steps');
 G.denied=!HC.on;
 if(HC.on){store.set(LHC,'1');toast('Acces dat. Acum verific pașii.')}
 renderSetup(); gCheck();
}
async function openApp(url){
 if(!Launch) throw new Error('fără AppLauncher');
 const r=await Launch.openUrl({url});
 if(!r.completed) throw new Error('nu s-a deschis');
}
function hcInstall(){
 Health.openHealthConnectSettings()
  .catch(()=>openApp('market://details?id=com.google.android.apps.healthdata'))
  .catch(()=>{location.href='https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata'});
}
async function gNotif(){
 try{G.perm=(await Notif.requestPermissions()).display}catch(e){G.perm='denied'}
 if(G.perm==='granted'){store.set(LNOTIF,'1');toast('Anunțul e pornit.');HC.at=0;hcSync(true)}
 renderSetup();
}
// Anunțul „pașii nu mai vin”. Telefonul nu poate citi pașii cu Lifebar închis, așa că anunțul
// se programează pentru a doua zi la prânz când Lifebar nu vede pași și se anulează când îi vede.
const REM=7001;
const notifChannel=()=>Notif.createChannel({id:'pasi',name:'Pașii din telefon',description:'Anunț când pașii nu mai ajung în Lifebar',importance:3,visibility:1});
async function planReminder(ok){
 if(!Notif||store.get(LNOTIF)!=='1') return;
 try{
  if(ok){await Notif.cancel({notifications:[{id:REM}]});return}
  const {notifications=[]}=await Notif.getPending();
  if(notifications.some(x=>x.id===REM)) return;
  await notifChannel();
  const at=new Date(); at.setDate(at.getDate()+1); at.setHours(12,0,0,0);
  await Notif.schedule({notifications:[{id:REM,channelId:'pasi',title:'Pașii nu mai ajung în Lifebar',
   body:HC.on?'De ieri n-a venit niciun pas din telefon. Atinge și verificăm împreună într-un minut.':'Lifebar nu are voie să citească pașii. Atinge ca să repornești legătura.',
   schedule:{at,allowWhileIdle:true},extra:{go:'setup'}}]});
 }catch(e){}
}

function renderMe(){
 renderAcct();
 renderConn();
 const b=bmi(num($('#pKg').value),num($('#pCm').value));
 $('#pBmi').textContent=b?'IMC '+dec(b)+(b>=30?'. Traseul cu impact redus e recomandat.':'.'):'';
 $('#pSync').textContent=SYNCS[SYNC][2];
}
function fillProf(){$('#pNick').value=S.nick;$('#pKg').value=S.kg||'';$('#pCm').value=S.cm||'';$('#pLow').checked=S.low}

/* ---------- install on the phone ---------- */
const UA=navigator.userAgent;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=/android/i.test(UA);
const inApp=/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Messenger|Line\/|Snapchat|TikTok|musical_ly|Bytedance|GitHub|Telegram|; wv\)/i.test(UA);
const iosOther=isIOS&&/CriOS|FxiOS|EdgiOS|OPiOS/.test(UA);
const siteUrl=()=>NATIVE?SITE:location.origin+location.pathname;
function instInfo(){
 if(NATIVE||standalone()) return null;
 if(inApp&&(isIOS||isAndroid)) return {t:'Ești în browserul altei aplicații. Deschide Lifebar în '+(isIOS?'Safari':'Chrome')+' ca să-l poți pune pe ecran.',b:'Arată-mi cum'};
 if(deferredPrompt) return {t:isIOS||isAndroid?'Pune Lifebar pe ecranul telefonului, ca pe o aplicație.':'Instalează Lifebar ca aplicație pe calculator.',b:'Instalează'};
 if(isIOS||isAndroid) return {t:'Pune Lifebar pe ecranul telefonului, ca pe o aplicație.',b:'Arată-mi cum'};
 return null;
}
function renderInstall(){
 const I=instInfo();
 $$('[data-inst]').forEach(el=>{
  const show=!!I&&(el.id!=='install'||(!!S&&!AUTH&&!store.get(LINST)));
  el.hidden=!show;
  if(!show) return;
  el.querySelector('[data-inst-t]').textContent=I.t;
  el.querySelector('[data-inst-b]').textContent=I.b;
 });
 const st=NATIVE||standalone();
 $('#pInstTxt').textContent=NATIVE?'Folosești aplicația Lifebar pentru Android. Trimite linkul prietenilor ca să vă vedeți în clasament.':st?'Lifebar e instalat pe acest telefon.'+(isAndroid?' Ține apăsat pe iconiță pentru scurtături: Adaugă activitate, Locuri și Clasament.':'')
  :I?I.t:'Pe telefon, deschide '+siteUrl().replace(/^https?:\/\//,'')+' în Chrome (Android) sau Safari (iPhone) și pune aplicația pe ecran de acolo.';
 $('#pInstBtn').hidden=st;
 $('#pInstBtn').textContent=!I?'Cum o pun pe telefon':I.b==='Instalează'?'Instalează aplicația':I.b;
}
async function install(){
 if(deferredPrompt&&!inApp){
  const p=deferredPrompt;deferredPrompt=null;
  p.prompt();
  let ch=null;try{ch=await p.userChoice}catch(e){}
  renderInstall();
  if(ch&&ch.outcome==='accepted') toast('Gata! Găsești Lifebar pe ecranul telefonului.');
  return;
 }
 const why='Browserul din WhatsApp, Instagram sau Facebook nu poate pune aplicații pe ecran.';
 if(inApp&&isAndroid) return sheet('Deschide în Chrome',['Apasă butonul de mai jos ca să deschizi Lifebar în Chrome.','Dacă nu se întâmplă nimic, apasă meniul ⋮ din colțul de sus și alege „Deschide în Chrome” sau „Deschide în browser”.','În Chrome, apasă Instalează.'],why,'Deschide în Chrome',()=>{location.href='intent://'+location.host+location.pathname+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(siteUrl())+';end'});
 if(inApp&&isIOS) return sheet('Deschide în Safari',['Apasă butonul ⋯ sau iconița cu busola din colțul ecranului.','Alege „Deschide în Safari”.','În Safari, apasă Share, apoi „Adaugă pe ecranul principal”.'],why);
 if(iosOther) return sheet('Pune Lifebar pe ecran',['Apasă butonul Share, pătratul cu săgeată în sus, de lângă bara de adresă.','Alege „Adaugă pe ecranul principal”. Dacă nu apare, deschide linkul în Safari.','Apasă „Adaugă”.'],'Apoi deschide Lifebar din iconița de pe ecran.');
 if(isIOS) return sheet('Pune Lifebar pe ecran',['Apasă butonul Share din Safari: pătratul cu săgeată în sus. Pe iOS 26 îl găsești în meniul ⋯ din bara de jos.','Derulează și alege „Adaugă pe ecranul principal”.','Apasă „Adaugă”.'],'Apoi deschide Lifebar din iconița de pe ecran. Pornește pe tot ecranul, ca o aplicație.');
 if(isAndroid) return sheet('Pune Lifebar pe ecran',['Apasă meniul ⋮ din colțul din dreapta sus al Chrome.','Alege „Instalează aplicația” sau „Adaugă pe ecranul de pornire”.','Confirmă cu „Instalează”.'],'Pe Samsung Internet: meniul ≡, apoi „Adaugă pagina la” și „Ecran de pornire”.');
 return sheet('Pune Lifebar pe telefon',['Deschide pe telefon '+siteUrl().replace(/^https?:\/\//,'')+'. Cel mai simplu e să-ți trimiți linkul cu butonul „Trimite linkul”.','Pe Android, în Chrome: apasă Instalează.','Pe iPhone, în Safari: Share, apoi „Adaugă pe ecranul principal”.'],'Pe calculator, în Chrome sau Edge, poți instala Lifebar din iconița de instalare din bara de adresă.');
}
async function share(){
 const url=siteUrl(), text='Hai în Lifebar: Health, Stamina și Focus din sport, mâncat sănătos și meditație. Vezi cine urcă mai repede în clasament.';
 if(navigator.share){try{await navigator.share({title:'Lifebar',text,url})}catch(e){}return}
 try{await navigator.clipboard.writeText(url);toast('Linkul e copiat. Lipește-l într-un mesaj.')}catch(e){toast(url)}
}

function render(){
 $('#auth').hidden=!AUTH;
 $('#onb').hidden=AUTH||!!S;
 if(NATIVE&&S&&!AUTH&&!G.open&&(G.want||(!G.auto&&HC.avail!==null&&!store.get(LSETUP)))) openSetup();
 renderSetup();
 renderInstall();
 if(!S||AUTH) return;
 ({home:renderHome,log:renderLog,board:renderBoard,spots:renderSpots,me:renderMe})[VIEW]();
}
function go(v){
 VIEW=v;
 $$('.view').forEach(x=>x.hidden=x.id!=='v-'+v);
 $$('.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===v?'page':'false'));
 if(v==='me'&&S) fillProf();
 if(v==='board') loadBoard();
 if(v==='spots') loadSpots();
 render(); window.scrollTo(0,0);
}

/* ---------- ui helpers ---------- */
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.tm);toast.tm=setTimeout(()=>t.hidden=true,2800)}
function ask(title,body,sm,ok,no,fn){
 $('#mT').textContent=title;$('#mB').textContent=body;$('#mB').hidden=false;$('#mL').hidden=true;$('#mS').textContent=sm;
 $('#mOk').hidden=false;$('#mOk').textContent=ok;$('#mNo').textContent=no;$('.mrow').classList.remove('one');
 $('#modal').hidden=false;$('#mOk').focus();
 $('#mOk').onclick=()=>{closeM();fn()};
}
function sheet(title,steps,sm,ok,fn){
 $('#mT').textContent=title;$('#mB').hidden=true;$('#mS').textContent=sm||'';
 $('#mL').innerHTML=steps.map(s=>`<li>${esc(s)}</li>`).join('');$('#mL').hidden=false;
 $('#mOk').hidden=!ok;$('#mNo').textContent=ok?'Închide':'Am înțeles';$('.mrow').classList.toggle('one',!ok);
 if(ok){$('#mOk').textContent=ok;$('#mOk').onclick=()=>{closeM();fn()}}
 $('#modal').hidden=false;(ok?$('#mOk'):$('#mNo')).focus();
}
function closeM(){$('#modal').hidden=true}
$('#mNo').onclick=closeM;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden)closeM()});

/* ---------- onboarding ---------- */
const prev3=[['h',.35],['s',.6],['f',.85]].map(([k,p])=>`<div class="pvi" style="--c:var(--${k})">${ring(k,p)}<span>${NAME[k]}</span></div>`).join('');
$('#preview').innerHTML=prev3; $('#aPreview').innerHTML=prev3;
$('#assess').innerHTML=K.map(k=>`<fieldset style="--c:var(--${k})"><legend><svg><use href="#${ICON[k]}"/></svg>${NAME[k]}</legend><p class="mut">${ASSESS[k].q}</p><div class="opts">${ASSESS[k].o.map(([t,v],i)=>`<label class="opt"><input type="radio" name="a${k}" value="${v}"${i===1?' checked':''}><span>${t}</span></label>`).join('')}</div></fieldset>`).join('');
function onbBmi(){
 const b=bmi(num($('#oKg').value),num($('#oCm').value));
 $('#oBmi').textContent=!b?'':b>=30?'IMC '+dec(b)+'. Pornim Stamina pe traseul cu impact redus (mers, bicicletă, înot) ca să-ți protejăm genunchii. Dacă ai probleme de sănătate, vorbește întâi cu un medic.':'IMC '+dec(b)+'.';
}
$('#oKg').oninput=onbBmi;$('#oCm').oninput=onbBmi;
$('#onbForm').onsubmit=e=>{
 e.preventDefault();
 const nick=$('#oNick').value.trim().slice(0,24);
 if(!nick){const x=$('#oErr');x.textContent='Alege un nume de jucător.';x.hidden=false;return $('#oNick').focus()}
 const lv={};K.forEach(k=>lv[k]=Number(document.querySelector(`input[name=a${k}]:checked`)?.value||1));
 S=fresh(nick,num($('#oKg').value),num($('#oCm').value),lv);
 OPEN=null; save(); go('home'); toast('Profil creat. Prima misiune te așteaptă.');
};

/* ---------- events ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.closest('#modal'))return;
 const d=b.dataset;
 if(d.v) return go(d.v);
 if(d.am) return setAuthMode(d.am);
 if(d.open){OPEN=OPEN===d.open?'':d.open;return renderHome()}
 if(d.addk){LK=d.addk;LA=null;$('#actForm').hidden=true;return go('log')}
 if(d.k){LK=d.k;LA=null;$('#actForm').hidden=true;return renderLog()}
 if(d.a) return selectAct(d.a);
 if(d.q) return log(d.q,num(d.n));
 if(d.del) return rm(d.del);
 if(d.test){const k=d.test,L=S.lvl[k];return ask('Proba pentru '+NAME[k]+' nivel '+(L+1),test(k,L),'Fii sincer, proba e pentru tine. Mai târziu, un prieten va putea confirma proba sau vei putea atașa un video scurt.','Am trecut-o','Încă nu',()=>passTest(k))}
 if(d.p){BP=d.p;return renderBoard()}
 if(d.s){BS=d.s;return renderBoard()}
 if(d.ci) return checkin(d.ci);
 if(d.delspot) return delSpot(d.delspot);
 if(d.report) return report(d.report);
 if(d.gapp){G.app=d.gapp;return renderSetup()}
 if(d.act==='install') return install();
 if(d.act==='hc'||d.act==='setup') return openSetup();
 if(d.act==='g-perm') return gPerm();
 if(d.act==='g-hcinstall') return hcInstall();
 if(d.act==='g-open'){const a=FIT.find(x=>x.pkg===G.app);return a&&openApp(a.pkg).catch(()=>toast('Nu am putut deschide '+a.name+'. Deschide-l din meniul telefonului.'))}
 if(d.act==='g-check'){G.err='';return gCheck()}
 if(d.act==='g-notif') return gNotif();
 if(d.act==='g-nonotif'){store.set(LNOTIF,'0');return renderSetup()}
 if(d.act==='hcsync') return hcSync(true).then(n=>toast(!HC.on?'Health Connect nu e conectat.':n?'Azi: '+fmt(n)+' pași în Health Connect.':HC.err?'Citirea pașilor nu a mers. Apasă „Verifică pașii”.':'Health Connect nu are pași de azi. Apasă „Verifică pașii”.'));
 if(d.act==='hcdiag') return hcDiag();
 if(d.act==='hcset') return Health&&Health.openHealthConnectSettings().catch(()=>toast('Caută „Health Connect” în Google Play.'));
 if(d.act==='apkhelp') return apkHelp();
 if(d.act==='share') return share();
 if(d.act==='signup') return openAuth('up');
 if(d.act==='signin') return openAuth('in');
 if(d.act==='logout') return logout();
 if(d.act==='delacct') return ask('Ștergi contul?','Se șterg definitiv contul, progresul, profilul din clasament, locurile și pozele tale. Nu se poate anula.','','Șterge contul','Renunță',deleteAccount);
});
$('#minus').onclick=()=>{const A=AC[LA];$('#amt').value=Math.max(0,num($('#amt').value)-(A.st||1));updPrev()};
$('#plus').onclick=()=>{const A=AC[LA];$('#amt').value=num($('#amt').value)+(A.st||1);updPrev()};
$('#amt').oninput=updPrev;
$('#actForm').onsubmit=e=>{e.preventDefault();if(LA)log(LA,$('#amt').value)};
$('#stepsForm').onsubmit=e=>{e.preventDefault();const v=num($('#stepsIn').value);if(v<=0)return toast('Scrie câți pași ai azi');log('steps',v);$('#stepsIn').value=''};
$('#profForm').onsubmit=e=>{
 e.preventDefault();
 const nick=$('#pNick').value.trim().slice(0,24);if(!nick)return toast('Alege un nume de jucător');
 S.nick=nick;S.kg=num($('#pKg').value);S.cm=num($('#pCm').value);S.low=$('#pLow').checked;
 save();renderMe();toast('Salvat');
};
$('#pKg').oninput=renderMe;$('#pCm').oninput=renderMe;
$('#resetBtn').onclick=()=>ask('Ștergi tot progresul?','Nivelurile, punctele și jurnalul se șterg definitiv. Contul și locurile publicate rămân.','','Șterge tot','Renunță',async()=>{
 if(sb&&USER){try{await sb.from('states').delete().eq('id',USER.id);await sb.from('profiles').delete().eq('id',USER.id)}catch(e){}}
 S=null;OPEN=null;store.del(LS);
 go('home');
});
$('#instX').onclick=()=>{store.set(LINST,'1');renderInstall()};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;renderInstall()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;renderInstall()});
window.addEventListener('online',()=>{if(USER&&S){dirty=true;flush()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;hcSync();if(G.open)gRefresh()});
$('#gDone').onclick=closeSetup; $('#gLater').onclick=closeSetup;
if(Notif) Notif.addListener('localNotificationActionPerformed',e=>{if(e&&e.notification&&e.notification.extra&&e.notification.extra.go==='setup')openSetup()}).catch(()=>{});
if(AppP){
 AppP.addListener('backButton',({canGoBack})=>{
  if(!$('#modal').hidden) return closeM();
  if(G.open) return closeSetup();
  if(canGoBack) return history.back();
  if(AUTH&&S){AUTH=false;return render()}
  if(S&&!AUTH&&VIEW!=='home') return go('home');
  AppP.minimizeApp().catch(()=>AppP.exitApp());
 }).catch(()=>{});
 AppP.addListener('resume',()=>{hcSync();if(G.open)gRefresh();if(VIEW==='board')loadBoard()}).catch(()=>{});
}
setInterval(()=>{
 hcSync();
 if(!S||AUTH||document.hidden||!$('#modal').hidden) return;
 if(VIEW==='home') renderHome();
 else if(VIEW==='board') loadBoard();
},60000);

/* ---------- spots ---------- */
$('#spotToggle').onclick=()=>{
 if(sb&&!USER){toast('Fă-ți cont ca să publici locuri');return openAuth('up')}
 const f=$('#spotForm');f.hidden=!f.hidden;$('#spotToggle').textContent=f.hidden?'Adaugă un loc':'Închide formularul';if(!f.hidden)$('#spName').focus();
};
let prevURL='';
$('#spPhoto').onchange=()=>{
 const f=$('#spPhoto').files[0],img=$('#spPrev');
 if(prevURL)URL.revokeObjectURL(prevURL);
 if(!f){img.hidden=true;return}
 prevURL=URL.createObjectURL(f);img.src=prevURL;img.hidden=false;
};
async function shrink(file,max,q){
 let src;
 try{src=await createImageBitmap(file)}catch(e){src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file)})}
 const w=src.width,h=src.height,s=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
 c.width=Math.round(w*s);c.height=Math.round(h*s);
 c.getContext('2d').drawImage(src,0,0,c.width,c.height);
 return new Promise(r=>c.toBlob(r,'image/jpeg',q));
}
const toData=b=>new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b)});
function parseMap(s){
 s=s.trim();
 const c=s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
 if(c){const la=+c[1],ln=+c[2];if(Math.abs(la)>90||Math.abs(ln)>180)return null;return {u:'https://www.google.com/maps/search/?api=1&query='+la+','+ln,la,ln}}
 let u;try{u=new URL(s)}catch(e){return null}
 if(u.protocol!=='https:')return null;
 const h=u.hostname,p=u.pathname;
 const ok=h==='maps.app.goo.gl'||(h==='goo.gl'&&p.startsWith('/maps'))||/^maps\.google\.[a-z.]+$/.test(h)||(/^(www\.)?google\.[a-z.]+$/.test(h)&&p.startsWith('/maps'));
 if(!ok||u.href.length>500)return null;
 const m=s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||s.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/)||s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
 return {u:u.href,la:m?+m[1]:null,ln:m?+m[2]:null};
}
$('#spotForm').onsubmit=async e=>{
 e.preventDefault();
 const err=$('#spErr'),btn=$('#spSave');err.hidden=true;
 const fail=m=>{err.textContent=m;err.hidden=false};
 const t=$('#spName').value.trim().slice(0,60), d=$('#spDesc').value.trim().slice(0,280);
 if(!t) return fail('Dă-i un nume locului.');
 const map=parseMap($('#spMap').value);
 if(!map) return fail('Lipește un link Google Maps (https://maps.app.goo.gl/…) sau coordonate, de exemplu 44.4268, 26.1025.');
 if(!S) return fail('Fă-ți întâi profilul.');
 if(sb&&!USER) return openAuth('up');
 btn.disabled=true;btn.textContent='Se publică…';
 const f=$('#spPhoto').files[0];
 let path=null;
 try{
  if(sb){
   if(f){
    path=USER.id+'/'+uuid()+'.jpg';
    const up=await sb.storage.from('spots').upload(path,await shrink(f,1280,.8),{contentType:'image/jpeg',upsert:false});
    if(up.error){path=null;throw up.error}
   }
   const ins=await sb.from('spots').insert({nk:S.nick,title:t,descr:d,url:map.u,lat:map.la,lng:map.ln,photo:path});
   if(ins.error) throw ins.error;
   await loadSpots();
  }else{
   const doc={id:rid(),t,d,u:map.u,by:'local',nk:S.nick,at:Date.now()};
   if(f) doc.pd=await toData(await shrink(f,640,.6));
   LOCALSP.unshift(doc);saveLSP();
  }
  $('#spotForm').reset();$('#spPrev').hidden=true;$('#spotForm').hidden=true;$('#spotToggle').textContent='Adaugă un loc';
  renderSpots();toast('Locul e publicat');
 }catch(x){
  if(path) sb.storage.from('spots').remove([path]);
  fail(/fetch|network/i.test(String(x?.message))?'Nu ai internet. Încearcă din nou.':'Nu am putut publica locul. Încearcă din nou.');
 }
 btn.disabled=false;btn.textContent='Publică locul';
};
function checkin(id){
 if(!S) return;
 S.ci[id]=today();
 if(dayR(today()).e.some(e=>e.a==='spot')){save();render();toast('Bonusul de azi l-ai luat deja. Am notat locul.')}
 else log('spot',1);
}
function delSpot(id){
 ask('Ștergi locul?','Dispare pentru toată lumea.','','Șterge','Renunță',async()=>{
  if(sb){
   const s=(SP||[]).find(x=>x.id===id);
   const {error}=await sb.from('spots').delete().eq('id',id);
   if(error) return toast('Nu am putut șterge locul');
   if(s&&s.photo&&PHOTO_RE.test(s.photo)) sb.storage.from('spots').remove([s.photo]);
   loadSpots();
  }else{LOCALSP=LOCALSP.filter(x=>x.id!==id);saveLSP();renderSpots()}
 });
}
async function report(id){
 if(!USER) return openAuth('in');
 const {error}=await sb.from('reports').insert({spot_id:id});
 toast(!error||error.code==='23505'?'Mulțumim, verificăm locul.':'Nu am putut trimite raportul.');
}

/* ---------- boot ---------- */
(async()=>{
 const r=store.get(LS); if(r){try{S=norm(JSON.parse(r))}catch(e){S=null}}
 try{LOCALSP=JSON.parse(store.get(LSP)||'[]');if(!Array.isArray(LOCALSP))LOCALSP=[]}catch(e){LOCALSP=[]}
 if(sb){
  setSync('guest');
  let session=null;
  try{({data:{session}}=await sb.auth.getSession())}catch(e){}
  if(session) await onSession(session);
  else if(!S&&!store.get(LSKIP)){AUTH=true;setAuthMode('up')}
  sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{if(ev==='PASSWORD_RECOVERY')return openAuth('reset');onSession(s)},0));
  loadBoard(); loadSpots();
 }else setSync('local');
 const start=new URLSearchParams(location.search).get('v');
 if(['log','board','spots','me'].includes(start)&&S&&!AUTH){history.replaceState(null,'',location.pathname);go(start)}
 else render();
 hcInit();
 if(!NATIVE&&'serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')) navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
})();

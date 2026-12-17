'use strict';
(() => {
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
/* ---------- language ---------- */
// index.html loads i18n/<language>.js before this file. The English text is the key; a missing key stays English.
const LANGS={en:'English',ro:'Română',es:'Español',pt:'Português',de:'Deutsch',fr:'Français',it:'Italiano',pl:'Polski'};
const LANG=LANGS[window.LIFEBAR_LANG]?window.LIFEBAR_LANG:'en', DICT=window.LIFEBAR_I18N||{};
const LOC={en:'en-GB',ro:'ro-RO',es:'es-ES',pt:'pt-BR',de:'de-DE',fr:'fr-FR',it:'it-IT',pl:'pl-PL'}[LANG];
const PR=new Intl.PluralRules(LANG==='pt'?'pt-PT':LOC), RTF=new Intl.RelativeTimeFormat(LOC,{numeric:'auto'});
const fmt=n=>Math.round(num(n)).toLocaleString(LOC);
const fill=(s,a)=>a.length?s.replace(/\{(\d)\}/g,(m,i)=>a[i]!==undefined?a[i]:m):s;
const pick=(v,n)=>typeof v==='string'?v:v&&typeof v==='object'?(n!==undefined&&v[PR.select(n)])||v.other||'':'';
// tx('Added by {0}', name)
const tx=(s,...a)=>fill(pick(DICT[s])||s,a);
// Plurals: the English plural is the key; a translation is {one, few, many, other}. txp puts the number in {0}.
const txw=(n,one,other)=>pick(DICT[other],n)||(n===1?one:other);
const txp=(n,one,other,...a)=>fill(txw(n,one,other),[fmt(n),...a]);
const unitF=(u,n)=>new Intl.NumberFormat(LOC,{style:'unit',unit:u,unitDisplay:'short'}).format(n);
// The page's own text from index.html: text, placeholders and labels, matched exactly.
// Elements with data-i18n-html (a sentence with links inside) are translated as one piece.
function i18nPage(){
 if(LANG==='en') return;
 const key=s=>s.trim().replace(/\s+/g,' ');
 document.querySelectorAll('[data-i18n-html]').forEach(el=>{const v=pick(DICT[key(el.innerHTML)]);if(v)el.innerHTML=v});
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let n=w.nextNode();n;n=w.nextNode()){
  if(n.parentElement.closest('script,style,svg,[data-i18n-html]')) continue;
  const s=n.nodeValue,v=key(s)&&pick(DICT[key(s)]);
  if(v) n.nodeValue=s.replace(s.trim(),()=>v);
 }
 const at=['placeholder','aria-label','title','alt'];
 document.querySelectorAll(at.map(a=>'['+a+']').join(',')).forEach(el=>at.forEach(a=>{const v=el.hasAttribute(a)&&pick(DICT[key(el.getAttribute(a))]);if(v)el.setAttribute(a,v)}));
}
i18nPage();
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
const Health=plug('Health'), AppP=plug('App'), Launch=plug('AppLauncher'), Notif=plug('LocalNotifications'), Ads=plug('AdMob');
const SITE=CFG.siteUrl||location.origin+location.pathname;
const APK=SITE+'lifebar.apk';
// Once the app is live in Google Play, config.js gets its link and the website sends people there.
const STORE=CFG.playUrl||'';

/* ---------- game rules ---------- */
const K=['h','s','f'];
const NAME={h:tx('Health'),s:tx('Stamina'),f:tx('Focus')};
const ICON={h:'i-heart',s:'i-bolt',f:'i-eye'};
const TIER=[tx('Beginner'),tx('Beginner'),tx('Rising'),tx('Rising'),tx('Steady'),tx('Steady'),tx('Solid'),tx('Solid'),tx('Athlete'),tx('Athlete'),tx('Elite'),tx('Elite'),tx('Legend')];
const MAXL=13;
const goal=L=>40+10*(L-1);
const need=L=>Math.round(150*L**1.4/10)*10;
const sum=o=>K.reduce((a,k)=>a+num(o?.[k]),0);

// id stays the same forever: it is what is saved in everyone's log.
const ACT=[
 {id:'pushups',k:'h',g:tx('Strength'),n:tx('Push-ups'),u:'reps',r:.5,d:10,st:5},
 {id:'squats',k:'h',g:tx('Strength'),n:tx('Squats'),u:'reps',r:.4,d:15,st:5},
 {id:'lunges',k:'h',g:tx('Strength'),n:tx('Lunges'),u:'reps',r:.4,d:12,st:2},
 {id:'plank',k:'h',g:tx('Strength'),n:tx('Plank'),u:'seconds',r:.2,d:30,st:10},
 {id:'pullups',k:'h',g:tx('Strength'),n:tx('Pull-ups'),u:'reps',r:2,d:3,st:1},
 {id:'dips',k:'h',g:tx('Strength'),n:tx('Dips'),u:'reps',r:.8,d:8,st:2},
 {id:'situps',k:'h',g:tx('Strength'),n:tx('Sit-ups'),u:'reps',r:.3,d:20,st:5},
 {id:'bridges',k:'h',g:tx('Strength'),n:tx('Glute bridges'),u:'reps',r:.3,d:15,st:5},
 {id:'gym',k:'h',g:tx('Strength'),n:tx('Strength workout'),u:'minutes',r:1,d:30,st:5},
 {id:'meal',k:'h',g:tx('Healthy eating'),n:tx('Healthy meal'),u:'meals',r:10,d:1,st:1},
 {id:'veg',k:'h',g:tx('Healthy eating'),n:tx('Fruit and vegetables'),u:'servings',r:4,d:3,st:1},
 {id:'cook',k:'h',g:tx('Healthy eating'),n:tx('Home-cooked meal'),u:'meals',r:6,d:1,st:1},
 {id:'water',k:'h',g:tx('Healthy eating'),n:tx('2 liters of water'),u:'',r:10,d:1,b:1},
 {id:'nosugar',k:'h',g:tx('Healthy eating'),n:tx('No-sweets day'),u:'',r:15,d:1,b:1},
 {id:'nojunk',k:'h',g:tx('Healthy eating'),n:tx('No fast food today'),u:'',r:10,d:1,b:1},
 {id:'noalcohol',k:'h',g:tx('Healthy eating'),n:tx('Alcohol-free day'),u:'',r:10,d:1,b:1},
 {id:'stretch',k:'h',g:tx('Recovery'),n:tx('Stretching'),u:'minutes',r:.8,d:10,st:5},
 {id:'yoga',k:'h',g:tx('Recovery'),n:tx('Yoga'),u:'minutes',r:1,d:20,st:5},
 {id:'sleep',k:'h',g:tx('Recovery'),n:tx('7+ hours of sleep'),u:'',r:15,d:1,b:1},
 {id:'coldshower',k:'h',g:tx('Recovery'),n:tx('Cold shower'),u:'',r:5,d:1,b:1},
 {id:'steps',k:'s',g:tx('Cardio'),n:tx('Steps'),u:'steps',r:.005,d:5000,st:500},
 {id:'walk',k:'s',g:tx('Cardio'),n:tx('Brisk walk'),u:'minutes',r:1,d:20,st:5},
 {id:'run',k:'s',g:tx('Cardio'),n:tx('Running'),u:'minutes',r:1.6,d:20,st:5},
 {id:'bike',k:'s',g:tx('Cardio'),n:tx('Cycling'),u:'minutes',r:1.2,d:30,st:5},
 {id:'swim',k:'s',g:tx('Cardio'),n:tx('Swimming'),u:'minutes',r:1.8,d:20,st:5},
 {id:'hike',k:'s',g:tx('Cardio'),n:tx('Hiking'),u:'minutes',r:1.2,d:60,st:10},
 {id:'row',k:'s',g:tx('Cardio'),n:tx('Rowing'),u:'minutes',r:1.6,d:15,st:5},
 {id:'dance',k:'s',g:tx('Cardio'),n:tx('Dancing'),u:'minutes',r:1,d:20,st:5},
 {id:'sport',k:'s',g:tx('Cardio'),n:tx('Team sport'),u:'minutes',r:1.4,d:45,st:5},
 {id:'stairs',k:'s',g:tx('Endurance'),n:tx('Stair climbing'),u:'floors',r:2,d:5,st:1},
 {id:'hiit',k:'s',g:tx('Endurance'),n:tx('HIIT'),u:'minutes',r:2,d:15,st:5},
 {id:'rope',k:'s',g:tx('Endurance'),n:tx('Jump rope'),u:'minutes',r:2,d:10,st:1},
 {id:'burpees',k:'s',g:tx('Endurance'),n:tx('Burpees'),u:'reps',r:.8,d:10,st:5},
 {id:'jacks',k:'s',g:tx('Endurance'),n:tx('Jumping jacks'),u:'reps',r:.1,d:50,st:10},
 {id:'med',k:'f',g:tx('Mind'),n:tx('Meditation'),u:'minutes',r:2,d:10,st:1},
 {id:'breath',k:'f',g:tx('Mind'),n:tx('Breathing exercises'),u:'minutes',r:1.5,d:5,st:1},
 {id:'journal',k:'f',g:tx('Mind'),n:tx('Journaling'),u:'',r:10,d:1,b:1},
 {id:'gratitude',k:'f',g:tx('Mind'),n:tx('3 things I’m grateful for'),u:'',r:8,d:1,b:1},
 {id:'read',k:'f',g:tx('Mind'),n:tx('Reading'),u:'minutes',r:.6,d:20,st:5},
 {id:'learn',k:'f',g:tx('Mind'),n:tx('Learning something new'),u:'minutes',r:.6,d:20,st:5},
 {id:'nature',k:'f',g:tx('Mind'),n:tx('Time in nature'),u:'minutes',r:.5,d:30,st:10},
 {id:'nophone',k:'f',g:tx('Digital balance'),n:tx('Phone-free time'),u:'minutes',r:.3,d:60,st:15},
 {id:'nosocial',k:'f',g:tx('Digital balance'),n:tx('No social media today'),u:'',r:15,d:1,b:1},
 {id:'screensoff',k:'f',g:tx('Digital balance'),n:tx('Screens off 1 hour before bed'),u:'',r:10,d:1,b:1},
 {id:'bed',k:'f',g:tx('Order'),n:tx('Made the bed'),u:'',r:5,d:1,b:1},
 {id:'desk',k:'f',g:tx('Order'),n:tx('Clean desk'),u:'',r:10,d:1,b:1},
 {id:'dishes',k:'f',g:tx('Order'),n:tx('Dishes done'),u:'',r:6,d:1,b:1},
 {id:'laundry',k:'f',g:tx('Order'),n:tx('Laundry done'),u:'',r:6,d:1,b:1},
 {id:'declutter',k:'f',g:tx('Order'),n:tx('Decluttered one spot'),u:'',r:10,d:1,b:1},
 {id:'plan',k:'f',g:tx('Order'),n:tx('Planned tomorrow'),u:'',r:6,d:1,b:1},
 {id:'clean',k:'f',g:tx('Order'),n:tx('House cleaning'),u:'minutes',r:.6,d:20,st:5},
 {id:'spot',k:'f',g:tx('Mind'),n:tx('Meditated at a community spot'),u:'',r:20,d:1,b:1,hid:1}
];
const AC=Object.fromEntries(ACT.map(a=>[a.id,a]));
const HELP={h:tx('Strength, healthy eating and recovery.'),s:tx('Cardio and endurance.'),f:tx('Meditation, a clear mind and tidy surroundings.')};
const UNIT1={reps:'rep',seconds:'second',minutes:'minute',meals:'meal',servings:'serving',steps:'step',floors:'floor'};
const unitOf=(A,n)=>A.u?txw(Math.round(num(n)),UNIT1[A.u]||A.u,A.u):'';

const TESTS={
 h:[tx('10 chair squats and 5 wall push-ups'),tx('3 sets × 10 squats and 3 × 8 wall push-ups'),tx('10 knee push-ups and a 20-second plank'),tx('3 × 10 knee push-ups and 25 squats'),tx('5 full push-ups, a 40-second plank and 5 days in a row of healthy meals'),tx('10 full push-ups, 30 squats and a 60-second plank'),tx('3 × 12 push-ups and 3 × 15 lunges'),tx('25 push-ups and one full pull-up'),tx('35 push-ups, 5 pull-ups and a 2-minute plank'),tx('45 push-ups, 8 pull-ups and 50 squats'),tx('55 push-ups and 12 pull-ups'),tx('60 push-ups, 15 pull-ups and a 3-minute plank')],
 s:[tx('15 minutes of walking without a break'),tx('30 minutes of brisk walking'),tx('45 minutes of brisk walking'),tx('1 km of easy running, with breaks'),tx('2 km of running without a break'),tx('3 km of running without a break'),tx('5 km in under 40 minutes'),tx('5 km in under 32 minutes'),tx('8 km without a break'),tx('10 km in under 65 minutes'),tx('10 km in under 55 minutes'),tx('A half marathon, 21 km')],
 sl:[tx('15 minutes of walking without a break'),tx('30 minutes of brisk walking'),tx('45 minutes of brisk walking or 20 minutes of cycling'),tx('30 minutes of cycling or 20 minutes of non-stop swimming'),tx('60 minutes of brisk walking and 10,000 steps in one day'),tx('45 minutes of cycling or 30 minutes of continuous swimming')],
 f:[tx('3 minutes of meditation and making your bed 3 days in a row'),tx('5 minutes of meditation and a clean desk 5 days in a row'),tx('10 minutes of meditation and 30 minutes without your phone'),tx('A 7-day morning routine: bed, water, 5 minutes of breathing'),tx('15 minutes of meditation and a tidy home for a week'),tx('Journaling 10 days in a row'),tx('20 minutes of meditation and 2 hours without your phone'),tx('A meditation at a new community spot'),tx('30 minutes of meditation'),tx('A day off screens, except for work'),tx('45 minutes of meditation'),tx('The full routine 30 days in a row')]
};
const test=(k,L)=>k==='s'&&S.low&&L<=6?TESTS.sl[L-1]:TESTS[k][L-1];

const ASSESS={
 h:{q:tx('How many push-ups can you do right now, without stopping?'),o:[[tx('None yet'),1],['1–5',2],['6–15',3],['16–30',5],[tx('More than 30'),7]]},
 s:{q:tx('How long can you walk or run without stopping?'),o:[[tx('Under 10 minutes of walking'),1],[tx('30 minutes of walking'),2],[tx('2–3 km of easy running'),4],[tx('5 km of running'),6],[tx('10 km of running'),8]]},
 f:{q:tx('How long can you sit still, without your phone?'),o:[[tx('Under 2 minutes'),1],[tx('5 minutes'),2],[tx('10 minutes'),3],[tx('20 minutes or more'),5]]}
};

/* ---------- dates ---------- */
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dkey(new Date());
const parseK=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(k,n)=>{const d=parseK(k);d.setDate(d.getDate()+n);return dkey(d)};
const monday=k=>{const d=parseK(k);d.setDate(d.getDate()-(d.getDay()+6)%7);return dkey(d)};
const ago=ts=>{const s=(Date.now()-num(ts))/1000;if(s<3600)return RTF.format(-Math.max(1,Math.round(s/60)),'minute');if(s<86400)return RTF.format(-Math.round(s/3600),'hour');return RTF.format(-Math.round(s/86400),'day')};
const bmi=(kg,cm)=>kg>0&&cm>0?kg/((cm/100)**2):0;
const dec=n=>n.toLocaleString(LOC,{maximumFractionDigits:1});

/* ---------- state ---------- */
let S=null, VIEW='home', LK='h', LA=null, BP='w', BS='all', OPEN=null;
let USER=null, PL=null, SP=null, LOCALSP=[], SYNC='local', bErr='', sErr='', AUTH=false, AMODE='up', deferredPrompt=null;
let HN=[]; // names hidden for everyone after several reports: [{player,nk}]

function norm(r){
 if(!r||typeof r!=='object') return null;
 const o=JSON.parse(JSON.stringify(r)), z=()=>({h:0,s:0,f:0});
 o.nick=String(o.nick||'Player').slice(0,24);
 o.lvl={h:1,s:1,f:1,...o.lvl}; o.xp={...z(),...o.xp}; o.tot={...z(),...o.tot};
 K.forEach(k=>{o.lvl[k]=Math.min(MAXL,Math.max(1,Math.round(num(o.lvl[k]))||1));o.xp[k]=num(o.xp[k]);o.tot[k]=num(o.tot[k])});
 o.days=o.days&&typeof o.days==='object'?o.days:{};
 for(const d in o.days){const D=o.days[d];if(!D||typeof D!=='object'){delete o.days[d];continue}D.e=Array.isArray(D.e)?D.e:[];D.m=D.m&&typeof D.m==='object'?D.m:{};K.forEach(k=>D[k]=num(D[k]))}
 o.ci=o.ci&&typeof o.ci==='object'?o.ci:{};
 const kd=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
 o.miss={...z(),...o.miss}; o.risk={...z(),...o.risk};
 o.guard=o.guard&&typeof o.guard==='object'?o.guard:{}; o.adAt=o.adAt&&typeof o.adAt==='object'?o.adAt:{};
 K.forEach(k=>{o.miss[k]=Math.max(0,Math.round(num(o.miss[k])));o.risk[k]=Math.max(0,Math.round(num(o.risk[k])));o.guard[k]=kd(o.guard[k]);o.adAt[k]=kd(o.adAt[k])});
 o.dk=kd(o.dk);
 o.blocked=Array.isArray(o.blocked)?o.blocked.filter(x=>typeof x==='string').slice(-200):[];
 o.kg=num(o.kg); o.cm=num(o.cm); o.low=!!o.low; o.up=num(o.up); o.at=num(o.at);
 o.uid=typeof o.uid==='string'?o.uid:'';
 return o;
}
const fresh=(nick,kg,cm,lv)=>({v:1,uid:USER?.id||'',nick,kg,cm,low:bmi(kg,cm)>=30,lvl:lv,xp:{h:0,s:0,f:0},tot:{h:0,s:0,f:0},days:{},ci:{},miss:{h:0,s:0,f:0},risk:{h:0,s:0,f:0},guard:{},adAt:{},blocked:[],dk:addDays(today(),-1),at:Date.now(),up:Date.now()});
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
 return sc>=.9?[tx('In shape'),'var(--ok)']:sc>=.5?[tx('Active'),'var(--s)']:sc>.1?[tx('Warming up'),'var(--f)']:[tx('Resting'),'var(--mut)'];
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
 if(!n) return o.quiet?0:toast(tx('Enter a value greater than zero'));
 if(A.b&&D.e.some(e=>e.a===a)) return o.quiet?0:toast(tx('Already checked off today'));
 if(a==='steps'){const old=D.e.find(e=>e.a==='steps');if(old)rm(old.id,true,t)}
 const {p}=calcPts(a,n,t), L=S.lvl[k], before=S.xp[k];
 D.e.push(o.src?{id:rid(),a,n,p,t:Date.now(),src:o.src}:{id:rid(),a,n,p,t:Date.now()});
 D[k]+=p; S.xp[k]+=p; S.tot[k]+=p;
 if(D[k]>=goal(L)) D.m[k]=1;
 save(); render();
 const unlocked=L<MAXL&&before<need(L)&&S.xp[k]>=need(L);
 if(o.quiet){if(unlocked)toast(tx('Level test for {0} unlocked!',NAME[k]));return p}
 let msg=p?'+'+p+' '+NAME[k]:tx('You hit today’s limit for {0}',NAME[k]);
 if(unlocked) msg+='. '+tx('Level test unlocked!');
 toast(msg);
 if(p) setTimeout(maybeInter,1500);
}
function rm(id,silent,t=today()){
 const D=day(t), i=D.e.findIndex(e=>e.id===id);
 if(i<0) return;
 const e=D.e[i], k=AC[e.a]?.k||'h', p=num(e.p);
 D[k]=Math.max(0,D[k]-p); S.xp[k]=Math.max(0,S.xp[k]-p); S.tot[k]=Math.max(0,S.tot[k]-p);
 D.e.splice(i,1); D.m[k]=D[k]>=goal(S.lvl[k])?1:0;
 if(!silent){save();render();toast(tx('Deleted'))}
}
function passTest(k){
 const L=S.lvl[k];
 if(L>=MAXL||S.xp[k]<need(L)) return;
 S.xp[k]-=need(L); S.lvl[k]=L+1;
 save(); render(); toast(tx('New level: {0} {1}',NAME[k],S.lvl[k]));
}

/* ---------- losing XP when you stop ---------- */
// A day counts for a bar when you earn at least a quarter of its daily goal.
// Every skipped day costs XP (less when the last 4 weeks were regular).
// After dropDays(L) skipped days in a row the level drops, then the count starts again for the level below:
// 1 day at level 2, up to 14 days at level 13.
const ACTIVE=.25, GUARD=3, AD_EVERY=7;
let READY=false;
const isActive=(k,d)=>num(S.days[d]?.[k])>=goal(S.lvl[k])*ACTIVE;
function consist(k,t){let n=0;for(let i=1;i<=28;i++)if(isActive(k,addDays(t,-i)))n++;return n/28}
// Skipped days in a row before each level drops (index = level).
const DROP_DAYS=[0,0,1,2,3,4,5,6,7,8,9,10,12,14];
const dropDays=L=>DROP_DAYS[L]||0;
const lossPerDay=(L,c)=>Math.max(1,Math.round(need(L)*.12/(1+.25*(L-1))*(1-.6*c)));
const barOf=k=>({lvl:S.lvl[k],xp:S.xp[k],miss:S.miss[k],risk:S.risk[k]});
const guarded=(k,d)=>!!S.guard[k]&&d<=S.guard[k];
// One skipped day for one bar: the XP lost, and whether the level dropped.
function skipDay(b,c){
 b.miss++; b.risk++;
 const xp=Math.min(b.xp,lossPerDay(b.lvl,c)); b.xp-=xp;
 if(b.lvl>1&&b.risk>=dropDays(b.lvl)){b.lvl--;b.xp=Math.round(need(b.lvl)/2);b.risk=0;return {xp,drop:true}}
 return {xp,drop:false};
}
// If you skip from today on: in how many days the level drops (1 = tomorrow). 0 = safe for now.
function dropIn(k){
 const t=today();
 if(S.lvl[k]<=1||isActive(k,t)) return 0;
 const b=barOf(k), c=consist(k,t);
 for(let i=0;i<60;i++){if(guarded(k,addDays(t,i)))continue;if(skipDay(b,c).drop)return i+1}
 return 0;
}
// Settles every finished day once. In the app, yesterday waits until the phone's steps are in.
function settle(){
 if(!S||!READY||AUTH) return;
 const y=addDays(today(),-1), upto=NATIVE&&(HC.avail===null||(HC.on&&!HC.done))?addDays(y,-1):y;
 if(!S.dk||S.dk>y){S.dk=y;save();return}
 if(S.dk>=upto) return;
 const news={};
 let d=addDays(S.dk,1); if(d<addDays(upto,-120)) d=addDays(upto,-120);
 for(;d<=upto;d=addDays(d,1)) for(const k of K){
  if(isActive(k,d)){S.miss[k]=0;S.risk[k]=0;continue}
  if(guarded(k,d)) continue;
  const b=barOf(k), r=skipDay(b,consist(k,d)), n=news[k]||(news[k]={xp:0,drop:0});
  S.lvl[k]=b.lvl;S.xp[k]=b.xp;S.miss[k]=b.miss;S.risk[k]=b.risk;
  n.xp+=r.xp; if(r.drop) n.drop++;
 }
 S.dk=upto; save(); render();
 const drops=K.filter(k=>news[k]?.drop).map(k=>news[k].xp?tx('{0} dropped to level {1} and lost {2} XP.',NAME[k],S.lvl[k],fmt(news[k].xp)):tx('{0} dropped to level {1}.',NAME[k],S.lvl[k]));
 const lost=K.filter(k=>news[k]?.xp&&!news[k].drop).map(k=>NAME[k]+' −'+fmt(news[k].xp)+' XP');
 if(drops.length&&$('#modal').hidden&&!G.open) sheet(tx('While you were away'),drops.concat(lost.map(x=>x+'.')),tx('Bars drop when you skip them. Fill at least a quarter of a bar’s ring on a day to stop the loss.'));
 else if(lost.length) toast(tx('While you were away: {0}',lost.join(', ')));
}
const whenTxt=n=>n===1?tx('tomorrow'):txp(n,'in {0} day','in {0} days');
function riskLine(k){
 const t=today(), L=S.lvl[k];
 if(guarded(k,t)){const n=Math.round((parseK(S.guard[k])-parseK(t))/864e5)+1;return n===1?tx('Protected by an ad: no loss today.'):txp(n,'Protected by an ad: no loss for {0} day.','Protected by an ad: no loss for {0} days.')}
 if(isActive(k,t)) return '';
 const n=dropIn(k), m=S.miss[k];
 if(!m) return n&&n<=3?tx('Skip today and the level drops {0}. A quarter of today’s ring keeps it.',whenTxt(n)):'';
 return txp(m,'{0} day skipped: about −{1} XP a day.','{0} days skipped: about −{1} XP a day.',fmt(lossPerDay(L,consist(k,t))))+(n?' '+tx('The level drops {0}.',whenTxt(n)):'')+' '+tx('A quarter of today’s ring stops it.');
}
// One card on Home with every bar whose level drops within 3 days.
function riskCards(D){
 const R=K.map(k=>({k,n:dropIn(k)})).filter(x=>x.n&&x.n<=3).sort((a,b)=>a.n-b.n);
 if(!R.length) return '';
 return `<div class="card risk" style="--c:var(--${R[0].k})"><ul class="list">`+R.map(({k,n})=>{
  const left=Math.max(1,Math.ceil(goal(S.lvl[k])*ACTIVE-num(D[k])));
  const ad=NATIVE&&Ads&&adOk(k)?`<button class="linkbtn" data-rescue="${k}">${tx('Watch an ad · keep it 3 days')}</button>`:'';
  const note=NATIVE&&Ads?(adOk(k)?'':' '+tx('This week’s ad for {0} is used.',NAME[k])):' '+tx('In the Android app, a short ad can also protect it.');
  return `<li style="--c:var(--${k})"><span class="dot"></span><span class="qt"><b>${tx('{0} level {1} drops {2}',NAME[k],S.lvl[k],whenTxt(n))}</b><small>${txp(left,'Earn {0} {1} point today to keep it.','Earn {0} {1} points today to keep it.',NAME[k])}${note}</small>${ad}</span><button class="mini" data-addk="${k}">${tx('Add')}</button></li>`;
 }).join('')+'</ul></div>';
}

/* ---------- ads (Android app) ---------- */
// Without your own AdMob ad units in config.js, “keep it 3 days” uses Google's test ads and there are no full-screen ads.
const ADM=CFG.admob||{}, LADS='lifebar.ads', TEST_REWARDED='ca-app-pub-3940256099942544/5224354917';
let adsP=null, interReady=false;
const adOk=k=>!S.adAt[k]||S.adAt[k]<=addDays(today(),-AD_EVERY);
function adLog(){let a;try{a=JSON.parse(store.get(LADS)||'{}')}catch(e){a={}}if(!a||a.d!==today())a={d:today(),n:0,last:num(a&&a.last)};return a}
function adMark(){const a=adLog();a.n++;a.last=Date.now();store.set(LADS,JSON.stringify(a))}
// Google's consent form (EU) comes first, then the ads SDK starts. Once per app launch.
function adsReady(){
 if(!adsP) adsP=(async()=>{
  let info=null;
  try{info=await Ads.requestConsentInfo();if(info.status==='REQUIRED'&&info.isConsentFormAvailable)info=await Ads.showConsentForm()}catch(e){}
  if(info&&info.canRequestAds===false) throw new Error('consent');
  await Ads.initialize({});
 })().catch(e=>{adsP=null;throw e});
 return adsP;
}
async function rescue(k){
 if(!Ads||!S) return;
 if(!adOk(k)) return toast(tx('You already used this week’s ad for {0}.',NAME[k]));
 toast(tx('Loading the ad…'));
 try{
  await adsReady();
  await Ads.prepareRewardVideoAd({adId:ADM.rewarded||TEST_REWARDED,isTesting:!ADM.rewarded});
  adMark();
  await Ads.showRewardVideoAd();
 }catch(e){
  const m=String(e&&(e.code||'')+' '+(e.message||e));
  return toast(/CANCELLED|dismissed/i.test(m)?tx('The ad was closed early, so the level isn’t protected.'):/consent/.test(m)?tx('Ads need your choice in the consent form first.'):tx('No ad available right now. Try again later, or do a quick activity.'));
 }
 const t=today(); S.guard[k]=addDays(t,GUARD-1); S.adAt[k]=t;
 save(); render(); toast(tx('{0} level {1} is protected for 3 days.',NAME[k],S.lvl[k]));
}
// A full-screen ad now and then, after you add an activity: only with your own ad unit,
// not in the first 2 days, at most 4 a day and at least 30 minutes apart.
async function maybeInter(){
 if(!NATIVE||!Ads||!ADM.interstitial||!S||G.open||AUTH) return;
 if(Date.now()-num(S.at)<2*864e5) return;
 const a=adLog(); if(a.n>=4||Date.now()-a.last<30*60e3) return;
 try{
  await adsReady();
  if(!interReady){await Ads.prepareInterstitial({adId:ADM.interstitial});interReady=true;return}
  interReady=false; adMark(); await Ads.showInterstitial();
 }catch(e){interReady=false}
}
async function adPrivacy(){
 if(!Ads) return;
 try{
  const i=await Ads.requestConsentInfo();
  if(i.privacyOptionsRequirementStatus==='REQUIRED') return await Ads.showPrivacyOptionsForm();
  if(i.status==='REQUIRED'&&i.isConsentFormAvailable) return await Ads.showConsentForm();
  toast(tx('There are no ad privacy choices to make where you are.'));
 }catch(e){toast(tx('Couldn’t open the ad choices. Try again later.'))}
}
// The day before a level would drop, at 18:00, the phone reminds you (only if reminders are on).
const DROP=7002;
let pdT=0;
function planDrop(){if(!Notif)return;clearTimeout(pdT);pdT=setTimeout(planDropNow,1500)}
async function planDropNow(){
 if(!S||store.get(LNOTIF)!=='1') return;
 let best=null;
 K.forEach(k=>{const n=dropIn(k);if(n&&(!best||n<best.n))best={k,n}});
 try{
  await Notif.cancel({notifications:[{id:DROP}]});
  if(!best) return;
  const at=parseK(addDays(today(),best.n-1)); at.setHours(18,0,0,0);
  if(at<=new Date()) return;
  const k=best.k;
  await Notif.createChannel({id:'nivel',name:tx('Levels'),description:tx('A reminder the day before a level drops'),importance:3,visibility:1});
  await Notif.schedule({notifications:[{id:DROP,channelId:'nivel',title:tx('{0} level {1} drops tomorrow',NAME[k],S.lvl[k]),
   body:Ads&&adOk(k)?tx('Earn a few {0} points today to keep it, or watch a short ad to protect it for 3 days.',NAME[k]):tx('Earn a few {0} points today to keep it.',NAME[k]),
   schedule:{at,allowWhileIdle:true},extra:{go:'home'}}]});
 }catch(e){}
}

function quests(){
 const L=S.lvl, t=today(), di=Math.floor(parseK(t)/864e5);
 const i=x=>Math.min(x,12)-1, q=[];
 if(di%2){const n=[5,8,10,12,15,20,25,30,40,50,60,70][i(L.h)];q.push({a:'pushups',n,t:L.h<=2?txp(n,'{0} wall push-up','{0} wall push-ups'):L.h<=4?txp(n,'{0} knee push-up','{0} knee push-ups'):txp(n,'{0} push-up','{0} push-ups')})}
 else{const n=10+5*L.h;q.push({a:'squats',n,t:txp(n,'{0} squat','{0} squats')})}
 q.push({a:'meal',n:2,t:tx('2 healthy meals')});
 const st=Math.min(4000+1000*(L.s-1),12000);
 q.push({a:'steps',n:st,t:txp(st,'{0} step','{0} steps')});
 if(L.s<=3||(S.low&&L.s<=6)) q.push({a:L.s>=4&&di%2?'bike':'walk',n:15+5*L.s,t:L.s>=4&&di%2?tx('{0} min of cycling',15+5*L.s):tx('{0} min of brisk walking',15+5*L.s)});
 else q.push({a:'run',n:10+3*L.s,t:tx('{0} min of running',10+3*L.s)});
 const m=[3,5,8,10,12,15,18,20,25,30,35,45][i(L.f)];
 q.push({a:'med',n:m,t:tx('{0} min of meditation',m)});
 q.push([{a:'bed',n:1,t:tx('Make your bed')},{a:'desk',n:1,t:tx('Tidy your desk')},{a:'dishes',n:1,t:tx('Do the dishes')},{a:'clean',n:15,t:tx('15 minutes of cleaning')},{a:'laundry',n:1,t:tx('Do the laundry')},{a:'declutter',n:1,t:tx('Declutter one spot')}][di%6]);
 // A bonus mission that changes every day, so the other activities show up too.
 q.push([{a:'water',n:1,t:tx('Drink 2 liters of water')},{a:'stretch',n:10,t:tx('10 minutes of stretching')},{a:'read',n:15,t:tx('15 minutes of reading')},{a:'gratitude',n:1,t:tx('Write down 3 things you’re grateful for')},{a:'veg',n:3,t:tx('3 servings of fruit and vegetables')},{a:'plan',n:1,t:tx('Plan tomorrow')},{a:'nature',n:20,t:tx('20 minutes in nature')}][di%7]);
 return q;
}
const doneAmt=a=>dayR(today()).e.filter(e=>e.a===a).reduce((s,e)=>s+num(e.n),0);

/* ---------- persistence ---------- */
function cacheLocal(){if(S)store.set(LS,JSON.stringify(S))}
function prune(){const lim=addDays(today(),-60);for(const d in S.days)if(d<lim)delete S.days[d]}
function save(){prune();S.up=Date.now();if(USER)S.uid=USER.id;cacheLocal();queueRemote();planDrop()}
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
function saveLSP(){if(!store.set(LSP,JSON.stringify(LOCALSP)))toast(tx('Browser storage is full'))}

const SYNCS={
 local:[tx('Local'),'',tx('The server isn’t set up yet: progress stays in this browser only.')],
 guest:[tx('No account'),'',tx('Without an account, progress stays on this device only and you don’t appear on the leaderboard.')],
 sync:[tx('Connecting'),'',tx('Connecting to the server.')],
 on:[tx('Online'),'on',tx('Progress is saved to your account, so you see it on any device.')],
 offline:[tx('Offline'),'err',tx('You’re offline. What you do now is sent when the connection is back.')],
 err:[tx('Error'),'err',tx('The last online save didn’t work. Trying again soon.')]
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
 USER={id:u.id,email:u.email||''}; READY=false;
 AUTH=false; setSync('sync'); render();
 const {data,error}=await sb.from('states').select('data').eq('id',USER.id).maybeSingle();
 if(error){setSync(navigator.onLine?'err':'offline');return}
 const r=data&&data.data?norm(data.data):null;
 if(S&&S.uid&&S.uid!==USER.id){S=null;OPEN=null}
 if(r&&(!S||r.up>=num(S.up))){S=r;cacheLocal();setSync('on')}
 else if(S){S.uid=USER.id;save()}
 else setSync('on');
 READY=true; render(); settle(); loadBoard(); loadSpots(); hcSync(true);
}
function setAuthMode(m){
 AMODE=m;
 $$('[data-am]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.am===m));
 const T={up:[tx('Create an account'),tx('Your account keeps your progress on any phone, puts you on the leaderboard and lets you share spots.'),tx('Create account')],
  in:[tx('Sign in'),tx('Welcome back.'),tx('Sign in')],
  forgot:[tx('Reset password'),tx('We’ll email you a link.'),tx('Send link')],
  reset:[tx('New password'),tx('Choose a new password for your account.'),tx('Save password')]}[m];
 $('#aT').textContent=T[0]; $('#aSub').textContent=T[1]; $('#aBtn').textContent=T[2];
 $('#aTabs').hidden=m==='forgot'||m==='reset';
 $('#aEmailL').hidden=m==='reset'; $('#aPassL').hidden=m==='forgot'; $('#aConsentL').hidden=m!=='up';
 $('#aPass').setAttribute('autocomplete',m==='in'?'current-password':'new-password');
 $('#aForgot').hidden=m!=='in';
 $('#aErr').hidden=true; $('#aMsg').hidden=true;
 $('#aSkip').textContent=S||m==='forgot'||m==='reset'?tx('Back'):tx('Continue without an account');
}
function openAuth(m){AUTH=true;setAuthMode(m);render();window.scrollTo(0,0)}
function authErr(e){
 const m=String(e?.message||e);
 if(/already registered|already been registered/i.test(m)) return tx('There’s already an account with this email. Sign in instead.');
 if(/invalid login/i.test(m)) return tx('Wrong email or password.');
 if(/not confirmed/i.test(m)) return tx('Confirm your email first, using the link we sent you.');
 if(/rate limit|too many/i.test(m)) return tx('Too many attempts. Try again in a few minutes.');
 if(/fetch|network/i.test(m)) return tx('You’re offline.');
 return tx('That didn’t work: {0}',m);
}
$('#authForm').onsubmit=async e=>{
 e.preventDefault();
 if(!sb) return;
 const email=$('#aEmail').value.trim(), pass=$('#aPass').value, btn=$('#aBtn');
 const fail=m=>{const x=$('#aErr');x.textContent=m;x.hidden=false}, info=m=>{const x=$('#aMsg');x.textContent=m;x.hidden=false};
 $('#aErr').hidden=true; $('#aMsg').hidden=true;
 if(AMODE!=='reset'&&!/^\S+@\S+\.\S+$/.test(email)) return fail(tx('Enter a valid email address.'));
 if(AMODE!=='forgot'&&pass.length<8) return fail(tx('Your password needs at least 8 characters.'));
 if(AMODE==='up'&&!$('#aConsent').checked) return fail(tx('We need your consent to create your account.'));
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
 if(AMODE==='up'&&!res.data?.session) return info(tx('We sent you a confirmation email. Open the link in it, then sign in.'));
 if(AMODE==='forgot') return info(tx('If there’s an account with this email, we sent you a reset link.'));
 $('#aPass').value='';
 AUTH=false; render();
 if(AMODE==='reset') return toast(tx('Your password has been changed.'));
 if(res.data?.session) onSession(res.data.session);
};
$('#aSkip').onclick=()=>{if(AMODE==='forgot')return setAuthMode('in');if(!S)store.set(LSKIP,'1');AUTH=false;render()};
$('#aForgot').onclick=()=>setAuthMode('forgot');

async function logout(){
 if(dirty){clearTimeout(qt);await flush()}
 await sb.auth.signOut();
 onSession(null);
 toast(tx('You’re signed out'));
}
async function deleteAccount(){
 const id=USER.id;
 try{
  const {data}=await sb.storage.from('spots').list(id,{limit:1000});
  if(data&&data.length) await sb.storage.from('spots').remove(data.map(f=>id+'/'+f.name));
  const {error}=await sb.rpc('delete_me');
  if(error) throw error;
 }catch(e){return toast(tx('Couldn’t delete the account. Try again.'))}
 await sb.auth.signOut({scope:'local'});
 store.del(LS); store.del(LSKIP);
 onSession(null); toast(tx('Your account has been deleted.'));
}

/* ---------- shared data ---------- */
async function loadHidden(){
 try{const {data,error}=await sb.from('hidden_names').select('player,nk').limit(1000);if(!error&&Array.isArray(data))HN=data}catch(e){}
}
// What to show instead of a player's name: hidden by you, hidden for everyone, or the name itself.
const hiddenName=(id,nk)=>HN.some(h=>h.player===id&&h.nk===nk);
function nameOf(id,nk){
 if(S?.blocked?.includes(id)) return tx('Hidden player');
 if(hiddenName(id,nk)) return tx('Hidden name');
 return String(nk||tx('Player')).slice(0,24);
}
const whoOf=(id,nk)=>S?.blocked?.includes(id)||hiddenName(id,nk)?tx('this person'):nameOf(id,nk);
const myNameHidden=()=>!!(USER&&S&&hiddenName(USER.id,S.nick));
async function loadBoard(){
 if(!sb) return;
 try{
  const [{data,error}]=await Promise.all([sb.from('profiles').select('id,nk,lv,tot,tk,wk,wp,st').order('tot',{ascending:false}).limit(200),loadHidden()]);
  if(error) throw error;
  PL=data; bErr='';
 }catch(e){bErr=tx('The leaderboard isn’t available right now.')}
 if(VIEW==='board'&&S&&!AUTH) renderBoard();
}
async function loadSpots(){
 if(!sb) return;
 try{
  const [{data,error}]=await Promise.all([sb.from('spots').select('*').order('created_at',{ascending:false}).limit(100),loadHidden()]);
  if(error) throw error;
  SP=data.map(r=>({id:r.id,by:r.author,nk:r.nk,t:r.title,d:r.descr,u:r.url,photo:r.photo,at:Date.parse(r.created_at),hid:r.hidden===true}));
  sErr='';
 }catch(e){sErr=tx('Spots aren’t available right now.')}
 if(VIEW==='spots'&&S&&!AUTH) renderSpots();
}

/* ---------- rendering ---------- */
function ring(k,pct){
 const r=25,C=2*Math.PI*r,a=Math.max(0,Math.min(1,pct)),ang=(a*360-90)*Math.PI/180,c=Math.cos(ang),s=Math.sin(ang),f=x=>x.toFixed(1);
 return `<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle class="trk" cx="32" cy="32" r="${r}"/>${a>0?`<circle class="arc" cx="32" cy="32" r="${r}" stroke-dasharray="${f(a*C)} ${f(C)}" transform="rotate(-90 32 32)"/>`:''}<line class="tick" x1="${f(32+(r-4)*c)}" y1="${f(32+(r-4)*s)}" x2="${f(32+(r+4)*c)}" y2="${f(32+(r+4)*s)}"/><use class="ico" href="#${ICON[k]}" x="22" y="22" width="20" height="20"/></svg>`;
}
function dayWindow(){
 const n=new Date(),end=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),start=new Date(n.getFullYear(),n.getMonth(),n.getDate(),6),left=end-n;
 return {frac:Math.max(0,Math.min(1,left/(end-start))),txt:unitF('hour',Math.floor(left/36e5))+' '+unitF('minute',Math.floor(left%36e5/6e4))};
}
function card(k,D,W){
 const L=S.lvl[k],g=goal(L),p=num(D[k]),st=streak(k),nd=need(L),xp=S.xp[k],ready=L<MAXL&&xp>=nd,open=OPEN===k,full=p>=g;
 let h=`<div class="sc${open?' open':''}" style="--c:var(--${k})"><button class="sch" data-open="${k}" aria-expanded="${open}"><span class="sct"><span class="scn">${NAME[k]}</span><span class="scl">${tx('Level {0}/{1}',L,MAXL)}</span><span class="scs">${TIER[L-1]} · <svg><use href="#i-flame"/></svg>${txp(st,'{0} day','{0} days')}</span><span class="sr">${txp(g,'{1} of {0} point today','{1} of {0} points today',p)}</span></span>${ring(k,p/g)}</button>`;
 if(open){
  const rl=riskLine(k), xr=L>=MAXL?tx('Max level'):ready?tx('Level test unlocked'):tx('XP {0} / {1} to level {2}',fmt(xp),fmt(nd),L+1);
  h+=`<div class="win"><div class="wt"><span>${full?tx('Today’s ring is full'):tx('Today’s window')}</span><svg><use href="#i-glass"/></svg></div>
  <div class="bar"><i style="width:${Math.round((full?1:W.frac)*100)}%"></i></div>
  <div class="wrow"><span>${full?txp(2*g,'You can keep earning XP up to {0} point','You can keep earning XP up to {0} points'):tx('{0} left to fill the ring',W.txt)}</span><span>${txp(g,'<b>{1}</b> / {0} point','<b>{1}</b> / {0} points',p)}</span></div>
  <div class="bar xp"><i style="width:${L>=MAXL?100:Math.round(Math.min(xp/nd,1)*100)}%"></i></div>
  <div class="wrow"><span>${xr}</span></div>${rl?`<p class="wnote">${esc(rl)}</p>`:''}
  <div class="wacts"><button class="mini" data-addk="${k}">${tx('Add activity')}</button>${ready?`<button class="mini ghost" data-test="${k}">${tx('Take the test')}</button>`:''}</div></div>`;
 }
 return h+'</div>';
}

function renderHome(){
 const t=today(),D=dayR(t),[stTxt,stCol]=status();
 if(OPEN===null) OPEN=K.find(k=>num(D[k])<goal(S.lvl[k]))||'h';
 $('#phead').innerHTML=`<div class="phead"><div><div class="nk">${esc(S.nick)}</div><div class="status" style="color:${stCol}">${stTxt}</div></div><div class="ava" aria-hidden="true">${esc(S.nick.slice(0,1).toUpperCase())}</div></div>
  <div class="meta"><span>${tx('Total level <b>{0}</b>',sum(S.lvl))}</span><span>${txp(Math.round(sum(S.tot)),'<b>{0}</b> point','<b>{0}</b> points')}</span><span title="${esc(tx('Days in a row with all rings full'))}"><svg><use href="#i-flame"/></svg>${txp(fullStreak(),'<b>{0}</b> full day','<b>{0}</b> full days')}</span></div>`;
 const W=dayWindow();
 $('#risk').innerHTML=riskCards(D);
 $('#cards').innerHTML=K.map(k=>card(k,D,W)).join('');
 const steps=D.e.find(e=>e.a==='steps'),sg=Math.min(4000+1000*(S.lvl.s-1),12000),water=D.e.some(e=>e.a==='water'),b=bmi(S.kg,S.cm);
 $('#stepsNote').innerHTML=NATIVE?(HC.on?tx('Steps come in from Health Connect every time you open the app.'):HC.avail===null?'':tx('Steps can come straight from your phone. <button class="linkbtn" data-act="setup">Set it up in a minute</button>'))
  :isAndroid?tx('Enter your steps here. In the Lifebar Android app they come straight from your phone. <button class="linkbtn" data-act="apkhelp">Get the app</button>')
  :tx('Enter your steps here. Automatic step tracking is in the Lifebar Android app.');
 $('#bgrid').innerHTML=`<div class="tile" style="--c:var(--s)"><small>${tx('Steps today')}</small><span class="v">${fmt(steps?steps.n:0)}</span><small>${tx('of {0}',fmt(sg))}</small></div>
  <div class="tile" style="--c:var(--h)"><small>${tx('Healthy meals')}</small><span class="v">${fmt(doneAmt('meal'))}</span><button class="mini" data-q="meal" data-n="1">${tx('+1 meal')}</button></div>
  <div class="tile" style="--c:var(--h)"><small>${tx('2 liters of water')}</small><span class="v">${water?tx('Done'):tx('Not yet')}</span>${water?'':`<button class="mini" data-q="water" data-n="1">${tx('Check off')}</button>`}</div>
  <div class="tile"><small>${tx('BMI')}</small><span class="v">${b?dec(b):'–'}</span><small>${S.kg?dec(S.kg)+' kg':tx('Add your weight in Profile')}</small></div>`;
 $('#quests').innerHTML=quests().map(q=>{
  const A=AC[q.a],have=doneAmt(q.a),done=have>=q.n,est=Math.round(q.n*A.r*mult(A.k));
  let act;
  if(done) act=`<span class="ok" aria-label="${esc(tx('Done'))}"><svg><use href="#i-check"/></svg></span>`;
  else if(q.a==='steps') act=`<span class="tag">${fmt(have)} / ${fmt(q.n)}</span>`;
  else act=`<button class="mini" data-q="${q.a}" data-n="${q.n}">${tx('Done')}</button>`;
  return `<li style="--c:var(--${A.k})"><span class="dot"></span><span class="qt">${esc(q.t)}<small>${NAME[A.k]} · ${txp(est,'+{0} point','+{0} points')}</small></span>${act}</li>`;
 }).join('');
 $('#tests').innerHTML=K.map(k=>{
  const L=S.lvl[k],nd=need(L),xp=S.xp[k];
  if(L>=MAXL) return `<li style="--c:var(--${k})"><span class="dot"></span><span class="qt"><b>${NAME[k]}</b><small>${tx('You reached the max level.')}</small></span></li>`;
  const ready=xp>=nd;
  return `<li style="--c:var(--${k})"><span class="dot"></span><span class="qt"><b>${tx('{0} → level {1}',NAME[k],L+1)}</b><small>${esc(test(k,L))}</small></span>${ready?`<button class="mini" data-test="${k}">${tx('I passed it')}</button>`:`<span class="tag">${tx('{0} XP to go',fmt(nd-xp))}</span>`}</li>`;
 }).join('');
 $('#ladderBody').innerHTML=K.map(k=>{
  const L=S.lvl[k],items=[];
  for(let i=1;i<MAXL;i++) items.push(`<li class="${i<L?'done':i===L?'cur':''}"><b>${tx('Level {0}',i+1)}</b>${esc(test(k,i))}</li>`);
  return `<h4 style="color:var(--${k})">${NAME[k]}${k==='s'&&S.low?' · '+tx('low impact until level 7'):''}</h4><ol class="lad" style="--c:var(--${k})">${items.join('')}</ol>`;
 }).join('');
}

function renderLog(){
 $$('.pick button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===LK));
 $('#pickHelp').textContent=HELP[LK];
 const acts=ACT.filter(a=>a.k===LK&&!a.hid), groups=[...new Set(acts.map(a=>a.g))], D=dayR(today());
 $('#acts').innerHTML=groups.map(g=>`<h4>${esc(g)}</h4><div class="chips" style="--c:var(--${LK})">${acts.filter(a=>a.g===g).map(a=>`<button class="chip" data-a="${a.id}" aria-pressed="${LA===a.id}">${esc(a.n)}${a.b&&D.e.some(e=>e.a===a.id)?' ✓':''}</button>`).join('')}</div>`).join('');
 const es=[...D.e].reverse();
 $('#todayLog').innerHTML=es.length?es.map(e=>{const A=AC[e.a]||{n:e.a,k:'h',u:''};return `<li style="--c:var(--${A.k})"><span class="dot"></span><span class="qt">${esc(A.n)}${A.b?'':' · '+fmt(e.n)+' '+esc(unitOf(A,e.n))}<small>${NAME[A.k]}</small></span><span class="pts">+${num(e.p)}</span><button class="x" data-del="${esc(e.id)}" aria-label="${esc(tx('Delete'))}"><svg><use href="#i-x"/></svg></button></li>`}).join(''):'<li class="mut">'+tx('Nothing yet today. Pick an activity above.')+'</li>';
 updPrev();
}
function selectAct(a){
 LA=a; const A=AC[a];
 $('#actForm').hidden=false; $('#actForm').style.setProperty('--c','var(--'+A.k+')');
 $('#actName').textContent=A.n; $('#amtRow').hidden=!!A.b;
 $('#amt').value=a==='steps'?(dayR(today()).e.find(e=>e.a==='steps')?.n||A.d):A.d;
 $('#amt').step=1;
 $('#addBtn').textContent=A.b?tx('Check off'):a==='steps'?tx('Save steps'):tx('Add');
 renderLog();
}
function updPrev(){
 if(!LA||!S) return;
 const A=AC[LA],n=A.b?1:num($('#amt').value),{p,capped}=calcPts(LA,n),m=mult(A.k);
 $('#unit').textContent=unitOf(A,n);
 let t=txp(p,'≈ +{0} {1} point','≈ +{0} {1} points',NAME[A.k]);
 if(m>1) t+=' · '+tx('streak ×{0}',m.toLocaleString(LOC,{minimumFractionDigits:2,maximumFractionDigits:2}));
 if(capped) t+=' · '+tx('today’s limit reached');
 if(LA==='steps') t+=' · '+tx('replaces today’s steps');
 if(A.b&&dayR(today()).e.some(e=>e.a===LA)) t=tx('Already checked off today');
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
 $('#board').innerHTML=rows.slice(0,100).map((r,i)=>`<li class="${r.id===me.id?'me':'other'}"><span class="rk">${i+1}</span><span><b>${esc(r.id===me.id?String(r.nk||tx('Player')).slice(0,24):nameOf(r.id,r.nk))}${r.id===me.id?' '+(USER||!sb?(myNameHidden()?tx('(you · name hidden)'):tx('(you)')):tx('(you, no account)')):''}</b><span class="lvs">${K.map(k=>`<span style="color:var(--${k})">${NAME[k]} ${num(r.lv?.[k])||1}</span>`).join('')}</span></span><span class="pts">${fmt(sc(r))}</span>${r.id===me.id?'':`<button class="more" data-pl="${esc(r.id)}" aria-label="${esc(tx('Options for {0}',nameOf(r.id,r.nk)))}">⋯</button>`}</li>`).join('');
 const a=parseK(mk),b=parseK(addDays(mk,6)),f=x=>x.toLocaleDateString(LOC,{day:'numeric',month:'short'});
 let note=BP==='w'?f(a)+' – '+f(b):tx('All time');
 const extra=!sb?tx('The server isn’t set up yet, so you only see your own profile.'):bErr?bErr:myNameHidden()?tx('Several players reported your name, so others see “Hidden name”. Pick a new one in Profile.'):PL===null?tx('Loading the leaderboard…'):!USER?tx('Create an account in Profile so others can see you.'):rows.length<2?tx('It’s just you for now. Send the link to your friends.'):'';
 $('#bNote').textContent=extra?note+' · '+extra:note;
}

const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
function renderSpots(){
 const hid=S?.blocked||[], list=(sb?(SP||[]):LOCALSP).filter(s=>!hid.includes(s.by));
 $('#spHid').hidden=!hid.length;
 $('#spHid').innerHTML=hid.length?`${txp(hid.length,'You hid {0} person.','You hid {0} people.')} <button class="linkbtn" data-act="unhide">${tx('Show them again')}</button>`:'';
 if(sErr){$('#spots').innerHTML=`<p class="mut" style="margin-top:14px">${esc(sErr)}</p>`;return}
 if(sb&&SP===null){$('#spots').innerHTML=`<p class="mut" style="margin-top:14px">${tx('Loading spots…')}</p>`;return}
 if(!list.length){$('#spots').innerHTML=`<div class="card empty"><svg viewBox="0 0 24 24"><use href="#i-pin"/></svg><h3>${tx('No spots yet')}</h3><p class="mut">${tx('Add the first place where you like to meditate: a photo, a few words and the Google Maps link.')}</p></div>`;return}
 const t=today();
 $('#spots').innerHTML=list.map(s=>{
  const img=typeof s.photo==='string'&&PHOTO_RE.test(s.photo)?PHOTO_BASE+s.photo:okImg(s.pd)?s.pd:'';
  const url=typeof s.u==='string'&&s.u.startsWith('https://')?s.u:'';
  const done=S?.ci?.[s.id]===t, mine=(USER&&s.by===USER.id)||(!sb&&s.by==='local');
  return `<article class="spot">${img?`<img src="${esc(img)}" alt="${esc(s.t)}" loading="lazy">`:`<div class="noimg"><svg viewBox="0 0 24 24"><use href="#i-pin"/></svg></div>`}<div class="b">${s.hid&&mine?'<p class="warn">'+tx('Hidden after several reports. Only you can see it. Delete it, or write to us if you think it follows the rules.')+'</p>':''}<h3>${esc(s.t)}</h3>${s.d?`<p>${esc(s.d)}</p>`:''}<small>${tx('Added by {0}',esc(mine?String(s.nk||tx('you')).slice(0,24):nameOf(s.by,s.nk)))} · ${ago(s.at)}</small><div class="acts">${url?`<a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${tx('Open in Google Maps')}</a>`:''}<button class="btn" data-ci="${esc(s.id)}" ${done?'disabled':''}>${done?tx('You meditated here today'):tx('I meditated here · +20 {0}',NAME.f)}</button>${mine?`<button class="btn ghost" data-delspot="${esc(s.id)}">${tx('Delete')}</button>`:sb?`<button class="btn ghost" data-report="${esc(s.id)}">${tx('Report')}</button>`:''}</div></div></article>`;
 }).join('');
}

function renderAcct(){
 let h;
 if(!sb) h=`<h3>${tx('Account')}</h3><p class="mut">${tx('The server isn’t set up yet, so the app only works on this device.')}</p>`;
 else if(USER) h=`<h3>${tx('Account')}</h3><p>${tx('Signed in as <b>{0}</b>',esc(USER.email))}</p><div class="acts"><button class="btn ghost" data-act="logout">${tx('Sign out')}</button><button class="btn ghost" data-act="delacct">${tx('Delete account')}</button></div>`;
 else h=`<h3>${tx('Account')}</h3><p class="mut">${tx('Without an account, progress stays on this phone only and you don’t appear on the leaderboard.')}</p><div class="acts"><button class="btn" data-act="signup">${tx('Create an account')}</button><button class="btn ghost" data-act="signin">${tx('I have an account')}</button></div>`;
 $('#acct').innerHTML=h;
}
function renderConn(){
 let h=`<h3>${tx('Steps from your phone')}</h3>`;
 if(NATIVE){
  if(HC.avail===false) h+=`<p>${tx('Steps come from Health Connect, the Google app that collects health data on your phone. It’s missing on this phone or needs an update.')}</p><div class="acts"><button class="btn" data-act="g-hcinstall">${tx('Install Health Connect')}</button></div>`;
  else if(HC.on) h+=`<p>${tx('Connected to Health Connect. Steps are read automatically when you open the app, including yesterday’s.')}</p><p class="mut">${tx('Health Connect collects steps from Samsung Health, Google Fit, Fitbit and your watch. In Samsung Health, turn on syncing with Health Connect in its settings.')}</p>${HC.err?'<p class="err">'+tx('The last read failed: {0}',esc(HC.err))+'</p>':''}<div class="acts"><button class="btn ghost" data-act="hcsync">${tx('Read now')}</button><button class="btn ghost" data-act="hcdiag">${tx('Check steps')}</button><button class="btn ghost" data-act="setup">${tx('Setup guide')}</button></div>`;
  else h+=`<p>${tx('Let Lifebar read your steps from Health Connect, so you don’t have to type them in.')}</p><p class="mut">${tx('Lifebar only reads your step count. It doesn’t read or write anything else.')}</p><div class="acts"><button class="btn" data-act="hc">${tx('Connect Health Connect')}</button><button class="btn ghost" data-act="hcdiag">${tx('Check steps')}</button></div>`;
 }else if(isAndroid){
  h+=`<p>${tx('Steps come straight from your phone only in the Lifebar Android app. A website isn’t allowed to read them.')}</p>`+(STORE?`<div class="acts"><a class="btn" href="${esc(STORE)}">${tx('Get it on Google Play')}</a></div>`:`<div class="acts"><a class="btn" href="${esc(APK)}">${tx('Download the app')}</a><button class="btn ghost" data-act="apkhelp">${tx('How to install it')}</button></div>`);
 }else{
  h+=STORE?`<p class="mut">${tx('On Android, steps come in from Health Connect in the Lifebar Android app.')} <a href="${esc(STORE)}" target="_blank" rel="noopener">${tx('Get it on Google Play')}</a>. ${tx('Apple Health support comes when the app is in the App Store.')}</p>`
   :`<p class="mut">${tx('On Android, steps come in from Health Connect in the Lifebar Android app.')} ${tx('You download it from Profile by opening {0} on your phone.',esc(SITE.replace(/^https?:\/\//,'')))} ${tx('Apple Health support comes when the app is in the App Store.')}</p>`;
 }
 $('#conn').innerHTML=h;
}
function apkHelp(){
 if(STORE){location.href=STORE;return}
 sheet(tx('The Lifebar Android app'),[
  tx('Tap “Download”. If Chrome asks, choose “Download anyway”.'),
  tx('Open lifebar.apk from the notification or from Downloads.'),
  tx('Your phone asks for permission to install apps from Chrome: tap Settings, turn on “Allow from this source”, then go back.'),
  tx('Tap Install. If Play Protect appears, choose “More details”, then “Install anyway”.'),
  tx('Open Lifebar, sign in and tap “Connect Health Connect” in Profile.')
 ],tx('The app isn’t in Google Play yet, which is why Android asks for these confirmations. Your progress lives in your account, so you use the same account on the website and in the app.'),tx('Download'),()=>{location.href=APK});
}

/* ---------- steps from Health Connect (Android app) ---------- */
const LHC='lifebar.hc';
const HC={avail:null,on:false,at:0,busy:false,err:'',done:false};
async function hcInit(){
 if(!Health) return;
 try{HC.avail=!!(await Health.isAvailable()).available}catch(e){HC.avail=false}
 if(HC.avail&&store.get(LHC)==='1'){
  try{const s=await Health.checkAuthorization({read:['steps']});HC.on=(s.readAuthorized||[]).includes('steps')}catch(e){HC.on=false}
  if(!HC.on) store.del(LHC);
 }
 if(HC.avail===false||(store.get(LSETUP)==='done'&&!HC.on)) planReminder(false);
 if(!HC.on) HC.done=true;
 render();
 if(HC.on) hcSync(true); else settle();
}
const errMsg=e=>String(e&&e.message||e||tx('unknown error')).slice(0,200);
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
  }catch(e){out.err+=(out.err?' · ':'')+'Records: '+errMsg(e)}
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
 HC.busy=false; HC.done=true; settle();
 if(VIEW==='me'&&S&&!AUTH) renderConn();
 return n;
}
// The “Check steps” screen: shows exactly what Lifebar sees in Health Connect.
async function hcDiag(){
 if(!Health) return;
 toast(tx('Checking Health Connect…'));
 const L=[];
 let avail=null, granted=null;
 try{const a=await Health.isAvailable();avail=!!a.available;L.push(avail?tx('Health Connect: found on this phone.'):tx('Health Connect: unavailable ({0}).',a.reason||tx('unknown reason')))}catch(e){L.push(tx('Health Connect: not responding ({0}).',errMsg(e)))}
 if(avail){
  try{const s=await Health.checkAuthorization({read:['steps']});granted=(s.readAuthorized||[]).includes('steps');L.push(granted?tx('Step access: yes.'):tx('Step access: no. Tap “Connect Health Connect” and allow Steps.'))}catch(e){L.push(tx('Step access: can’t check ({0}).',errMsg(e)))}
 }
 let r=null;
 if(avail&&granted!==false){
  const now=new Date(), t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  r=await hcSteps(t0,now,true);
  L.push(r.agg===null?tx('Today’s total in Health Connect: failed.'):txp(r.agg,'Today’s total in Health Connect: {0} step.','Today’s total in Health Connect: {0} steps.'));
  const src=Object.entries(r.src).sort((a,b)=>b[1]-a[1]);
  L.push(r.count?tx('Today’s records: {0}. By app: {1}.',fmt(r.count),src.map(([k,v])=>k+' '+fmt(v)).join(', ')):tx('Today’s records: none. No app sent steps to Health Connect today.'));
  if(r.err) L.push(tx('Error: {0}',r.err));
 }
 let tip='';
 if(avail===false) tip=tx('Install or update Health Connect from Google Play, then come back.');
 else if(granted===false) tip=tx('Lifebar isn’t allowed to read your steps. Tap “Connect Health Connect” in Profile.');
 else if(r&&r.err&&!r.count&&!r.agg) tip=tx('Health Connect refused the read. Open Health Connect settings → App permissions → Lifebar, check that Steps is allowed, then try again.');
 else if(r&&!r.count&&!r.agg) tip=tx('The app where you see your steps isn’t sending them to Health Connect. In Samsung Health: Settings → Health Connect, then allow it to write Steps. In Google Fit: Profile → Settings → Health Connect. Then open Samsung Health or Google Fit once so it sends the steps, and come back here.');
 else if(r&&r.count&&!r.agg) tip=tx('Health Connect has your steps but leaves them out of its total. Lifebar now reads them straight from the records. You can check in Health Connect: Data and access → Steps → App priority.');
 else tip=tx('Everything looks fine. If the number differs from your health app, that app still has steps it hasn’t sent to Health Connect; it updates within a few minutes.');
 HC.at=0; hcSync(true);
 sheet(tx('Step check'),L,tip,tx('Health Connect settings'),()=>Health.openHealthConnectSettings().catch(()=>toast(tx('Search for “Health Connect” in Google Play.'))));
}

/* ---------- first-run guide (Android app) ---------- */
const FIT=[
 {pkg:'com.sec.android.app.shealth',name:'Samsung Health',how:[tx('Tap “Open Samsung Health”.'),tx('At the top right, tap ⋮ or ≡, then Settings.'),tx('Go to Health Connect and allow Samsung Health to write Steps. You can also choose “Allow all”.'),tx('Come back to Lifebar. It checks for your steps automatically.')]},
 {pkg:'com.google.android.apps.fitness',name:'Google Fit',how:[tx('Tap “Open Google Fit”.'),tx('At the bottom, tap Profile, then the settings gear at the top.'),tx('Tap “Manage Health Connect” and turn on syncing.'),tx('Come back to Lifebar. It checks for your steps automatically.')]},
 {pkg:'com.fitbit.FitbitMobile',name:'Fitbit',how:[tx('Tap “Open Fitbit”.'),tx('Tap your profile picture, then App Settings.'),tx('Go to Health Connect and turn on syncing.'),tx('Come back to Lifebar. It checks for your steps automatically.')]}
];
const FITX=[tx('Open the app where you see your steps.'),tx('Look for “Health Connect” in its settings.'),tx('Allow it to write Steps to Health Connect.'),tx('Come back to Lifebar. It checks for your steps automatically.')];
const APPN={'com.google.android.apps.healthdata':'Health Connect','com.xiaomi.wearable':'Mi Fitness','com.huawei.health':'Huawei Health'};
function appName(p){const a=FIT.find(x=>x.pkg===p);return a?a.name:APPN[p]||p||tx('unknown')}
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
  let r=await hcSteps(t0,now,true), day='today';
  if(!r.n){const ry=await hcSteps(y0,t0,true);if(ry.n){r=ry;day='yesterday'}}
  G.err=r.n?'':r.err;
  if(r.n){G.steps=r.n;G.day=day;G.src=r.top.replace(/ \(.*\)$/,'');HC.at=0;hcSync(true);toast(tx('It works! Steps are coming from your phone.'))}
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
 // 1. Lifebar may read steps
 if(!s1){
  if(HC.avail===null) b=`<p class="wait"><i class="pulse"></i>${tx('Looking for Health Connect on your phone…')}</p>`;
  else if(!HC.avail) b=`<p>${tx('Steps go through Health Connect, Google’s app for health data. It’s missing on your phone or needs an update.')}</p><div class="acts"><button class="btn" data-act="g-hcinstall">${tx('Install Health Connect')}</button></div><small>${tx('After installing it, come back here.')}</small>`;
  else b=`<p>${tx('Tap the button, then in the Health Connect window turn on Steps and tap Allow. Lifebar only reads your step count.')}</p><div class="acts"><button class="btn" data-act="g-perm">${tx('Allow steps')}</button></div>`
   +(G.denied?`<p class="err">${tx('Access wasn’t given. If the window no longer appears, open Health Connect settings → App permissions → Lifebar and turn on Steps.')}</p><div class="acts"><button class="btn ghost" data-act="hcset">${tx('Health Connect settings')}</button></div>`:'');
 }
 h+=li(1,s1?'done':'now',tx('Let Lifebar see your steps'),s1?tx('Access granted in Health Connect.'):'',b);
 // 2. the step app sends steps to Health Connect
 b='';
 if(s1&&!s3){
  if(G.apps&&G.apps.length>1) b+='<div class="segc">'+G.apps.map(p=>`<button data-gapp="${esc(p)}" aria-pressed="${p===G.app}">${esc(appName(p))}</button>`).join('')+'</div>';
  b+='<ol class="steps">'+(app?app.how:FITX).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
  b+='<div class="acts">'+(app?`<button class="btn" data-act="g-open">${tx('Open {0}',esc(app.name))}</button>`:'')+`<button class="btn ghost" data-act="hcset">${tx('Health Connect settings')}</button></div>`;
  b+=`<small>${tx('Menu names can differ slightly between versions.')}</small>`;
 }
 h+=li(2,s3?'done':s1?'now':'todo',app?tx('{0} sends your steps',esc(app.name)):tx('Your step app sends your steps'),s3?tx('Working.'):'',b);
 // 3. check
 b='';
 if(s1&&!s3){
  b=`<p class="wait"><i class="pulse"></i>${tx('Waiting for steps. Checking every few seconds.')}</p><small>`+(app?tx('{0} sends steps when you open it or every few minutes.',esc(app.name)):tx('Steps arrive when your app sends them, usually within a few minutes.'))+' '+tx('If you have 0 steps today, walk a little with your phone.')+'</small>'
   +(G.err?'<p class="err">'+tx('The last check failed: {0}',esc(G.err))+'</p>':'')
   +`<div class="acts"><button class="btn ghost" data-act="g-check">${tx('Check now')}</button><button class="btn ghost" data-act="hcdiag">${tx('See details')}</button></div>`;
 }
 const got=!s3?'':G.day==='yesterday'?(G.src?txp(G.steps,'Got {0} step from yesterday from {1}.','Got {0} steps from yesterday from {1}.',esc(G.src)):txp(G.steps,'Got {0} step from yesterday.','Got {0} steps from yesterday.'))
  :(G.src?txp(G.steps,'Got {0} step from today from {1}.','Got {0} steps from today from {1}.',esc(G.src)):txp(G.steps,'Got {0} step from today.','Got {0} steps from today.'));
 h+=li(3,s3?'done':s1?'now':'todo',tx('Checking that steps arrive'),got,b);
 // 4. reminder
 if(Notif){
  b='';
  if(now===4) b=`<p>${tx('If steps stop reaching Lifebar one day, your phone shows a notification that brings you here. That’s all.')}</p><div class="acts"><button class="btn" data-act="g-notif">${tx('Turn on the reminder')}</button><button class="btn ghost" data-act="g-nonotif">${tx('No, thanks')}</button></div>`
   +(G.perm==='denied'?'<p class="err">'+tx('Notifications are off for Lifebar. Turn them on in Settings → Apps → Lifebar → Notifications, then tap again.')+'</p>':'');
  h+=li(4,s4?'done':now===4?'now':'todo',tx('Tell me if steps stop'),s4?(notifOn()?tx('On.'):tx('No reminders.')):'',b);
 }
 $('#gSteps').innerHTML=h;
 $('#gAll').hidden=!!now;
 $('#gDone').hidden=!s3; $('#gLater').hidden=s3;
 if(now&&G.now&&now!==G.now){const el=$(`[data-gs="${now}"]`);if(el)el.scrollIntoView({block:'center',behavior:'smooth'})}
 G.now=now;
}
async function gPerm(){
 let r;
 try{r=await Health.requestAuthorization({read:['steps']})}catch(e){return toast(tx('Couldn’t open Health Connect.'))}
 HC.on=(r.readAuthorized||[]).includes('steps');
 G.denied=!HC.on;
 if(HC.on){store.set(LHC,'1');toast(tx('Access granted. Now checking your steps.'))}
 renderSetup(); gCheck();
}
async function openApp(url){
 if(!Launch) throw new Error('AppLauncher missing');
 const r=await Launch.openUrl({url});
 if(!r.completed) throw new Error('not opened');
}
function hcInstall(){
 Health.openHealthConnectSettings()
  .catch(()=>openApp('market://details?id=com.google.android.apps.healthdata'))
  .catch(()=>{location.href='https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata'});
}
async function gNotif(){
 try{G.perm=(await Notif.requestPermissions()).display}catch(e){G.perm='denied'}
 if(G.perm==='granted'){store.set(LNOTIF,'1');toast(tx('The reminder is on.'));HC.at=0;hcSync(true)}
 renderSetup();
}
// Anunțul „pașii nu mai vin”. Telefonul nu poate citi pașii cu Lifebar închis, așa că anunțul
// se programează pentru a doua zi la prânz când Lifebar nu vede pași și se anulează când îi vede.
const REM=7001;
const notifChannel=()=>Notif.createChannel({id:'pasi',name:tx('Phone steps'),description:tx('A reminder when steps stop reaching Lifebar'),importance:3,visibility:1});
async function planReminder(ok){
 if(!Notif||store.get(LNOTIF)!=='1') return;
 try{
  if(ok){await Notif.cancel({notifications:[{id:REM}]});return}
  const {notifications=[]}=await Notif.getPending();
  if(notifications.some(x=>x.id===REM)) return;
  await notifChannel();
  const at=new Date(); at.setDate(at.getDate()+1); at.setHours(12,0,0,0);
  await Notif.schedule({notifications:[{id:REM,channelId:'pasi',title:tx('Steps aren’t reaching Lifebar'),
   body:HC.on?tx('No steps have come from your phone since yesterday. Tap and we’ll check it together in a minute.'):tx('Lifebar isn’t allowed to read your steps. Tap to reconnect.'),
   schedule:{at,allowWhileIdle:true},extra:{go:'setup'}}]});
 }catch(e){}
}

function renderMe(){
 renderAcct();
 renderConn();
 const b=bmi(num($('#pKg').value),num($('#pCm').value));
 $('#pBmi').textContent=b?(b>=30?tx('BMI {0}. The low-impact track is recommended.',dec(b)):tx('BMI {0}.',dec(b))):'';
 $('#pSync').textContent=SYNCS[SYNC][2];
 $('#adPriv').hidden=!(NATIVE&&Ads);
 $('#pNickWarn').hidden=!myNameHidden();
 if(AppP&&!renderMe.ver){renderMe.ver=1;AppP.getInfo().then(i=>{$('#ver').textContent=' · '+tx('Version {0}',i.version+' ('+i.build+')')}).catch(()=>{})}
}
function fillProf(){$('#pNick').value=S.nick;$('#pKg').value=S.kg||'';$('#pCm').value=S.cm||'';$('#pLow').checked=S.low}
// Language in Profile: saved on this device; the page reloads in the new language.
const LLANG='lifebar.lang';
function langPicker(){
 const el=$('#pLang'), cur=store.get(LLANG);
 el.innerHTML=`<option value="">${esc(tx('Phone language'))}</option>`+Object.entries(LANGS).map(([k,v])=>`<option value="${k}" lang="${k}">${v}</option>`).join('');
 el.value=LANGS[cur]?cur:'';
 el.onchange=()=>{if(el.value)store.set(LLANG,el.value);else store.del(LLANG);location.reload()};
}
langPicker();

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
 if(inApp&&(isIOS||isAndroid)) return {t:tx('You’re in another app’s browser. Open Lifebar in {0} to add it to your home screen.',isIOS?'Safari':'Chrome'),b:tx('Show me how')};
 if(deferredPrompt) return {t:isIOS||isAndroid?tx('Add Lifebar to your home screen, like an app.'):tx('Install Lifebar as an app on your computer.'),b:tx('Install')};
 if(isIOS||isAndroid) return {t:tx('Add Lifebar to your home screen, like an app.'),b:tx('Show me how')};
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
 $('#pInstTxt').textContent=NATIVE?tx('You’re using the Lifebar Android app. Send the link to your friends so you can see each other on the leaderboard.'):st?tx('Lifebar is installed on this phone.')+(isAndroid?' '+tx('Press and hold the icon for shortcuts: Add activity, Spots and Leaderboard.'):'')
  :I?I.t:tx('On your phone, open {0} in Chrome (Android) or Safari (iPhone) and add the app to your home screen from there.',siteUrl().replace(/^https?:\/\//,''));
 $('#pInstBtn').hidden=st;
 $('#pInstBtn').textContent=!I?tx('How to put it on my phone'):I.b===tx('Install')?tx('Install the app'):I.b;
}
async function install(){
 if(deferredPrompt&&!inApp){
  const p=deferredPrompt;deferredPrompt=null;
  p.prompt();
  let ch=null;try{ch=await p.userChoice}catch(e){}
  renderInstall();
  if(ch&&ch.outcome==='accepted') toast(tx('Done! You’ll find Lifebar on your home screen.'));
  return;
 }
 const why=tx('The browser inside WhatsApp, Instagram or Facebook can’t add apps to your home screen.');
 if(inApp&&isAndroid) return sheet(tx('Open in Chrome'),[tx('Tap the button below to open Lifebar in Chrome.'),tx('If nothing happens, tap the ⋮ menu in the top corner and choose “Open in Chrome” or “Open in browser”.'),tx('In Chrome, tap Install.')],why,tx('Open in Chrome'),()=>{location.href='intent://'+location.host+location.pathname+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(siteUrl())+';end'});
 if(inApp&&isIOS) return sheet(tx('Open in Safari'),[tx('Tap the ⋯ button or the compass icon in the corner of the screen.'),tx('Choose “Open in Safari”.'),tx('In Safari, tap Share, then “Add to Home Screen”.')],why);
 if(iosOther) return sheet(tx('Add Lifebar to your home screen'),[tx('Tap the Share button, the square with an up arrow, next to the address bar.'),tx('Choose “Add to Home Screen”. If it’s not there, open the link in Safari.'),tx('Tap “Add”.')],tx('Then open Lifebar from the icon on your home screen.'));
 if(isIOS) return sheet(tx('Add Lifebar to your home screen'),[tx('Tap the Share button in Safari: the square with an up arrow. On iOS 26 it’s in the ⋯ menu in the bottom bar.'),tx('Scroll down and choose “Add to Home Screen”.'),tx('Tap “Add”.')],tx('Then open Lifebar from the icon on your home screen. It opens full screen, like an app.'));
 if(isAndroid) return sheet(tx('Add Lifebar to your home screen'),[tx('Tap the ⋮ menu in the top right corner of Chrome.'),tx('Choose “Install app” or “Add to Home screen”.'),tx('Confirm with “Install”.')],tx('In Samsung Internet: the ≡ menu, then “Add page to” and “Home screen”.'));
 return sheet(tx('Put Lifebar on your phone'),[tx('Open {0} on your phone. The easiest way is to send yourself the link with the “Send the link” button.',siteUrl().replace(/^https?:\/\//,'')),tx('On Android, in Chrome: tap Install.'),tx('On iPhone, in Safari: Share, then “Add to Home Screen”.')],tx('On a computer, in Chrome or Edge, you can install Lifebar from the install icon in the address bar.'));
}
async function share(){
 const url=siteUrl(), text=tx('Join me on Lifebar: Health, Stamina and Focus from workouts, healthy eating and meditation. See who climbs the leaderboard faster.');
 if(navigator.share){try{await navigator.share({title:'Lifebar',text,url})}catch(e){}return}
 try{await navigator.clipboard.writeText(url);toast(tx('Link copied. Paste it into a message.'))}catch(e){toast(url)}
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
 $('#mT').textContent=title;$('#mB').textContent=body;$('#mB').hidden=false;$('#mL').hidden=true;$('#mC').hidden=true;$('#mS').textContent=sm;
 $('#mOk').hidden=false;$('#mOk').textContent=ok;$('#mNo').textContent=no;$('.mrow').classList.remove('one');
 $('#modal').hidden=false;$('#mOk').focus();
 $('#mOk').onclick=()=>{closeM();fn()};
}
// A list of choices; fn gets the index of the one picked.
function choose(title,body,opts,fn){
 $('#mT').textContent=title;$('#mB').textContent=body;$('#mB').hidden=!body;$('#mL').hidden=true;$('#mS').textContent='';
 $('#mC').innerHTML=opts.map((o,i)=>`<button class="btn ghost" data-choice="${i}">${esc(o)}</button>`).join('');$('#mC').hidden=false;
 $('#mC').onclick=e=>{const b=e.target.closest('[data-choice]');if(!b)return;closeM();fn(+b.dataset.choice)};
 $('#mOk').hidden=true;$('#mNo').textContent=tx('Cancel');$('.mrow').classList.add('one');
 $('#modal').hidden=false;$('#mC button').focus();
}
function sheet(title,steps,sm,ok,fn){
 $('#mT').textContent=title;$('#mB').hidden=true;$('#mC').hidden=true;$('#mS').textContent=sm||'';
 $('#mL').innerHTML=steps.map(s=>`<li>${esc(s)}</li>`).join('');$('#mL').hidden=false;
 $('#mOk').hidden=!ok;$('#mNo').textContent=ok?tx('Close'):tx('Got it');$('.mrow').classList.toggle('one',!ok);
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
 $('#oBmi').textContent=!b?'':b>=30?tx('BMI {0}. Stamina starts on the low-impact track (walking, cycling, swimming) to protect your knees. If you have health problems, talk to a doctor first.',dec(b)):tx('BMI {0}.',dec(b));
}
$('#oKg').oninput=onbBmi;$('#oCm').oninput=onbBmi;
$('#onbForm').onsubmit=e=>{
 e.preventDefault();
 const nick=$('#oNick').value.trim().slice(0,24);
 if(!nick){const x=$('#oErr');x.textContent=tx('Pick a player name.');x.hidden=false;return $('#oNick').focus()}
 const lv={};K.forEach(k=>lv[k]=Number(document.querySelector(`input[name=a${k}]:checked`)?.value||1));
 S=fresh(nick,num($('#oKg').value),num($('#oCm').value),lv);
 OPEN=null; save(); go('home'); toast(tx('Profile created. Your first mission is waiting.'));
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
 if(d.rescue) return rescue(d.rescue);
 if(d.test){const k=d.test,L=S.lvl[k];return ask(tx('{0} level {1} test',NAME[k],L+1),test(k,L),tx('Be honest, the test is for you. Later, a friend will be able to confirm it, or you’ll be able to attach a short video.'),tx('I passed it'),tx('Not yet'),()=>passTest(k))}
 if(d.p){BP=d.p;return renderBoard()}
 if(d.s){BS=d.s;return renderBoard()}
 if(d.ci) return checkin(d.ci);
 if(d.delspot) return delSpot(d.delspot);
 if(d.report) return report(d.report);
 if(d.pl) return playerMenu(d.pl);
 if(d.gapp){G.app=d.gapp;return renderSetup()}
 if(d.act==='install') return install();
 if(d.act==='hc'||d.act==='setup') return openSetup();
 if(d.act==='g-perm') return gPerm();
 if(d.act==='g-hcinstall') return hcInstall();
 if(d.act==='g-open'){const a=FIT.find(x=>x.pkg===G.app);return a&&openApp(a.pkg).catch(()=>toast(tx('Couldn’t open {0}. Open it from your phone’s app list.',a.name)))}
 if(d.act==='g-check'){G.err='';return gCheck()}
 if(d.act==='g-notif') return gNotif();
 if(d.act==='g-nonotif'){store.set(LNOTIF,'0');return renderSetup()}
 if(d.act==='hcsync') return hcSync(true).then(n=>toast(!HC.on?tx('Health Connect isn’t connected.'):n?txp(n,'Today: {0} step in Health Connect.','Today: {0} steps in Health Connect.'):HC.err?tx('Reading your steps failed. Tap “Check steps”.'):tx('Health Connect has no steps for today. Tap “Check steps”.')));
 if(d.act==='hcdiag') return hcDiag();
 if(d.act==='adpriv') return adPrivacy();
 if(d.act==='unhide'){S.blocked=[];save();renderSpots();return toast(tx('Everyone you hid is back.'))}
 if(d.act==='hcset') return Health&&Health.openHealthConnectSettings().catch(()=>toast(tx('Search for “Health Connect” in Google Play.')));
 if(d.act==='apkhelp') return apkHelp();
 if(d.act==='share') return share();
 if(d.act==='signup') return openAuth('up');
 if(d.act==='signin') return openAuth('in');
 if(d.act==='logout') return logout();
 if(d.act==='delacct') return ask(tx('Delete your account?'),tx('Your account, progress, leaderboard profile, spots and photos are deleted for good. This can’t be undone.'),'',tx('Delete account'),tx('Cancel'),deleteAccount);
});
$('#minus').onclick=()=>{const A=AC[LA];$('#amt').value=Math.max(0,num($('#amt').value)-(A.st||1));updPrev()};
$('#plus').onclick=()=>{const A=AC[LA];$('#amt').value=num($('#amt').value)+(A.st||1);updPrev()};
$('#amt').oninput=updPrev;
$('#actForm').onsubmit=e=>{e.preventDefault();if(LA)log(LA,$('#amt').value)};
$('#stepsForm').onsubmit=e=>{e.preventDefault();const v=num($('#stepsIn').value);if(v<=0)return toast(tx('Enter how many steps you have today'));log('steps',v);$('#stepsIn').value=''};
$('#profForm').onsubmit=e=>{
 e.preventDefault();
 const nick=$('#pNick').value.trim().slice(0,24);if(!nick)return toast(tx('Pick a player name'));
 S.nick=nick;S.kg=num($('#pKg').value);S.cm=num($('#pCm').value);S.low=$('#pLow').checked;
 save();renderMe();toast(tx('Saved'));
};
$('#pKg').oninput=renderMe;$('#pCm').oninput=renderMe;
$('#resetBtn').onclick=()=>ask(tx('Delete all progress?'),tx('Your levels, points and log are deleted for good. Your account and published spots stay.'),'',tx('Delete everything'),tx('Cancel'),async()=>{
 if(sb&&USER){try{await sb.from('states').delete().eq('id',USER.id);await sb.from('profiles').delete().eq('id',USER.id)}catch(e){}}
 S=null;OPEN=null;store.del(LS);
 go('home');
});
$('#instX').onclick=()=>{store.set(LINST,'1');renderInstall()};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;renderInstall()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;renderInstall()});
window.addEventListener('online',()=>{if(USER&&S){dirty=true;flush()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;settle();hcSync();if(G.open)gRefresh()});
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
 AppP.addListener('resume',()=>{settle();planDrop();hcSync();if(G.open)gRefresh();if(VIEW==='board')loadBoard()}).catch(()=>{});
}
setInterval(()=>{
 settle(); hcSync();
 if(!S||AUTH||document.hidden||!$('#modal').hidden) return;
 if(VIEW==='home') renderHome();
 else if(VIEW==='board') loadBoard();
},60000);

/* ---------- spots ---------- */
$('#spotToggle').onclick=()=>{
 if(sb&&!USER){toast(tx('Create an account to share spots'));return openAuth('up')}
 const f=$('#spotForm');f.hidden=!f.hidden;$('#spotToggle').textContent=f.hidden?tx('Add a spot'):tx('Close the form');if(!f.hidden)$('#spName').focus();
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
 if(!t) return fail(tx('Give the spot a name.'));
 const map=parseMap($('#spMap').value);
 if(!map) return fail(tx('Paste a Google Maps link (https://maps.app.goo.gl/…) or coordinates, for example 44.4268, 26.1025.'));
 if(!S) return fail(tx('Create your profile first.'));
 if(sb&&!USER) return openAuth('up');
 btn.disabled=true;btn.textContent=tx('Publishing…');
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
  $('#spotForm').reset();$('#spPrev').hidden=true;$('#spotForm').hidden=true;$('#spotToggle').textContent=tx('Add a spot');
  renderSpots();toast(tx('Spot published'));
 }catch(x){
  if(path) sb.storage.from('spots').remove([path]);
  fail(/fetch|network/i.test(String(x?.message))?tx('You’re offline. Try again.'):tx('Couldn’t publish the spot. Try again.'));
 }
 btn.disabled=false;btn.textContent=tx('Publish spot');
};
function checkin(id){
 if(!S) return;
 S.ci[id]=today();
 if(dayR(today()).e.some(e=>e.a==='spot')){save();render();toast(tx('You already got today’s bonus. Spot noted.'))}
 else log('spot',1);
}
function delSpot(id){
 ask(tx('Delete this spot?'),tx('It disappears for everyone.'),'',tx('Delete'),tx('Cancel'),async()=>{
  if(sb){
   const s=(SP||[]).find(x=>x.id===id);
   const {error}=await sb.from('spots').delete().eq('id',id);
   if(error) return toast(tx('Couldn’t delete the spot'));
   if(s&&s.photo&&PHOTO_RE.test(s.photo)) sb.storage.from('spots').remove([s.photo]);
   loadSpots();
  }else{LOCALSP=LOCALSP.filter(x=>x.id!==id);saveLSP();renderSpots()}
 });
}
// Reporting sends the spot for review and hides everything from that person for you.
/* ---------- reports and hiding ---------- */
const SPOT_WHY=[['photo',tx('Inappropriate photo')],['text',tx('Offensive title or description')],['place',tx('Private or unsafe place')],['spam',tx('Spam or fake')],['name',tx('Offensive player name')]];
async function sendSpotReport(id,why){
 let r=await sb.from('reports').insert({spot_id:id,reason:why});
 if(r.error&&r.error.code==='PGRST204') r=await sb.from('reports').insert({spot_id:id}); // server not updated yet
 return !r.error||r.error.code==='23505';
}
async function sendNameReport(player,nk){
 const r=await sb.from('name_reports').insert({player,nk:String(nk||'').slice(0,24)});
 return !r.error||r.error.code==='23505';
}
function hidePlayer(id){
 if(id&&!S.blocked.includes(id)){S.blocked.push(id);save()}
 renderSpots();renderBoard();
}
function report(id){
 if(!USER) return openAuth('in');
 const s=(SP||[]).find(x=>x.id===id); if(!s) return;
 const who=whoOf(s.by,s.nk);
 choose(tx('Report this spot'),tx('What’s wrong? We review every report and remove what breaks the community rules. You also won’t see {0} anymore.',who),SPOT_WHY.map(x=>x[1]),async i=>{
  const why=SPOT_WHY[i][0];
  const ok=why==='name'?await sendNameReport(s.by,s.nk):await sendSpotReport(id,why);
  if(!ok) return toast(tx('Couldn’t send the report. Try again later.'));
  hidePlayer(s.by); toast(tx('Thanks. We’ll review it, and {0} is hidden for you.',who));
 });
}
function playerMenu(id){
 const r=(PL||[]).find(x=>x.id===id); if(!r||!S) return;
 if(S.blocked.includes(id)) return choose(tx('Hidden player'),tx('You hid this player. Their name and spots are hidden for you.'),[tx('Show this player again')],()=>{
  S.blocked=S.blocked.filter(x=>x!==id);save();renderBoard();renderSpots();toast(tx('Shown again.'));
 });
 const name=nameOf(id,r.nk), hn=hiddenName(id,r.nk);
 choose(name,hn?tx('Several players reported this name, so it’s hidden until they pick a new one.'):tx('Is this name offensive or inappropriate? Reporting it also hides this player for you. If several people report the same name, it’s hidden for everyone.'),hn?[tx('Hide this player')]:[tx('Report name'),tx('Hide this player')],async i=>{
  if(!hn&&i===0){
   if(!USER) return openAuth('in');
   if(!await sendNameReport(id,r.nk)) return toast(tx('Couldn’t send the report. Try again later.'));
   hidePlayer(id); return toast(tx('Thanks. We’ll review it, and this player is hidden for you.'));
  }
  hidePlayer(id); toast(tx('Hidden. Tap ⋯ again to show them.'));
 });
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
  else{READY=true;if(!S&&!store.get(LSKIP)){AUTH=true;setAuthMode('up')}}
  sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{if(ev==='PASSWORD_RECOVERY')return openAuth('reset');onSession(s)},0));
  loadBoard(); loadSpots();
 }else{setSync('local');READY=true}
 const start=new URLSearchParams(location.search).get('v');
 if(['log','board','spots','me'].includes(start)&&S&&!AUTH){history.replaceState(null,'',location.pathname);go(start)}
 else render();
 hcInit();
 settle(); planDrop();
 if(!NATIVE&&'serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')) navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
})();

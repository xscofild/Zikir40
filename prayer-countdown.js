/* Diyanet annual schedule; date selection and countdown entirely local. */
(function(){
'use strict';
const data=window.ZIKIR_PRAYER_DATA;
const names=['Sabah','Güneş','Öğle','İkindi','Akşam','Yatsı'];
const prayers=[0,2,3,4,5], DAY=86400000;
const key='zikir40-prayer-city-v1', fmtCache={};
function parts(epoch,tz){
 const fmt=fmtCache[tz]||(fmtCache[tz]=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
 const o={};for(const p of fmt.formatToParts(new Date(epoch)))if(p.type!=='literal')o[p.type]=p.value;
 return o;
}
function dateKey(epoch,tz){const p=parts(epoch,tz);return p.year+'-'+p.month+'-'+p.day;}
function addDate(key,n){return new Date(Date.parse(key+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);}
function timesFor(city,date){
 if(!data||!data.cities||!Object.prototype.hasOwnProperty.call(data.cities,city)||!/^2027-\d\d-\d\d$/.test(date))return null;
 const epoch=Date.parse(date+'T00:00:00Z'),start=Date.UTC(data.year,0,1);
 if(!Number.isFinite(epoch)||new Date(epoch).toISOString().slice(0,10)!==date)return null;
 const idx=(epoch-start)/DAY,c=data.cities[city];
 if(idx<0||idx>=365||typeof c.rows!=='string'||c.rows.length!==365*24)return null;
 const raw=c.rows.slice(idx*24,(idx+1)*24), times=[];
 for(let i=0;i<24;i+=4){const t=raw.slice(i,i+2)+':'+raw.slice(i+2,i+4);if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)||(times.length&&t<=times[times.length-1]))return null;times.push(t);}
 return times;
}
// Convert published local clock times to instants using IANA zones, never device zone.
function atLocal(date,time,tz){
 const desired=Date.parse(date+'T'+time+':00Z');let guess=desired;
 if(!Number.isFinite(desired))return null;
 for(let i=0;i<4;i++){const p=parts(guess,tz),wall=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second), delta=desired-wall;if(!delta)break;guess+=delta;}
 const p=parts(guess,tz);return(p.year+'-'+p.month+'-'+p.day===date&&p.hour+':'+p.minute===time)?guess:null;
}
function state(city,epoch){
 const c=data&&data.cities&&Object.prototype.hasOwnProperty.call(data.cities,city)?data.cities[city]:null;
 if(!c||!Number.isFinite(epoch))return {unavailable:true};
 const date=dateKey(epoch,c.tz), times=timesFor(city,date);
 if(!times)return {date,unavailable:true};
 const instants=times.map(t=>atLocal(date,t,c.tz));
 if(instants.some(t=>t===null)||instants.some((t,i)=>i>0&&t<=instants[i-1]))return {date,unavailable:true};
 let current=null,currentUnknown=false;
 if(epoch<instants[0]){const prev=timesFor(city,addDate(date,-1));if(prev)current=5;else currentUnknown=true;}
 else if(epoch<instants[1])current=0;
 else if(epoch<instants[2])current=null;
 else if(epoch<instants[3])current=2;
 else if(epoch<instants[4])current=3;
 else if(epoch<instants[5])current=4;
 else current=5;
 let next=prayers.find(i=>instants[i]>epoch), nextAt, nextTime, nextDate=date;
 if(next!==undefined){nextAt=instants[next];nextTime=times[next];}
 else {nextDate=addDate(date,1);const tomorrow=timesFor(city,nextDate);if(tomorrow){next=0;nextTime=tomorrow[0];nextAt=atLocal(nextDate,nextTime,c.tz);if(nextAt===null)next=undefined;}}
 return {date,times,current,currentUnknown,next,nextAt,nextTime,nextDate,seconds:next===undefined?null:Math.max(0,Math.ceil((nextAt-epoch)/1000)),unavailable:false};
}
function timer(sec){if(sec===null||!Number.isFinite(sec))return '--:--:--';const pad=n=>String(n).padStart(2,'0');return pad(Math.floor(sec/3600))+':'+pad(Math.floor(sec%3600/60))+':'+pad(sec%60);}
window.ZikirPrayerClock=Object.freeze({timesFor,dateKey,atLocal,state,timer});
const select=document.getElementById('pcCity');if(!select)return;
const nextEl=document.getElementById('pcNext'), currentEl=document.getElementById('pcCurrent'), timerEl=document.getElementById('pcTimer'), dateEl=document.getElementById('pcDate'), status=document.getElementById('pcStatus'), source=document.getElementById('pcSource'), slots=Array.from(document.querySelectorAll('#pcTimes .pc-slot'));
let city='chemnitz';
try{const saved=localStorage.getItem(key);if(data&&Object.prototype.hasOwnProperty.call(data.cities,saved))city=saved;}catch(_){}
select.value=city;
function set(el,v){if(el.textContent!==v)el.textContent=v;}
function update(){
 try{
  const c=data&&data.cities&&data.cities[city], now=Date.now(), s=state(city,now);
  if(c)source.href=c.url;
  if(s.date)set(dateEl,s.date.split('-').reverse().join('.')+' · 2027 takvimi');
  if(s.unavailable){set(nextEl,'Vakit yok');set(currentEl,'Geçerli vakit: —');set(timerEl,'--:--:--');set(status,'Bu tarih için takvim bulunamadı. Diyanet kaynağını kontrol et.');slots.forEach(e=>{set(e.querySelector('strong'),'--:--');e.classList.remove('pc-active','pc-next')});return;}
  set(currentEl,'Geçerli vakit: '+(s.currentUnknown?'bilinmiyor':s.current===null?'farz namaz vakti değil':names[s.current]));
  set(nextEl,s.next===undefined?'Takvim sonu':names[s.next]+' · '+s.nextTime+(s.nextDate!==s.date?' (yarın)':''));
  set(timerEl,timer(s.seconds));
  set(status,s.next===undefined?'Bir sonraki günün takvimi henüz yok. Diyanet kaynağını kontrol et.':'');
  slots.forEach((e,i)=>{set(e.querySelector('strong'),s.times[i]);e.classList.toggle('pc-active',s.current===i);e.classList.toggle('pc-next',s.next===i&&s.nextDate===s.date)});
 }catch(_){set(nextEl,'Vakit yok');set(currentEl,'Geçerli vakit: —');set(timerEl,'--:--:--');set(status,'Saat verisi okunamadı. Diyanet kaynağını kontrol et.');}
}
select.addEventListener('change',()=>{if(data&&Object.prototype.hasOwnProperty.call(data.cities,select.value)){city=select.value;try{localStorage.setItem(key,city)}catch(_){}update();}});
update();setInterval(update,1000);window.addEventListener('pageshow',update);window.addEventListener('focus',update);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
})();

/* v26: local 2027 Ramazan calendar + optional approximate Qibla compass.
   GeoNames city centers, Kaaba coordinate; WMM2025 BGS 2027-07-01 public model.
   No geolocation, network calls, audio or persisted heading. */
(function(){
'use strict';
const clock=window.ZikirPrayerClock,data=window.ZIKIR_PRAYER_DATA;
const FIRST='2027-02-08',LAST='2027-03-08',DAY=86400000;
const ref=Object.freeze({
 chemnitz:{lat:50.83570,lon:12.92922,geo:'https://www.geonames.org/2940132/chemnitz.html',decl:4.986,drift:7.7},
 koln:{lat:50.93333,lon:6.95000,geo:'https://www.geonames.org/2886242/koeln.html',decl:3.451,drift:8.8},
 askabat:{lat:37.95000,lon:58.38333,geo:'https://www.geonames.org/162183',decl:5.316,drift:1.0},
 turkmenabat:{lat:39.07328,lon:63.57861,geo:'https://www.geonames.org/1219649/tuerkmenabat.html',decl:5.392,drift:1.2}
});
const get=id=>document.getElementById(id);
const hasCity=city=>Object.prototype.hasOwnProperty.call(ref,city)&&data&&data.cities&&Object.prototype.hasOwnProperty.call(data.cities,city);
const norm=n=>(n%360+360)%360, rad=n=>n*Math.PI/180;
function bearing(city){if(!Object.prototype.hasOwnProperty.call(ref,city))return null;const p=ref[city],a=rad(p.lat),b=rad(21.42251),dl=rad(39.82620-p.lon);return norm(Math.atan2(Math.sin(dl)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(dl))*180/Math.PI)}
function declination(city,epoch){if(!Object.prototype.hasOwnProperty.call(ref,city)||!Number.isFinite(epoch)||epoch<Date.UTC(2027,0,1)||epoch>=Date.UTC(2028,0,1)||!clock||!clock.dateKey(epoch,data.cities[city].tz).startsWith('2027-'))return null;const p=ref[city];return p.decl+p.drift/60*((epoch-Date.UTC(2027,6,1))/(365*DAY))}
function compassSample(city,event,epoch,portrait){
 if(!Object.prototype.hasOwnProperty.call(ref,city)||!portrait||!event)return null;
 const h=event.webkitCompassHeading,a=event.webkitCompassAccuracy,b=event.beta,g=event.gamma,d=declination(city,epoch);
 if(d===null||![h,a,b,g].every(Number.isFinite)||h<0||h>=360||a<0||a>15||Math.abs(b)>15||Math.abs(g)>15)return null;
 const trueHeading=norm(h+d);return {trueHeading,angle:norm(bearing(city)-trueHeading),accuracy:a,declination:d};
}
function freshSample(sampleAt,nowAt){return Number.isFinite(sampleAt)&&Number.isFinite(nowAt)&&nowAt>=sampleAt&&nowAt-sampleAt<=2500}
function dayAdd(day,n){return new Date(Date.parse(day+'T00:00:00Z')+n*DAY).toISOString().slice(0,10)}
function state(city,epoch){
 if(!clock||!hasCity(city)||!Number.isFinite(epoch))return {phase:'unavailable'};
 const tz=data.cities[city].tz,localDate=clock.dateKey(epoch,tz);
 if(!localDate.startsWith('2027-'))return {phase:'unavailable',localDate};
 if(localDate>LAST)return {phase:'after',localDate};
 let date=localDate<FIRST?FIRST:localDate;
 let times=clock.timesFor(city,date);
 if(!times)return {phase:'unavailable',localDate};
 let imsak=clock.atLocal(date,times[0],tz),iftar=clock.atLocal(date,times[4],tz);
 if(imsak===null||iftar===null||imsak>=iftar)return {phase:'unavailable',localDate};
 let event='imsak',at=imsak;
 let phase=localDate<FIRST?'before':'active';
 if(phase==='active'&&epoch>=imsak){
  if(epoch<iftar){event='iftar';at=iftar;}
  else if(localDate===LAST){return {phase:'lastEvening',localDate,date,times,day:29,seconds:null};}
  else {date=dayAdd(localDate,1);times=clock.timesFor(city,date);if(!times)return {phase:'unavailable',localDate};at=clock.atLocal(date,times[0],tz);if(at===null)return {phase:'unavailable',localDate};event='imsak';}
 }
 return {phase,localDate,date,times,day:Math.floor((Date.parse(date+'T00:00:00Z')-Date.parse(FIRST+'T00:00:00Z'))/DAY)+1,event,seconds:Math.max(0,Math.ceil((at-epoch)/1000)),at};
}
function timer(sec){if(!Number.isFinite(sec))return '--:--:--';if(sec>=86400){const days=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60);return days+'g '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}return clock.timer(sec)}
window.ZikirRamazanQibla=Object.freeze({state,bearing,declination,compassSample,freshSample,timer});
const select=get('pcCity'),sheet=get('qiblaSheet'),modalCity=get('rqCity');if(!select||!sheet||!modalCity)return;
function city(){return hasCity(select.value)?select.value:'chemnitz'}
function text(id,v){const el=get(id);if(el&&el.textContent!==v)el.textContent=v}
function rotate(id,x){const el=get(id);if(el)el.setAttribute('transform','rotate('+x.toFixed(2)+' 110 110)')}
function updateRamazan(){
 const id=city(),now=Date.now(),s=state(id,now),name=data.cities[id].name;
 const active=s.phase==='active',before=s.phase==='before',last=s.phase==='lastEvening';
 text('rqSummary',name+' · '+(before?'8 Şubat’ta başlıyor':active?(s.date!==s.localDate?'Yarın · ':'')+'Ramazan '+s.day+'. gün':last?'Son iftar tamamlandı':s.phase==='after'?'2027 Ramazanı sona erdi':'Takvim yok'));
 text('rqDay',before?'Ramazan’a hazırlık':active?(s.date!==s.localDate?'Yarın · ':'')+'Ramazan '+s.day+'. gün':last?'Ramazan 29. gün':s.phase==='after'?'Ramazan sona erdi':'Ramazan takvimi yok');
 text('rqDate',s.date?s.date.split('-').reverse().join('.')+' · '+name+(s.date!==s.localDate&&!before?' · yarın':''):'Diyanet · 2027 takvimi');
 text('rqImsak',s.times?s.times[0]:'--:--');text('rqIftar',s.times?s.times[4]:'--:--');
 text('rqEvent',before?'İlk imsak':s.event==='imsak'?'İmsaka kalan':s.event==='iftar'?'İftara kalan':last?'Tamamlandı':s.phase==='after'?'Bayram 9 Mart':'Vakit yok');
 text('rqTimer',timer(s.seconds));
 const a=get('rqImsakCard'),b=get('rqIftarCard');a.classList.toggle('rq-next',s.event==='imsak');b.classList.toggle('rq-next',s.event==='iftar');
 text('rqStatus',before?'İlk oruç için imsak ve iftar vakitleri gösteriliyor.':active&&s.date!==s.localDate?'Bugünkü iftar geçti; sonraki günün vakitleri gösteriliyor.':last?'Diyanet takvimine göre son iftar geçti.':s.phase==='unavailable'?'Bu yıl için doğrulanmış Ramazan takvimi bulunmuyor.':'');
}
let listening=false,requesting=false,lastSample=null,session=0,lastSensorAt=0,waitingSince=0;
function portrait(){const angle=window.screen&&window.screen.orientation&&window.screen.orientation.angle;if(Number.isFinite(angle))return angle===0;return Number.isFinite(window.orientation)&&window.orientation===0;}
function staticCompass(message){
 const id=city(),q=bearing(id);modalCity.value=id;
 text('rqBearing',Math.round(q)+'°');text('rqDirection',q>=180?'Güneybatı':'Güneydoğu');get('rqGeoSource').href=ref[id].geo;
 rotate('rqArrow',q);rotate('rqDial',0);
 text('rqBadge','Coğrafi kuzey · yaklaşık · sabit şema');
 if(message)text('rqLiveStatus',message);
}
function stop(message){
 session++;requesting=false;listening=false;lastSample=null;lastSensorAt=0;
 window.removeEventListener('deviceorientation',onOrientation);
 text('rqLive','Canlı pusula (isteğe bağlı)');get('rqLive').disabled=false;
 staticCompass(message||'Sensör kapalı · sabit kuzey referansı.');
}
function onOrientation(event){
 if(!listening||!sheet.open||document.hidden)return;
 if(event.isTrusted!==true){lastSample=null;staticCompass('Gerçek sensör ölçümü yok · sabit şema gösteriliyor.');return;}
 const s=compassSample(city(),event,Date.now(),portrait());
 if(!s){lastSample=null;lastSensorAt=0;staticCompass('Güvenilir yön ölçümü yok. Telefonu düz, dikey tut; sabit şema gösteriliyor.');return;}
 lastSample=s;lastSensorAt=performance.now();showLive();
}
function showLive(){
 if(!listening||!sheet.open||!lastSample||!freshSample(lastSensorAt,performance.now())||!portrait()||declination(city(),Date.now())===null){
  lastSample=null;staticCompass(listening?'Güncel ve güvenilir ölçüm bekleniyor · sabit şema.':'Sensör kapalı · sabit kuzey referansı.');return false;
 }
 const s=lastSample;rotate('rqArrow',s.angle);rotate('rqDial',-s.trueHeading);text('rqBadge','Canlı yaklaşık · WMM2025');
 text('rqLiveStatus','Gerçek kuzey yönü yaklaşık '+Math.round(s.trueHeading)+'° · sensör doğruluğu ±'+Math.round(s.accuracy)+'°');
 return true;
}
async function enable(){
 if(listening||requesting){stop('Canlı pusula durduruldu · sabit şema.');return;}
 if(!sheet.open||declination(city(),Date.now())===null){staticCompass('2027 manyetik düzeltmesi bu tarih için geçerli değil · sabit şema.');return;}
 const api=window.DeviceOrientationEvent;
 if(!api||typeof api.requestPermission!=='function'){staticCompass('Bu tarayıcı güvenilir iPhone pusula izni sağlamıyor · sabit şema.');return;}
 const token=++session;requesting=true;get('rqLive').disabled=true;
 text('rqLiveStatus','Yön sensörü izni bekleniyor. Konum istenmiyor.');
 try{
  const permission=await api.requestPermission();
  if(token!==session||!sheet.open||document.hidden)return;
  requesting=false;get('rqLive').disabled=false;
  if(permission!=='granted'){staticCompass('Yön sensörü izni verilmedi · sabit şema.');return;}
  listening=true;waitingSince=performance.now();window.addEventListener('deviceorientation',onOrientation,{passive:true});
  text('rqLive','Canlı pusulayı kapat');text('rqLiveStatus','Güvenilir ölçüm bekleniyor. Telefonu düz, dikey tut.');
 }catch(_){if(token===session)stop('Yön sensörü kullanılamıyor · sabit şema.');}
}
function switchCity(){
 stop('Şehir değişti · canlı pusulayı yalnız o şehirde yeniden aç.');updateRamazan();
}
select.addEventListener('change',switchCity);
modalCity.addEventListener('change',()=>{if(hasCity(modalCity.value)){select.value=modalCity.value;select.dispatchEvent(new Event('change'));}});
get('qiblaOpen').addEventListener('click',()=>{staticCompass('Sensör kapalı · sabit kuzey referansı.');if(typeof sheet.showModal==='function'){if(!sheet.open)sheet.showModal();}else sheet.setAttribute('open','');});
get('rqClose').addEventListener('click',()=>{stop();if(typeof sheet.close==='function')sheet.close();else sheet.removeAttribute('open');get('qiblaOpen').focus({preventScroll:true});});
sheet.addEventListener('close',()=>{if(!sheet.open)stop()});
sheet.addEventListener('cancel',()=>stop());
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)get('rqClose').click()}});
get('rqLive').addEventListener('click',enable);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop('Uygulama arka planda · sensör kapalı.');}else updateRamazan();});
window.addEventListener('pagehide',()=>stop());
window.addEventListener('pageshow',updateRamazan);
window.addEventListener('focus',updateRamazan);
window.addEventListener('orientationchange',()=>{if(listening){lastSample=null;staticCompass('Telefonu düz ve dikey tut · ölçüm bekleniyor.');}});
updateRamazan();staticCompass();setInterval(()=>{updateRamazan();if(listening&&sheet.open){if(!showLive()&&performance.now()-waitingSince>12000){stop('Güvenilir yön ölçümü alınamadı · sabit şema.')}}},1000);
})();

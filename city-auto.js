/* Device-local optional city selection, no location retained or transmitted. */
(function(){
'use strict';
const select=document.getElementById('pcCity'),button=document.getElementById('autoCity'),status=document.getElementById('autoCityStatus');
if(!select||!button||!status)return;
const key='zikir40-city-auto-v1';
const cities={chemnitz:[50.83570,12.92922],koln:[50.93333,6.95000],askabat:[37.95000,58.38333],turkmenabat:[39.07328,63.57861]};
const radians=x=>x*Math.PI/180;
function nearest(c){
 if(!c||![c.latitude,c.longitude,c.accuracy].every(Number.isFinite)||Math.abs(c.latitude)>90||Math.abs(c.longitude)>180||c.accuracy<0||c.accuracy>10000)return null;
 const distances=Object.entries(cities).map(([id,[lat,lon]])=>{
 const h=Math.sin(radians(lat-c.latitude)/2)**2+Math.cos(radians(c.latitude))*Math.cos(radians(lat))*Math.sin(radians(lon-c.longitude)/2)**2;
 return [id,6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))];
 }).sort((a,b)=>a[1]-b[1]);
 const [first,second]=distances;
 return first[1]+c.accuracy/1000<=50&&second[1]-first[1]>2*c.accuracy/1000?first[0]:null;
}
let enabled=false,pending=false,serial=0,applying=false,checked=false;
try{enabled=localStorage.getItem(key)==='1'}catch(_){}
function show(message){button.textContent=enabled||pending?'Otomatik seçimi kapat':'Konumuma göre seç';button.setAttribute('aria-pressed',String(enabled));status.textContent=message;status.hidden=!message;}
function stop(message){serial++;enabled=false;pending=false;try{localStorage.removeItem(key)}catch(_){}show(message);}
function choose(){
 if(!navigator.geolocation){stop('Konum kullanılamıyor. Şehri elle seç.');return;}
 const token=++serial;pending=true;show('Konum izni veya ölçüm bekleniyor…');
 try{navigator.geolocation.getCurrentPosition(position=>{
 if(token!==serial)return;
 const city=nearest(position.coords);if(!city){stop('Yakın ve güvenilir şehir bulunamadı. Mevcut seçim korundu.');return;}
 pending=false;enabled=true;try{localStorage.setItem(key,'1')}catch(_){}
 applying=true;try{select.value=city;select.dispatchEvent(new Event('change'));}finally{applying=false;}
 show('Otomatik şehir seçildi: '+(select.selectedOptions?.[0]?.textContent||city));
 },()=>{if(token===serial)stop('Konum alınamadı. Mevcut şehir korundu.');},{enableHighAccuracy:false,maximumAge:0,timeout:8000});}
 catch(_){if(token===serial)stop('Konum kullanılamıyor. Mevcut şehir korundu.');}
}
button.addEventListener('click',()=>{if(enabled||pending){stop('Elle şehir seçebilirsin.');return;}choose();});
select.addEventListener('change',()=>{if(!applying)stop('Elle şehir seçildi. Otomatik seçim kapalı.');});
async function checkOnce(){
 if(checked||document.hidden)return;checked=true;if(!enabled)return;
 const token=serial;
 try{
 if(!navigator.permissions?.query){stop('Otomatik konum doğrulanamadı. Mevcut şehir korundu.');return;}
 const permission=await navigator.permissions.query({name:'geolocation'});
 if(token!==serial||!enabled)return;
 if(document.hidden){stop('Konum kontrolü ertelendi. Mevcut şehir korundu.');return;}
 if(permission.state!=='granted'){stop('Konum izni yok. Mevcut şehir korundu.');return;}
 choose();
 }catch(_){if(token===serial)stop('Konum izni doğrulanamadı. Mevcut şehir korundu.');}
}
show(enabled?'Otomatik şehir açık.':'');
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)stop('Konum kontrolü durduruldu. Mevcut şehir korundu.');else if(!document.hidden)checkOnce()});
window.addEventListener('pagehide',()=>{if(pending)stop('Konum kontrolü durduruldu. Mevcut şehir korundu.')});
checkOnce();
})();

/* Device-local optional city selection, no location retained or transmitted. */
(function(){
'use strict';
const select=document.getElementById('pcCity'),button=document.getElementById('autoCity'),status=document.getElementById('autoCityStatus'),off=document.getElementById('autoCityOff');
if(!select||!button||!status||!off)return;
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
let enabled=false,pending=false,serial=0,applying=false,checked=false,saved=false,storageOK=true;
const cityKey='zikir40-prayer-city-v1';
try{enabled=localStorage.getItem(key)==='1';saved=Object.hasOwn(cities,localStorage.getItem(cityKey));}catch(_){storageOK=false;}
function show(message){button.setAttribute('aria-busy',String(pending));off.hidden=!enabled&&!pending;status.textContent=storageOK?message:'Bu tarayıcı ayarları saklamıyor';status.hidden=!status.textContent;}
function storedCity(){return saved?'Kayıtlı şehir':'Varsayılan';}
function persist(value){try{if(value){localStorage.setItem(key,'1');if(localStorage.getItem(key)!=='1')throw Error('storage');}else{localStorage.removeItem(key);if(localStorage.getItem(key)!==null)throw Error('storage');}}catch(_){storageOK=false;}}
function stop(remove,message){serial++;pending=false;if(remove){enabled=false;persist(false);}show(message||storedCity());}
function choose(){
 if(!navigator.geolocation){stop(false,storedCity());return;}
 const token=++serial;pending=true;show('Konum bekleniyor…');
 try{navigator.geolocation.getCurrentPosition(position=>{
 if(token!==serial)return;
 const city=nearest(position.coords);if(!city){stop(false,storedCity());return;}
 pending=false;enabled=true;persist(true);
 applying=true;try{select.value=city;select.dispatchEvent(new Event('change'));}finally{applying=false;}
 try{saved=localStorage.getItem(cityKey)===city;if(!saved)storageOK=false;}catch(_){storageOK=false;}
 show('Otomatik');
 },error=>{if(token===serial)stop(error?.code===1,storedCity());},{enableHighAccuracy:false,maximumAge:0,timeout:8000});}
 catch(_){if(token===serial)stop(false,storedCity());}
}
button.addEventListener('click',()=>{if(!pending)choose();});
off.addEventListener('click',()=>stop(true,storedCity()));
select.addEventListener('change',()=>{if(!applying){try{saved=localStorage.getItem(cityKey)===select.value;if(!saved)storageOK=false;}catch(_){storageOK=false;}stop(true,storedCity());}});
async function checkOnce(){
 if(checked||document.hidden)return;checked=true;if(!enabled)return;
 const token=serial;
 try{
 if(!navigator.permissions?.query){show(storedCity());return;}
 const permission=await navigator.permissions.query({name:'geolocation'});
 if(token!==serial||!enabled)return;
 if(document.hidden){show(storedCity());return;}
 if(permission.state!=='granted'){if(permission.state==='denied')stop(true,storedCity());else show(storedCity());return;}
 choose();
 }catch(_){if(token===serial)show(storedCity());}
}
show(storedCity());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)stop(false,storedCity());else if(!document.hidden)checkOnce()});
window.addEventListener('pagehide',()=>{if(pending)stop(false,storedCity())});
checkOnce();
})();
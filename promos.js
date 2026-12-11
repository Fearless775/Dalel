/* دليلي: الشريط الإخباري + الحملات والعروض + الإعلانات */
(function(){
var admin=/[?&]admin/.test(location.search),S=window.localStorage;
function ls(k,d){try{var v=JSON.parse(S.getItem(k));return v==null?d:v}catch(e){return d}}
function sv(k,v){try{S.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function live(p){var t=today();return(!p.from||p.from<=t)&&(!p.to||p.to>=t)}
function get(u){return fetch(u+'?v='+Date.now()).then(function(r){return r.json()}).catch(function(){return{}})}

var promos=[],ads=[],seenP=ls('dl_seenP',[]),seenA=ls('dl_seenA',[]),$=function(i){return document.getElementById(i)};

/* ---------- واجهة ---------- */
var tk=document.createElement('div');tk.id='tk';tk.hidden=true;
tk.innerHTML='<div class="tk-logo">دليلي</div><div class="tk-body"><div class="tk-h"><b class="tk-chip" id="tkChip"></b><span class="tk-txt" id="tkTxt"></span></div><div class="tk-mq" id="tkMq" hidden><span id="tkMs"></span></div></div>';
var hd=document.querySelector('header');hd.parentNode.insertBefore(tk,hd.nextSibling);
var pn=document.createElement('dialog');pn.id='panel';document.body.appendChild(pn);

var top=document.querySelector('.top'),th=$('theme');
function btn(id,ico,label){var b=document.createElement('button');b.id=id;b.className='navb';b.setAttribute('aria-label',label);b.innerHTML=ico+'<i class="bdg" hidden></i>';top.insertBefore(b,th);return b}
var bP=btn('bPromos','🎁','الحملات والعروض'),bA=btn('bAds','📢','الإعلانات');

/* ---------- الشارات ---------- */
function unseenP(){return promos.filter(function(p){return live(p)&&seenP.indexOf(p.id)<0})}
function unseenA(){return ads.filter(function(a){return seenA.indexOf(a.id)<0})}
function badges(){
  [[bP,unseenP().length],[bA,unseenA().length]].forEach(function(x){
    var i=x[0].querySelector('.bdg');i.hidden=!x[1];i.textContent=x[1]>9?'9+':x[1];
  });
}

/* ---------- الشريط ---------- */
var idx=0,tm,still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function show(){
  clearTimeout(tm);
  var L=promos.filter(live);if(!L.length){tk.hidden=true;return}
  tk.hidden=false;if(idx>=L.length)idx=0;
  var p=L[idx++],b=tk.querySelector('.tk-body'),mq=$('tkMq'),ms=$('tkMs'),dur=4.5;
  b.classList.remove('in');void b.offsetWidth;
  $('tkChip').textContent=p.place;$('tkTxt').textContent=p.title;tk.dataset.id=p.id;
  var txt=(p.body||'').replace(/\s+/g,' ').trim();
  tk.classList.toggle('has-mq',!!txt);mq.hidden=!txt;
  if(txt){
    ms.textContent=txt;ms.style.animation='none';void ms.offsetWidth;
    if(still)dur=9;else{dur=Math.max(8,txt.length*.12+5);ms.style.animation='tkmq '+dur+'s linear forwards'}
  }
  b.classList.add('in');
  tm=setTimeout(show,dur*1000+600);
}
function startTicker(){idx=0;show()}
tk.addEventListener('click',function(){openPromos(tk.dataset.id)});

/* ---------- نافذة القسم ---------- */
function frame(title,body){
  pn.innerHTML='<div class="pn-h"><b>'+title+'</b><button class="pn-x" aria-label="إغلاق">✕</button></div><div class="pn-b">'+body+'</div>';
  pn.querySelector('.pn-x').onclick=function(){pn.close()};
  if(!pn.open)pn.showModal();
}
function card(o,isNew,extra){
  return '<article class="pc" id="c-'+esc(o.id)+'">'+(o.media?'<div class="pc-m">'+o.media+'</div>':o.image?'<img loading="lazy" src="'+esc(o.image)+'" alt="">':'')+
   '<div class="pc-t">'+(o.place?'<b class="tk-chip">'+esc(o.place)+'</b>':'')+(isNew?'<em class="new">جديد</em>':'')+'</div>'+
   '<h3>'+esc(o.title)+'</h3>'+(o.body?'<p>'+esc(o.body)+'</p>':'')+
   (o.to?'<small>ينتهي: '+esc(o.to)+'</small>':'')+(extra||'')+'</article>';
}
function openPromos(focus,editId){
  var L=admin?promos:promos.filter(live),fresh=seenP.slice();
  var ed=editId&&promos.filter(function(p){return p.id===editId})[0];
  var h=L.length?L.map(function(p){
    var x=admin?'<button class="ed" data-id="'+esc(p.id)+'">✏ تعديل</button> <button class="del" data-id="'+esc(p.id)+'">🗑 حذف</button>'+(live(p)?'':' <small>⛔ منتهٍ أو لم يبدأ (مخفي عن الزوار)</small>'):'';
    return card(p,live(p)&&fresh.indexOf(p.id)<0,x);
  }).join(''):'<p class="empty">لا توجد حملات أو عروض حالياً. تابعنا قريباً.</p>';
  if(admin)h=adminForm(ed)+h;
  frame('🎁 الحملات والعروض',h);
  promos.filter(live).forEach(function(p){if(seenP.indexOf(p.id)<0)seenP.push(p.id)});sv('dl_seenP',seenP);badges();
  if(admin){bindAdmin();if(ed)pn.scrollTop=0}
  else if(focus){var e=$('c-'+focus);if(e)e.scrollIntoView()}
}
function openAds(){
  var fresh=seenA.slice();
  var h=ads.length?ads.slice().reverse().map(function(a){
    return card(a,fresh.indexOf(a.id)<0,a.link?'<a class="go" href="'+esc(a.link)+'" target="_blank" rel="noopener">فتح الإعلان</a>':'');
  }).join(''):'<p class="empty">لا توجد إعلانات بعد. أي إعلان يظهر لك سيُحفظ هنا لتشاهده مرة أخرى.</p>';
  frame('📢 الإعلانات',h);
  ads.forEach(function(a){if(seenA.indexOf(a.id)<0)seenA.push(a.id)});sv('dl_seenA',seenA);badges();
}
bP.onclick=function(){openPromos()};bA.onclick=openAds;

/* ---------- الإدارة (?admin) ---------- */
function adminForm(p){
  p=p||{};var v=function(k){return esc(p[k]||'')};
  return '<form id="pf" class="pf"><b>'+(p.id?'✏ تعديل الحملة':'إضافة حملة أو عرض')+'</b><input type="hidden" name="id" value="'+v('id')+'">'+
  '<input name="place" placeholder="اسم الفندق أو المطعم" value="'+v('place')+'" required>'+
  '<input name="title" placeholder="عنوان مختصر يظهر في الشريط" value="'+v('title')+'" required>'+
  '<textarea name="body" rows="3" placeholder="تفاصيل العرض (اختياري)">'+v('body')+'</textarea>'+
  '<label>صورة'+(p.image?' (الصورة الحالية محفوظة، اختر صورة جديدة لتغييرها)':'')+'<input name="img" type="file" accept="image/*"></label>'+
  (p.image?'<label><input type="checkbox" name="rmimg"> حذف الصورة الحالية</label>':'')+
  '<label>من<input name="from" type="date" value="'+v('from')+'"></label><label>إلى<input name="to" type="date" value="'+v('to')+'"></label>'+
  '<div><button type="submit">'+(p.id?'حفظ التعديل':'نشر')+'</button> '+(p.id?'<button type="button" id="pcx">إلغاء</button> ':'')+'<button type="button" id="pex">⬇ تنزيل promos.json</button></div></form>';
}
function resize(f,cb){var r=new FileReader();r.onload=function(e){var i=new Image();i.onload=function(){
  var k=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;
  c.getContext('2d').drawImage(i,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.75))};i.src=e.target.result};r.readAsDataURL(f)}
function saveAdmin(){sv('dl_adminP',promos)}
function bindAdmin(){
  var f=$('pf');if(!f)return;
  f.onsubmit=function(e){
    e.preventDefault();
    var d=new FormData(f),file=f.img.files[0],id=d.get('id'),old=id?promos.filter(function(p){return p.id===id})[0]:null;
    function done(img){
      var o={id:id||'p'+Date.now(),place:d.get('place'),title:d.get('title'),body:d.get('body'),image:img,from:d.get('from')||'',to:d.get('to')||''};
      if(old)promos[promos.indexOf(old)]=o;else promos.push(o);
      saveAdmin();startTicker();openPromos();
    }
    if(file)resize(file,done);else done(old&&!d.get('rmimg')?old.image:'');
  };
  var cx=$('pcx');if(cx)cx.onclick=function(){openPromos()};
  $('pex').onclick=function(){
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({promos:promos},null,1)],{type:'application/json'}));
    a.download='promos.json';a.click();
  };
  pn.querySelectorAll('.ed').forEach(function(b){b.onclick=function(){openPromos(null,b.dataset.id)}});
  pn.querySelectorAll('.del').forEach(function(b){b.onclick=function(){
    if(!confirm('حذف هذه الحملة؟'))return;
    promos=promos.filter(function(p){return p.id!==b.dataset.id});saveAdmin();startTicker();openPromos();
  }});
}

/* ---------- ربط الإعلانات: ads.js يستدعي DalelAds.reg عند التحميل وDalelAds.shown عند مشاهدة الإعلان ---------- */
var logged=ls('dl_adsLog',[]);ads=logged.slice();
window.DalelAds={
  reg:function(a){var k=-1;ads.forEach(function(x,n){if(x.id===a.id)k=n});if(k<0)ads.push(a);else ads[k]=Object.assign({},ads[k],a);badges()},
  shown:function(id){
    var a=ads.filter(function(x){return x.id===id})[0];if(!a)return;
    logged=logged.filter(function(x){return x.id!==id});logged.push(a);sv('dl_adsLog',logged.slice(-50));
    if(seenA.indexOf(id)<0){seenA.push(id);sv('dl_seenA',seenA)}badges();
  }};

/* ---------- تحميل ---------- */
get('promos.json').then(function(r){
  var local=admin?ls('dl_adminP',null):null;
  promos=local||r.promos||[];
  startTicker();badges();
});
})();

/* دليلي - إشعارات الإضافات الجديدة (داخل التطبيق)
   يقارن data.json بآخر ما شاهده المستخدم، ويعرض إشعاراً + جرس بشارة حمراء. */
(function(){
  if(/[?&]admin/.test(location.search))return;          // لا إشعارات في وضع الإدارة

  var KEY='dl_seen_ids_v1', POLL=120000;
  var TYPES={hotel:'🏨 فندق',restaurant:'🍽 مطعم',sweets:'🍰 حلويات'};
  var unseen=[], shownSig='', toastTimer=0;

  function idOf(p){return p.id||(p.name+'|'+p.city)}
  function load(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}
  function save(a){try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}

  /* ---------- التنسيق ---------- */
  var st=document.createElement('style');
  st.textContent=
  '#nf-bell{position:fixed;left:14px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:9000;width:52px;height:52px;border-radius:50%;border:0;background:#0f3d4c;color:#fff;font-size:24px;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer}'+
  '#nf-bell[hidden]{display:none}'+
  '#nf-bell.ring{animation:nfring 1.6s ease-in-out infinite}'+
  '@keyframes nfring{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(14deg)}20%{transform:rotate(-12deg)}30%{transform:rotate(10deg)}40%{transform:rotate(-8deg)}50%{transform:rotate(4deg)}}'+
  '#nf-bell i{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#e11d48;color:#fff;font:700 12px/20px sans-serif;text-align:center;font-style:normal;box-shadow:0 0 0 2px #fff}'+
  '#nf-toast{position:fixed;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:9001;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:#0f3d4c;color:#fff;border:1px solid rgba(255,213,79,.6);box-shadow:0 6px 22px rgba(0,0,0,.4);cursor:pointer;animation:nfin .4s ease-out;max-width:520px;margin:0 auto}'+
  '#nf-toast[hidden]{display:none}'+
  '@keyframes nfin{from{opacity:0;transform:translateY(-16px)}to{opacity:1;transform:none}}'+
  '#nf-toast .t{flex:1;font-size:14px;line-height:1.5}#nf-toast .t b{color:#ffd54f}'+
  '#nf-toast .x{flex:none;background:none;border:0;color:#fff;font-size:20px;padding:0 4px}'+
  '#nf-dlg{width:min(94vw,460px);max-height:80vh;padding:0;border:0;border-radius:16px;background:var(--card,#fff);color:var(--text,#222)}'+
  '#nf-dlg::backdrop{background:rgba(0,0,0,.55)}'+
  '#nf-dlg .h{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:#0f3d4c;color:#fff;font-size:17px;position:sticky;top:0}'+
  '#nf-dlg .h button{background:none;border:0;color:#fff;font-size:20px}'+
  '#nf-dlg .b{padding:10px 12px 14px;display:grid;gap:8px}'+
  '#nf-dlg .it{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:1px solid rgba(128,128,128,.3);border-radius:12px;background:transparent;color:inherit;text-align:right;font:inherit;cursor:pointer}'+
  '#nf-dlg .it b{display:block;font-size:15px}#nf-dlg .it small{opacity:.7}'+
  '#nf-dlg .nw{flex:none;background:#e11d48;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px}';
  document.head.appendChild(st);

  /* ---------- العناصر ---------- */
  var bell=el('button','',''); bell.id='nf-bell'; bell.hidden=true; bell.setAttribute('aria-label','إضافات جديدة');
  bell.appendChild(document.createTextNode('🔔')); var badge=el('i','','0'); bell.appendChild(badge);

  var toast=el('div'); toast.id='nf-toast'; toast.hidden=true;
  var tTxt=el('div','t'), tX=el('button','x','✕'); tX.setAttribute('aria-label','إغلاق');
  toast.appendChild(el('span','','🔔')); toast.appendChild(tTxt); toast.appendChild(tX);

  var dlg=document.createElement('dialog'); dlg.id='nf-dlg';
  var dh=el('div','h'); dh.appendChild(el('span','','🔔 أُضيف حديثاً'));
  var dx=el('button','','✕'); dh.appendChild(dx);
  var db=el('div','b'); dlg.appendChild(dh); dlg.appendChild(db);

  function mount(){document.body.appendChild(bell);document.body.appendChild(toast);document.body.appendChild(dlg)}
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);

  /* ---------- المنطق ---------- */
  function markSeen(){
    var seen=load()||[], set={}; seen.forEach(function(k){set[k]=1});
    unseen.forEach(function(p){var k=idOf(p); if(!set[k]){seen.push(k);set[k]=1}});
    save(seen); unseen=[]; shownSig=''; render();
  }

  function goTo(p){
    var q=document.getElementById('q'), t=document.getElementById('type'), c=document.getElementById('city');
    function fire(e,n){try{e.dispatchEvent(new Event(n,{bubbles:true}))}catch(x){}}
    if(t){t.value='';fire(t,'change')}
    if(c&&c.querySelector('option[value=""]')){c.value='';fire(c,'change')}
    if(q){q.value=p.name;fire(q,'input')}
    var l=document.getElementById('list'); if(l&&l.scrollIntoView)l.scrollIntoView({behavior:'smooth',block:'start'});
  }

  function openList(){
    db.textContent='';
    unseen.forEach(function(p){
      var b=el('button','it'); var w=el('div'); w.style.flex='1';
      w.appendChild(el('b','',p.name||''));
      w.appendChild(el('small','',(TYPES[p.type]||'')+(p.city?' · '+p.city:'')));
      b.appendChild(w); b.appendChild(el('span','nw','جديد'));
      b.onclick=function(){closeDlg();goTo(p)};
      db.appendChild(b);
    });
    try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
  }
  function closeDlg(){try{dlg.close()}catch(e){dlg.removeAttribute('open')} markSeen()}

  function render(){
    clearTimeout(toastTimer);
    if(!unseen.length){bell.hidden=true;toast.hidden=true;return}
    badge.textContent=unseen.length>99?'99+':unseen.length;
    bell.hidden=false; bell.classList.add('ring');
    var sig=unseen.map(idOf).join(',');
    if(sig!==shownSig){
      shownSig=sig; tTxt.textContent='';
      if(unseen.length===1){
        var p=unseen[0];
        tTxt.appendChild(document.createTextNode('تمت إضافة جديد: '));
        tTxt.appendChild(el('b','',p.name||''));
        var meta=(TYPES[p.type]||'')+(p.city?' · '+p.city:'');
        if(meta)tTxt.appendChild(document.createTextNode('  ('+meta+')'));
      }else{
        tTxt.appendChild(document.createTextNode('تمت إضافة '));
        tTxt.appendChild(el('b','',unseen.length+' أماكن جديدة'));
        tTxt.appendChild(document.createTextNode(' — اضغط للعرض'));
      }
      toast.hidden=false;
      toastTimer=setTimeout(function(){toast.hidden=true},9000);
    }
  }

  bell.onclick=openList;
  toast.onclick=function(e){if(e.target===tX)return;toast.hidden=true;openList()};
  tX.onclick=function(e){e.stopPropagation();toast.hidden=true;markSeen()};
  dx.onclick=closeDlg;
  dlg.addEventListener('cancel',function(){markSeen()});

  function check(){
    fetch('data.json?t='+Date.now(),{cache:'no-store'})
      .then(function(r){return r.ok?r.json():Promise.reject()})
      .then(function(d){
        if(!Array.isArray(d))return;
        var seen=load();
        if(!seen){save(d.map(idOf));return}          // أول زيارة: نسجّل الموجود دون إشعار
        var set={}; seen.forEach(function(k){set[k]=1});
        unseen=d.filter(function(p){return !set[idOf(p)]}).reverse();
        render();
      }).catch(function(){});
  }

  check();
  setInterval(check,POLL);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
})();

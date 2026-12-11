// خانتا الإعلانات (تستخدم أدوات app.js) — صورة أو فيديو + مدة ظهور + عدّ مشاهدات ونقرات
(async () => {
  let ads = admin ? read('adsDraft', null) : null;
  if (!ads) try { ads = await (await fetch('ads.json', { cache: 'no-cache' })).json(); } catch {}
  const blank = { name: '', image: '', video: '', text: '', link: '', whatsapp: '', start: '', end: '' };
  ads = [0, 1].map(i => ({ ...blank, ...(Array.isArray(ads) ? ads[i] : null) }));

  document.head.insertAdjacentHTML('beforeend',
    '<style>.ad video,.ad iframe{width:100%;aspect-ratio:16/9;max-height:260px;border:0;border-radius:10px;display:block;background:#000}' +
    '.ad .ad-st{display:block;font-size:12px;margin-top:4px}</style>');

  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const state = a => { const t = today(); return a.start && t < a.start ? 'soon' : a.end && t > a.end ? 'ended' : 'live'; };
  const track = (kind, a, i) => {
    if (admin) return; // لا نحسب زيارات الأدمن
    const id = (a.name || 'ad' + (i + 1)).trim();
    try { window.goatcounter && goatcounter.count && goatcounter.count({ path: `ad-${kind}-${id}`, title: `${kind === 'view' ? 'مشاهدة' : 'نقرة'} إعلان: ${id}`, event: true }); } catch {}
  };
  const mediaOf = a => {
    const v = (a.video || '').trim();
    const yt = v.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&playsinline=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    if (safeUrl(v) || /^videos\/[\w\-. ]+\.(mp4|webm)$/i.test(v)) return `<video src="${esc(v)}" autoplay muted loop playsinline controls></video>`;
    const img = safeUrl(a.image) || (/^[\w\- .]+\.(png|jpe?g|webp|gif)$/i.test(a.image) ? a.image : '');
    return img ? `<img src="${esc(img)}" alt="">` : '';
  };

  const adId = (a, i) => 'ad' + i + '-' + [...(a.name + a.text + a.image + a.video + a.start)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7).toString(36);
  const seen = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = +e.target.dataset.i;
    if (!seen.has(i)) { seen.add(i); track('view', ads[i], i); window.DalelAds && DalelAds.shown(e.target.dataset.aid); }
  }), { threshold: 0.5 }) : null;

  function show() {
    ads.forEach((a, i) => {
      const box = $('#ad' + i), st = state(a);
      const wa = a.whatsapp.replace(/\D/g, '');
      const href = safeUrl(a.link) || (wa ? 'https://wa.me/' + wa : '');
      const media = mediaOf(a);
      const empty = !(media || a.text);
      const hide = empty || (!admin && st !== 'live');
      box.hidden = hide;
      if (hide) { box.innerHTML = ''; return; }
      const aid = adId(a, i);
      if (!admin && window.DalelAds) { box.dataset.aid = aid; DalelAds.reg({ id: aid, place: a.name, title: a.text || a.name || 'إعلان', media, link: href }); if (!io) DalelAds.shown(aid); }
      const label = admin ? `<small class="ad-st">${{ live: '✅ فعّال', soon: '⏳ لم يبدأ بعد', ended: '⛔ منتهي (مخفي عن الزوار)' }[st]}</small>` : '';
      const hasVideo = /<(video|iframe)/.test(media);
      const inner = `<small>إعلان</small>${media}<b>${esc(a.text)}</b>${label}`;
      box.innerHTML = href && !hasVideo
        ? `<a href="${esc(href)}" target="_blank" rel="noopener sponsored" class="card ad">${inner}</a>`
        : `<div class="card ad">${inner}${href ? `<a class="btn" href="${esc(href)}" target="_blank" rel="noopener sponsored">اعرف أكثر</a>` : ''}</div>`;
      box.dataset.i = i;
      box.querySelectorAll('a[href]').forEach(l => l.addEventListener('click', () => track('click', a, i)));
      if (io && !admin) io.observe(box);
    });
  }
  show();
  if (!admin) return;

  const fields = {
    name: ['اسم المعلن (للإحصائيات)', 'text'],
    text: ['نص الإعلان', 'text'],
    image: ['الصورة (رابط https أو اسم ملف مثل ad1.jpg)', 'text'],
    video: ['فيديو (رابط يوتيوب أو MP4) — اختياري، يحل محل الصورة', 'text'],
    link: ['رابط عند الضغط', 'text'],
    whatsapp: ['أو رقم واتساب مع رمز الدولة', 'text'],
    start: ['يبدأ بتاريخ', 'date'],
    end: ['ينتهي بتاريخ (آخر يوم يظهر فيه)', 'date']
  };
  $('#adminbar').insertAdjacentHTML('beforeend',
    '<div><button id="ad-edit0">📢 الإعلان 1</button><button id="ad-edit1">📢 الإعلان 2</button><button id="ad-export">⬇ تنزيل ads.json</button><button id="ad-reset">↺ تجاهل تعديلات الإعلانات</button></div>');
  document.body.insertAdjacentHTML('beforeend', '<dialog id="adbox"><form id="adform" method="dialog">' +
    Object.entries(fields).map(([k, [v, t]]) => `<label>${v}<input name="${k}" type="${t}"></label>`).join('') +
    '<p class="muted">لإخفاء الإعلان اترك النص والصورة والفيديو فارغين. الإحصائيات (مشاهدات/نقرات) تظهر في لوحة GoatCounter تحت Events.</p><button>حفظ</button></form></dialog>');
  let cur = 0;
  for (const i of [0, 1]) $('#ad-edit' + i).onclick = () => {
    cur = i;
    for (const k in fields) $('#adform').elements[k].value = ads[i][k] || '';
    $('#adbox').showModal();
  };
  $('#adform').onsubmit = e => {
    ads[cur] = { ...blank, ...Object.fromEntries(new FormData(e.target)) };
    write('adsDraft', ads); show();
  };
  $('#ad-export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(ads, null, 2)], { type: 'application/json' }));
    a.download = 'ads.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  $('#ad-reset').onclick = () => { localStorage.removeItem('adsDraft'); location.reload(); };
})();

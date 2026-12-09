const $ = s => document.querySelector(s);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { alert('تعذر الحفظ على هذا الجهاز'); } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
const admin = new URLSearchParams(location.search).has('admin');
let places = [], favs = read('favs', []), ratings = read('ratings', {}), me = null, editing = null;
const on = { fav: false, open: false };
let seen = read('seen', null); // آخر فيديو شاهده المستخدم لكل مكان
const badge = p => admin || !seen ? '' : !(p.id in seen) ? '🆕 جديد' : p.video && seen[p.id] !== p.video ? '🆕 فيديو جديد' : '';

async function load() {
  const draft = admin ? read('draft', null) : null;
  try { places = draft || await (await fetch('data.json', { cache: 'no-cache' })).json(); }
  catch { places = draft || []; }
  if (!seen && !admin && places.length) { // أول زيارة: لا شيء يُعد جديداً
    seen = Object.fromEntries(places.map(p => [p.id, p.video || '']));
    write('seen', seen);
  }
  cities(); render();
}
function cities() {
  const cur = $('#city').value;
  $('#city').innerHTML = '<option value="">كل المدن</option>' +
    [...new Set(places.map(p => p.city))].map(c => `<option>${esc(c)}</option>`).join('');
  $('#city').value = cur;
}
function isOpen(p) {
  if (!p.from || !p.to) return null;
  const n = new Date().toTimeString().slice(0, 5);
  if (p.from === p.to) return true;
  return p.from < p.to ? n >= p.from && n < p.to : n >= p.from || n < p.to;
}
function dist(p) {
  if (!me || p.lat === '' || p.lng === '' || p.lat == null || p.lng == null) return Infinity;
  const r = Math.PI / 180;
  const a = Math.sin((p.lat - me.lat) * r / 2) ** 2 +
    Math.cos(me.lat * r) * Math.cos(p.lat * r) * Math.sin((p.lng - me.lng) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
const mapUrl = p => safeUrl(p.map) || 'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent(`${p.name} ${p.address} ${p.city}`);

function actions(p) {
  const phones = (p.phones || '').split(/[,،]/).map(x => x.trim()).filter(Boolean);
  const wa = (p.whatsapp || '').replace(/\D/g, '');
  return phones.map(n => `<a class="btn" href="tel:${esc(n.replace(/[^\d+]/g, ''))}">📞 <bdi dir="ltr">${esc(n)}</bdi></a>`).join('') +
    (wa ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${wa}">💬 واتساب</a>` : '') +
    `<a class="btn" target="_blank" rel="noopener" href="${esc(mapUrl(p))}">🗺 الموقع على خرائط جوجل</a>` +
    (safeUrl(p.website) ? `<a class="btn" target="_blank" rel="noopener" href="${esc(p.website)}">🌐 الموقع الإلكتروني</a>` : '');
}
function render() {
  const q = $('#q').value.trim().toLowerCase(), t = $('#type').value, c = $('#city').value;
  let rows = places.filter(p => (!t || p.type === t) && (!c || p.city === c) &&
    (!on.fav || favs.includes(p.id)) && (!on.open || isOpen(p)) &&
    [p.name, p.city, p.address, p.services].join(' ').toLowerCase().includes(q));
  if (me) rows.sort((a, b) => dist(a) - dist(b));
  $('#list').innerHTML = rows.map(p => {
    const o = isOpen(p), d = dist(p);
    return `<article class="card" data-id="${esc(p.id)}">
      <h3>${p.type === 'hotel' ? '🏨' : p.type === 'sweets' ? '🍰' : '🍽'} ${esc(p.name)} <small class="offer">${badge(p)}</small></h3>
      <div class="muted">${esc(p.city)} — ${esc(p.address)}</div>
      <div class="muted">${esc(p.price)} ${o === null ? '' : o ? '🟢 مفتوح' : '🔴 مغلق'} ${d < Infinity ? `• ${d.toFixed(1)} كم` : ''} ${ratings[p.id] ? '• تقييمك ' + '★'.repeat(ratings[p.id]) : ''}</div>
      ${p.offer ? `<div class="offer">🎁 ${esc(p.offer)}</div>` : ''}
      <div class="actions"><button data-a="view">▶ التفاصيل والفيديو</button>
      <button data-a="fav">${favs.includes(p.id) ? '❤' : '🤍'}</button><button data-a="share">📤</button>
      ${admin ? '<button data-a="edit">✏ تعديل</button><button data-a="del">🗑 حذف</button>' : ''}</div></article>`;
  }).join('') || '<p>لا توجد نتائج.</p>';
}
function videoHtml(v) {
  if (!v) return '';
  const yt = v.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  if (/^https:\/\/([\w-]+\.)?tiktok\.com\//i.test(v)) {
    const id = v.match(/\/video\/(\d+)/)?.[1];
    const link = `<a class="btn" target="_blank" rel="noopener" href="${esc(v)}">🎵 مشاهدة على تيك توك</a>`;
    return (id ? `<iframe class="tiktok" src="https://www.tiktok.com/player/v1/${id}" allow="fullscreen" allowfullscreen></iframe>` : '') + link;
  }
  return safeUrl(v) || v.startsWith('videos/') ? `<video controls playsinline src="${esc(v)}"></video>` : '';
}
function view(p) {
  $('#view').innerHTML = `<button data-close>✖ إغلاق</button><h2>${esc(p.name)}</h2>
    <p>${esc(p.city)} — ${esc(p.address)}</p>
    ${p.from && p.to ? `<p>🕒 <bdi dir="ltr">${esc(p.from)} - ${esc(p.to)}</bdi></p>` : ''}
    ${p.services ? `<p>✨ ${esc(p.services)}</p>` : ''}
    <div class="actions">${actions(p)}</div>
    <p>تقييمك الخاص: ${[1,2,3,4,5].map(i => `<button data-star="${i}">${i <= (ratings[p.id] || 0) ? '★' : '☆'}</button>`).join('')}</p>
    ${videoHtml(p.video)}`;
  $('#view').dataset.id = p.id;
  if (!$('#view').open) { $('#view').showModal(); $('#view').scrollTop = 0; }
}
$('#view').onclick = e => {
  const id = $('#view').dataset.id;
  if (e.target.dataset.star) { ratings[id] = +e.target.dataset.star; write('ratings', ratings); view(places.find(p => p.id === id)); render(); }
  if (e.target.hasAttribute('data-close')) $('#view').close();
};
$('#view').onclose = () => $('#view').innerHTML = ''; // stops the video
function openForm(p) {
  editing = p?.id || null; $('#form').reset();
  if (p) for (const el of $('#form').elements) if (el.name) el.value = p[el.name] ?? '';
  $('#edit').showModal();
}
const saveDraft = () => { write('draft', places); cities(); render(); };
$('#list').onclick = async e => {
  const a = e.target.dataset.a; if (!a) return;
  const p = places.find(x => x.id === e.target.closest('.card').dataset.id);
  if (a === 'view') {
    view(p);
    if (seen && !admin) { seen[p.id] = p.video || ''; write('seen', seen); render(); }
  }
  if (a === 'fav') { favs = favs.includes(p.id) ? favs.filter(x => x !== p.id) : [...favs, p.id]; write('favs', favs); render(); }
  if (a === 'share') {
    const text = `${p.name}\n${p.address}، ${p.city}\n${p.phones || ''}\n${mapUrl(p)}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); alert('تم النسخ'); } } catch {}
  }
  if (a === 'edit') openForm(p);
  if (a === 'del' && confirm('حذف ' + p.name + '؟')) { places = places.filter(x => x !== p); saveDraft(); }
};
$('#form').onsubmit = e => {
  e.preventDefault();
  const p = Object.fromEntries(new FormData(e.target));
  p.id = editing || 'p' + Date.now();
  places = editing ? places.map(x => x.id === editing ? p : x) : [p, ...places];
  saveDraft(); $('#edit').close();
};
$('#cancel').onclick = () => $('#edit').close();
$('#add').onclick = () => openForm();
$('#export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(places, null, 2)], { type: 'application/json' }));
  a.download = 'data.json'; a.click(); URL.revokeObjectURL(a.href);
};
$('#import').onchange = async e => {
  try {
    const d = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(d)) throw 0;
    places = d.map((p, i) => ({ ...p, id: String(p.id || 'i' + i) })); saveDraft();
  } catch { alert('ملف غير صالح'); }
  e.target.value = '';
};
$('#reset').onclick = () => { if (confirm('حذف التعديلات غير المنشورة؟')) { localStorage.removeItem('draft'); load(); } };
$('#q').oninput = $('#type').onchange = $('#city').onchange = render;
for (const k of ['fav', 'open']) $('#' + k).onclick = e => { on[k] = !on[k]; e.target.classList.toggle('on'); render(); };
$('#near').onclick = () => navigator.geolocation.getCurrentPosition(
  g => { me = { lat: g.coords.latitude, lng: g.coords.longitude }; $('#near').classList.add('on'); render(); },
  () => alert('اسمح بالوصول إلى موقعك'));
$('#theme').onclick = () => write('dark', document.body.classList.toggle('dark'));
document.body.classList.toggle('dark', read('dark', false));
$('#adminbar').hidden = !admin;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
load();

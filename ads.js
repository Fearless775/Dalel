// خانتا الإعلانات (تستخدم أدوات app.js)
(async () => {
  let ads = admin ? read('adsDraft', null) : null;
  if (!ads) try { ads = await (await fetch('ads.json', { cache: 'no-cache' })).json(); } catch {}
  ads = [0, 1].map(i => ({ image: '', text: '', link: '', whatsapp: '', ...(Array.isArray(ads) ? ads[i] : null) }));

  function show() {
    ads.forEach((a, i) => {
      const box = $('#ad' + i);
      const wa = a.whatsapp.replace(/\D/g, '');
      const href = safeUrl(a.link) || (wa ? 'https://wa.me/' + wa : '');
      const img = safeUrl(a.image) || (/^[\w\- .]+\.(png|jpe?g|webp|gif)$/i.test(a.image) ? a.image : '');
      box.hidden = !(img || a.text);
      box.innerHTML = box.hidden ? '' :
        `<${href ? `a href="${esc(href)}" target="_blank" rel="noopener sponsored"` : 'div'} class="card ad">
        <small>إعلان</small>${img ? `<img src="${esc(img)}" alt="">` : ''}<b>${esc(a.text)}</b></${href ? 'a' : 'div'}>`;
    });
  }
  show();
  if (!admin) return;

  const fields = { text: 'نص الإعلان', image: 'الصورة (رابط https أو اسم ملف مرفوع مثل ad1.jpg)', link: 'رابط عند الضغط', whatsapp: 'أو رقم واتساب مع رمز الدولة' };
  $('#adminbar').insertAdjacentHTML('beforeend',
    '<div><button id="ad-edit0">📢 الإعلان 1</button><button id="ad-edit1">📢 الإعلان 2</button><button id="ad-export">⬇ تنزيل ads.json</button><button id="ad-reset">↺ تجاهل تعديلات الإعلانات</button></div>');
  document.body.insertAdjacentHTML('beforeend', '<dialog id="adbox"><form id="adform" method="dialog">' +
    Object.entries(fields).map(([k, v]) => `<label>${v}<input name="${k}"></label>`).join('') +
    '<p class="muted">لإخفاء الإعلان اترك النص والصورة فارغين.</p><button>حفظ</button></form></dialog>');
  let cur = 0;
  for (const i of [0, 1]) $('#ad-edit' + i).onclick = () => {
    cur = i;
    for (const k in fields) $('#adform').elements[k].value = ads[i][k];
    $('#adbox').showModal();
  };
  $('#adform').onsubmit = e => {
    ads[cur] = Object.fromEntries(new FormData(e.target));
    write('adsDraft', ads); show();
  };
  $('#ad-export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(ads, null, 2)], { type: 'application/json' }));
    a.download = 'ads.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  $('#ad-reset').onclick = () => { localStorage.removeItem('adsDraft'); location.reload(); };
})();

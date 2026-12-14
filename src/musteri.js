import { ayarlariDinle, doluDinle, yeniId, randevuOlustur, randevuGetir, musteriIptal, hataMetni } from './db.js';
import { $, esc, tl, hm, ymd, bugun, tarihEkle, tarihYaz, haftaGunu, GK, AYLAR, bosSaatler, telTemiz, telYaz, toast, kopyala, pad } from './util.js';

let aboneler = [];
const temizle = () => { aboneler.forEach(f => f && f()); aboneler = []; };
export const musteriDurdur = temizle;

const sakla = {
  al(k, v) { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } },
  koy(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
};

function bant(ay) {
  const tel = ay.telefon ? `<a href="tel:${esc(telTemiz(ay.telefon))}">${esc(telYaz(ay.telefon))}</a>` : '';
  return `<div class="bant"><div class="w"><h1>${esc(ay.ad)}</h1>${ay.aciklama ? `<p>${esc(ay.aciklama)}</p>` : ''}<div class="bilgi">${ay.adres ? `<span>${esc(ay.adres)}</span>` : ''}${tel}</div></div></div>`;
}

function iptalLinki(id) { return location.origin + location.pathname + '#iptal/' + id; }

function ics(r, ay) {
  const t = (tarih, m) => tarih.replace(/-/g, '') + 'T' + pad(Math.floor(m / 60)) + pad(m % 60) + '00';
  const metin = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//randevu//TR', 'BEGIN:VEVENT', 'UID:' + r.id + '@randevu', 'DTSTART:' + t(r.tarih, r.bas), 'DTEND:' + t(r.tarih, r.bas + r.sure), 'SUMMARY:' + (r.hizmet + ' - ' + ay.ad).replace(/[,;]/g, ' '), 'LOCATION:' + String(ay.adres || '').replace(/[,;]/g, ' '), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return URL.createObjectURL(new Blob([metin], { type: 'text/calendar' }));
}

export function musteriBaslat(root) {
  temizle();
  let ay = null, dolu = [], st = { h: null, u: null, g: null, t: null }, mesgul = false, yuklendi = false;
  const kayitli = sakla.al('musteri', { ad: '', tel: '' });

  const zaman = setTimeout(() => { if (!ay) root.innerHTML = `<div class="w yukleniyor">Bağlantı yavaş… İnternetinizi kontrol edin.</div>`; }, 10000);

  aboneler.push(ayarlariDinle(a => {
    clearTimeout(zaman);
    if (!a) { root.innerHTML = `<div class="w yukleniyor">Bu işletme henüz online randevuya açılmadı.</div>`; return; }
    const ilk = !ay; ay = a;
    document.title = ay.ad + ' · Online randevu';
    if (ilk) {
      aboneler.push(doluDinle(bugun(), tarihEkle(bugun(), Number(ay.maxGun) || 30), d => { dolu = d; yuklendi = true; if ($('#saatler')) ciz(); }, () => toast('Dolu saatler okunamadı', 'hata')));
      iskelet();
    }
    ciz();
  }, () => { clearTimeout(zaman); root.innerHTML = `<div class="w yukleniyor">İşletme bilgileri okunamadı. Sayfayı yenileyin.</div>`; }));

  function gunListesi() {
    const n = Number(ay.maxGun) || 30, out = [];
    for (let i = 0; i <= n; i++) out.push(tarihEkle(bugun(), i));
    return out;
  }
  const acikMi = g => ay.saatler?.[haftaGunu(g)]?.acik && !(ay.kapaliGunler || []).includes(g);

  function iskelet() {
    const onceki = sakla.al('randevularim', []).filter(r => r.tarih >= bugun());
    root.innerHTML = `<div id="bant"></div><main class="w" id="m">
      ${onceki.length ? `<div class="adim kart"><b>Yaklaşan randevunuz</b>${onceki.map(r => `<p style="margin:6px 0 0">${esc(tarihYaz(r.tarih))} ${hm(r.bas)} · ${esc(r.hizmet)} · <a href="#iptal/${esc(r.id)}">Görüntüle / iptal et</a></p>`).join('')}</div>` : ''}
      <section class="adim"><h2><span>1</span>Hizmet seçin</h2><div class="grid" id="hizmetler"></div></section>
      <section class="adim"><h2><span>2</span>Usta</h2><div class="cipler" id="ustalar"></div></section>
      <section class="adim"><h2><span>3</span>Gün</h2><div class="gunler scroll" id="gunler"></div></section>
      <section class="adim"><h2><span>4</span>Saat</h2><div id="saatler"></div></section>
      <section class="adim"><h2><span>5</span>Bilgileriniz</h2>
        <div class="iki"><label>Ad soyad<input id="ad" autocomplete="name" value="${esc(kayitli.ad)}"></label>
        <label>Cep telefonu<input id="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx" value="${esc(kayitli.tel)}"></label></div>
        <label style="margin-top:12px">Not (isteğe bağlı)<input id="not" maxlength="200" placeholder="Örn. kısa kesim istiyorum"></label>
      </section>
      <div class="ozet"><p id="ozet"></p><button class="btn" id="onayla">Randevuyu onayla</button></div>
      <p class="hata" id="hata"></p>
      <div class="alt-bilgi">Online randevu sistemi</div>
    </main>`;
    root.onclick = tikla;
    $('#onayla').onclick = gonder;
  }

  function ciz() {
    if (!$('#hizmetler')) return;
    $('#bant').innerHTML = bant(ay);
    const hz = ay.hizmetler || [], us = (ay.ustalar || []).filter(u => u.aktif !== false);
    if (st.h && !hz.find(h => h.id === st.h)) st.h = null;
    if (st.u && !us.find(u => u.id === st.u)) st.u = null;
    const gl = gunListesi();
    if (!st.g || !gl.includes(st.g) || !acikMi(st.g)) st.g = gl.find(acikMi) || gl[0];
    $('#hizmetler').innerHTML = hz.length ? hz.map(h => `<button class="sec" data-h="${esc(h.id)}" aria-pressed="${st.h === h.id}"><b>${esc(h.ad)}</b><small>${esc(h.dk)} dk · ${tl(h.fiyat)}</small></button>`).join('') : '<div class="bos">Henüz hizmet eklenmemiş.</div>';
    $('#ustalar').innerHTML = (us.length > 1 ? `<button class="cip" data-u="" aria-pressed="${!st.u}">Fark etmez</button>` : '') + us.map(u => `<button class="cip" data-u="${esc(u.id)}" aria-pressed="${st.u === u.id || us.length === 1}">${esc(u.ad)}</button>`).join('');
    $('#gunler').innerHTML = gl.map(g => { const d = new Date(g + 'T12:00'), a = acikMi(g); return `<button class="gun" data-g="${g}" aria-pressed="${st.g === g}" ${a ? '' : 'disabled'}><small>${g === bugun() ? 'Bugün' : GK[d.getDay()]}</small><b>${d.getDate()}</b><small>${a ? AYLAR[d.getMonth()].slice(0, 3) : 'Kapalı'}</small></button>`; }).join('');
    const h = hz.find(x => x.id === st.h);
    let sl = [];
    if (!h) $('#saatler').innerHTML = '<div class="bos">Önce bir hizmet seçin.</div>';
    else if (!yuklendi) $('#saatler').innerHTML = '<div class="bos">Boş saatler yükleniyor…</div>';
    else {
      sl = bosSaatler(ay, dolu, st.g, Number(h.dk), st.u);
      if (st.t != null && !sl.find(s => s.t === st.t)) st.t = null;
      $('#saatler').innerHTML = sl.length ? `<div class="saatler">${sl.map(s => `<button class="saat" data-t="${s.t}" aria-pressed="${st.t === s.t}">${hm(s.t)}</button>`).join('')}</div>` : '<div class="bos">Bu gün için boş saat kalmadı. Başka bir gün ya da usta deneyin.</div>';
    }
    const tamam = h && st.t != null;
    $('#ozet').textContent = tamam ? `${h.ad} · ${tarihYaz(st.g)} ${hm(st.t)} · ${tl(h.fiyat)}` : 'Hizmet, gün ve saat seçin.';
    $('#onayla').disabled = !tamam || mesgul;
  }

  function tikla(e) {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.h !== undefined) { st.h = d.h; ciz(); }
    else if (d.u !== undefined) { st.u = d.u || null; ciz(); }
    else if (d.g) { st.g = d.g; st.t = null; ciz(); }
    else if (d.t) { st.t = +d.t; ciz(); setTimeout(() => $('#ad')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }
  }

  async function gonder() {
    const ad = $('#ad').value.trim(), tel = telTemiz($('#tel').value), not = $('#not').value.trim();
    const hataEl = $('#hata'); hataEl.textContent = '';
    if (ad.length < 2) return hataEl.textContent = 'Lütfen adınızı yazın.';
    if (tel.length < 10 || tel.length > 13) return hataEl.textContent = 'Lütfen geçerli bir cep telefonu yazın.';
    const h = ay.hizmetler.find(x => x.id === st.h);
    const s = bosSaatler(ay, dolu, st.g, Number(h.dk), st.u).find(x => x.t === st.t);
    if (!s) { hataEl.textContent = 'Bu saat az önce doldu, lütfen başka bir saat seçin.'; return ciz(); }
    const usta = ay.ustalar.find(u => u.id === s.usta);
    const id = yeniId();
    const r = { tarih: st.g, bas: st.t, sure: Number(h.dk), usta: usta.id, ustaAd: usta.ad, hizmetId: h.id, hizmet: h.ad, fiyat: Number(h.fiyat) || 0, ad, tel, not, durum: 'aktif', kaynak: 'online' };
    mesgul = true; ciz();
    try {
      await randevuOlustur(id, r);
      sakla.koy('musteri', { ad, tel });
      sakla.koy('randevularim', [...sakla.al('randevularim', []).filter(x => x.tarih >= bugun()), { id, tarih: r.tarih, bas: r.bas, hizmet: r.hizmet }]);
      sonuc({ id, ...r });
    } catch (err) { hataEl.textContent = hataMetni(err); }
    mesgul = false;
    if ($('#onayla')) ciz();
  }

  function sonuc(r) {
    const link = iptalLinki(r.id);
    $('#m').innerHTML = `<div class="onay"><h2>Randevunuz alındı</h2>
      <p>${esc(r.hizmet)} · ${esc(tarihYaz(r.tarih, true))} saat <b>${hm(r.bas)}</b><br>Ustanız: ${esc(r.ustaAd)} · ${tl(r.fiyat)}</p>
      <div class="kod">${esc(r.id.slice(0, 6).toUpperCase())}</div>
      <p>Gelemeyecekseniz lütfen randevunuzu iptal edin, böylece saat başkasına açılır.</p>
      <div class="btn-sira" style="justify-content:flex-start">
        <a class="btn" href="${ics(r, ay)}" download="randevu.ics">Takvime ekle</a>
        <button class="btn ikincil" id="ilink">İptal linkini kopyala</button>
        <a class="btn ikincil" href="#iptal/${esc(r.id)}">Randevuyu görüntüle</a>
      </div></div>
      <p style="margin-top:18px"><button class="btn ikincil" id="yeni">Yeni randevu al</button></p>`;
    $('#ilink').onclick = () => kopyala(link);
    $('#yeni').onclick = () => { st.t = null; iskelet(); ciz(); };
    scrollTo(0, 0);
  }
}

export async function iptalSayfasi(root, id) {
  temizle();
  root.innerHTML = '<div class="w yukleniyor">Randevu yükleniyor…</div>';
  let r = null, ay = null;
  try {
    r = await randevuGetir(id);
    ay = await new Promise((res, rej) => { const u = ayarlariDinle(a => { u(); res(a); }, rej); });
  } catch { }
  const geri = `<p style="margin-top:20px"><a class="btn ikincil" href="#">Randevu sayfasına dön</a></p>`;
  if (!r || !ay) { root.innerHTML = `<main class="w" style="padding-top:40px"><h1>Randevu bulunamadı</h1><p>Link hatalı olabilir ya da randevu silinmiş olabilir.</p>${geri}</main>`; return; }
  const gecmis = r.tarih < bugun();
  const durumYazi = { aktif: 'Onaylı', geldi: 'Tamamlandı', gelmedi: 'Gelinmedi', iptal: 'İptal edildi' }[r.durum] || r.durum;
  root.innerHTML = `${bant(ay)}<main class="w" style="padding-top:24px"><div class="kart detay"><h2 style="margin-bottom:12px">Randevunuz</h2><dl>
    <dt>Durum</dt><dd>${esc(durumYazi)}</dd><dt>Tarih</dt><dd>${esc(tarihYaz(r.tarih, true))}</dd><dt>Saat</dt><dd>${hm(r.bas)}</dd>
    <dt>Hizmet</dt><dd>${esc(r.hizmet)} · ${tl(r.fiyat)}</dd><dt>Usta</dt><dd>${esc(r.ustaAd || '')}</dd><dt>Ad</dt><dd>${esc(r.ad)}</dd></dl>
    ${r.durum === 'aktif' && !gecmis ? `<div class="btn-sira" style="justify-content:flex-start"><button class="btn tehlike" id="iptal">Randevuyu iptal et</button></div>` : ''}
    <p class="hata" id="hata"></p></div>${geri}</main>`;
  const b = $('#iptal');
  if (b) b.onclick = async () => {
    if (b.dataset.emin !== '1') { b.dataset.emin = '1'; b.textContent = 'Eminim, iptal et'; return; }
    b.disabled = true;
    try { await musteriIptal(id); sakla.koy('randevularim', sakla.al('randevularim', []).filter(x => x.id !== id)); toast('Randevunuz iptal edildi'); iptalSayfasi(root, id); }
    catch (e) { b.disabled = false; $('#hata').textContent = hataMetni(e); }
  };
}

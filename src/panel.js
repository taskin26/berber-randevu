import { Capacitor } from '@capacitor/core';
import { ayarlariDinle, ayarKaydet, sahipVarMi, sahipOl, randevulariDinle, yeniId, randevuOlustur, durumDegistir, randevuSil, notKaydet, girisDinle, girisYap, kayitOl, cikisYap, sifreSifirla, hataMetni, auth } from './db.js';
import { $, $$, esc, tl, hm, dk, bugun, tarihEkle, tarihYaz, haftaGunu, GK, GUNLER, AYLAR, bosSaatler, telTemiz, telWa, telYaz, toast, modal, onayla, linkAc, kopyala, kisaId, VARSAYILAN } from './util.js';

const SITE = import.meta.env.VITE_SITE_URL || (Capacitor.isNativePlatform() ? '' : location.origin + location.pathname);
const IKON = {
  takvim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  yeni: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  musteri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5.5"/></svg>',
  ayar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
const LOGO = '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>';
const DURUM = { aktif: 'Bekleniyor', geldi: 'Geldi', gelmedi: 'Gelmedi', iptal: 'İptal' };

let S = null; // panel durumu
let aboneler = [];
const temizle = () => { aboneler.forEach(f => f && f()); aboneler = []; };

export function panelDurdur() { temizle(); temizle2(); }

export function panelGeri() {
  if (S && S.sekme !== 'takvim') { S.sekme = 'takvim'; sekmeCiz(); return true; }
  return false;
}

export function panelBaslat(root) {
  temizle();
  root.innerHTML = '<div class="yukleniyor">Yükleniyor…</div>';
  aboneler.push(girisDinle(async kullanici => {
    temizle2();
    if (!kullanici) return girisEkrani(root);
    try {
      const sahip = await sahipVarMi();
      if (!sahip) await sahipOl(kullanici.uid);
      else if (sahip !== kullanici.uid) return yetkisiz(root, kullanici);
      uygulama(root, kullanici);
    } catch (e) { root.innerHTML = `<div class="giris"><div class="kart"><h1>Bağlanılamadı</h1><p>${esc(hataMetni(e))}</p><button class="btn tam" onclick="location.reload()">Tekrar dene</button></div></div>`; }
  }));
}
let ic = [];
const temizle2 = () => { ic.forEach(f => f && f()); ic = []; S = null; };

async function girisEkrani(root) {
  root.innerHTML = '<div class="giris"><div class="kart yukleniyor" style="min-height:0">Yükleniyor…</div></div>';
  let ilk = false;
  try { ilk = !(await sahipVarMi()); } catch { }
  root.innerHTML = `<div class="giris"><form class="kart form" id="gf" novalidate>
    <div class="logo">${LOGO}</div>
    <h1>${ilk ? 'İşletme hesabını oluştur' : 'Randevu paneli'}</h1>
    <p class="ipucu" style="margin:0">${ilk ? 'İlk kurulum. Bu hesap işletmenin yönetici hesabı olacak. E-postanızı ve şifrenizi unutmayın.' : 'İşletme hesabınızla giriş yapın.'}</p>
    <label>E-posta<input id="ge" type="email" autocomplete="email" inputmode="email"></label>
    <label>Şifre<input id="gs" type="password" autocomplete="${ilk ? 'new-password' : 'current-password'}"></label>
    ${ilk ? '<label>Şifre (tekrar)<input id="gs2" type="password" autocomplete="new-password"></label>' : ''}
    <button class="btn tam" id="gb">${ilk ? 'Hesabı oluştur' : 'Giriş yap'}</button>
    ${ilk ? '' : '<button type="button" class="ipucu" id="unuttum" style="text-decoration:underline;min-height:44px">Şifremi unuttum</button>'}
    <p class="hata" id="gh"></p></form></div>`;
  $('#gf').onsubmit = async e => {
    e.preventDefault();
    const em = $('#ge').value.trim(), s = $('#gs').value, h = $('#gh');
    h.textContent = '';
    if (ilk && s !== $('#gs2').value) return h.textContent = 'Şifreler aynı değil.';
    if (ilk && s.length < 8) return h.textContent = 'Şifre en az 8 karakter olsun.';
    $('#gb').disabled = true;
    try { ilk ? await kayitOl(em, s) : await girisYap(em, s); }
    catch (err) { h.textContent = hataMetni(err); $('#gb').disabled = false; }
  };
  const u = $('#unuttum');
  if (u) u.onclick = async () => {
    const em = $('#ge').value.trim();
    if (!em) return $('#gh').textContent = 'Önce e-postanızı yazın.';
    try { await sifreSifirla(em); toast('Şifre sıfırlama e-postası gönderildi'); } catch (err) { $('#gh').textContent = hataMetni(err); }
  };
}

function yetkisiz(root, k) {
  root.innerHTML = `<div class="giris"><div class="kart"><h1>Yetkisiz hesap</h1><p>${esc(k.email)} bu işletmenin yönetici hesabı değil.</p><button class="btn tam" id="cik">Çıkış yap</button></div></div>`;
  $('#cik').onclick = () => cikisYap();
}

/* ---------------- Ana uygulama ---------------- */
function uygulama(root, kullanici) {
  S = { root, kullanici, sekme: 'takvim', gun: bugun(), ay: null, R: [], ilkYukleme: true, bilinen: new Set(), arama: '' };
  root.innerHTML = `<header class="ust-cubuk"><div class="w"><h1 id="baslik">Randevu paneli</h1><button class="ikon-btn" id="bugunBtn" aria-label="Bugüne git" title="Bugüne git">${IKON.takvim}</button></div></header>
    <main class="w panel-ic" id="ic"><div class="yukleniyor">Randevular yükleniyor…</div></main>
    <nav class="alt-menu">
      <button data-sekme="takvim">${IKON.takvim}Takvim</button>
      <button data-sekme="yeni">${IKON.yeni}Yeni randevu</button>
      <button data-sekme="musteriler">${IKON.musteri}Müşteriler</button>
      <button data-sekme="ayarlar">${IKON.ayar}Ayarlar</button>
    </nav>`;
  $('.alt-menu').onclick = e => {
    const b = e.target.closest('[data-sekme]'); if (!b) return;
    if (b.dataset.sekme === 'yeni') return yeniRandevu();
    S.sekme = b.dataset.sekme; sekmeCiz(); scrollTo(0, 0);
  };
  $('#bugunBtn').onclick = () => { S.sekme = 'takvim'; S.gun = bugun(); sekmeCiz(); };
  $('#ic').onclick = icTik;

  ic.push(ayarlariDinle(a => {
    S.ay = a || { ...VARSAYILAN };
    $('#baslik').textContent = S.ay.ad;
    if (S.sekme === 'ayarlar') ayarListeleriniCiz(); else sekmeCiz();
  }, e => toast(hataMetni(e), 'hata')));

  ic.push(randevulariDinle(tarihEkle(bugun(), -180), (R, snap) => {
    if (!S.ilkYukleme) {
      for (const c of snap.docChanges()) {
        const r = { id: c.doc.id, ...c.doc.data() };
        if (c.type === 'added' && r.kaynak === 'online' && !S.bilinen.has(r.id)) {
          toast(`Yeni online randevu: ${r.ad}, ${tarihYaz(r.tarih)} ${hm(r.bas)}`);
          try { navigator.vibrate?.(200); } catch { }
        }
      }
    }
    R.forEach(r => S.bilinen.add(r.id));
    S.ilkYukleme = false;
    S.R = R.map(r => ({ ...r, bas: +r.bas, sure: +r.sure, fiyat: +r.fiyat || 0 }));
    if (S.sekme !== 'ayarlar') sekmeCiz();
  }, e => { $('#ic').innerHTML = `<div class="bos">Randevular okunamadı: ${esc(hataMetni(e))}</div>`; }));
}

function sekmeCiz() {
  if (!S) return;
  $$('.alt-menu [data-sekme]').forEach(b => b.toggleAttribute('aria-current', b.dataset.sekme === S.sekme));
  if (!S.ay) return;
  ({ takvim: takvimCiz, musteriler: musterilerCiz, ayarlar: ayarlarCiz })[S.sekme]();
}

const aktifMi = r => r.durum !== 'iptal';
const ustalar = () => (S.ay.ustalar || []);

/* ---------------- Takvim ---------------- */
function takvimCiz() {
  const gunler = []; for (let i = -7; i <= 45; i++) gunler.push(tarihEkle(bugun(), i));
  const say = {}; S.R.forEach(r => { if (aktifMi(r)) say[r.tarih] = (say[r.tarih] || 0) + 1; });
  const g = S.R.filter(r => r.tarih === S.gun).sort((a, b) => a.bas - b.bas);
  const ak = g.filter(aktifMi), gel = g.filter(r => r.durum === 'geldi');
  const ciro = ak.filter(r => r.durum !== 'gelmedi').reduce((s, r) => s + r.fiyat, 0);
  const gc = S.ay.saatler?.[haftaGunu(S.gun)];
  const kap = gc?.acik ? (dk(gc.bit) - dk(gc.bas)) * Math.max(1, ustalar().filter(u => u.aktif !== false).length) : 0;
  const dolu = ak.reduce((s, r) => s + r.sure, 0);
  const tumU = [...ustalar()];
  g.forEach(r => { if (!tumU.find(u => u.id === r.usta)) tumU.push({ id: r.usta, ad: r.ustaAd || 'Silinmiş usta' }); });
  const gosterU = tumU.filter(u => u.aktif !== false || g.some(r => r.usta === u.id));
  const kapali = !gc?.acik || (S.ay.kapaliGunler || []).includes(S.gun);
  $('#ic').innerHTML = `
    <div class="gunler scroll" id="tgun">${gunler.map(t => { const d = new Date(t + 'T12:00'); return `<button class="gun" data-gun="${t}" aria-pressed="${t === S.gun}"><small>${t === bugun() ? 'Bugün' : GK[d.getDay()]}</small><b>${d.getDate()}</b><small>${say[t] ? say[t] + ' rnd' : AYLAR[d.getMonth()].slice(0, 3)}</small></button>`; }).join('')}</div>
    <h2 style="font-size:22px;margin-top:14px">${esc(tarihYaz(S.gun, true))}${kapali ? ' <span class="rozet">Kapalı</span>' : ''}</h2>
    <div class="istat">
      <div class="ana"><b>${tl(ciro)}</b><small>Beklenen ciro</small></div>
      <div><b>${ak.length}</b><small>Randevu</small></div>
      <div><b>${gel.length}</b><small>Gelen</small></div>
      <div><b>%${kap ? Math.min(100, Math.round(dolu / kap * 100)) : 0}</b><small>Doluluk</small></div>
    </div>
    <div class="kolonlar">${gosterU.map(u => { const l = g.filter(r => r.usta === u.id); return `<div><h3>${esc(u.ad)} <small>${l.filter(aktifMi).length} randevu</small></h3>${l.length ? l.map(rKart).join('') : '<div class="bos">Randevu yok</div>'}</div>`; }).join('') || '<div class="bos">Ayarlardan usta ekleyin.</div>'}</div>`;
  const sec = $(`#tgun [aria-pressed=true]`);
  const ser = $('#tgun');
  if (sec) ser.scrollLeft = sec.offsetLeft - ser.offsetLeft - ser.clientWidth / 2 + sec.offsetWidth / 2;
}

const rKart = r => `<button class="rkart ${esc(r.durum)}" data-r="${esc(r.id)}"><div class="s">${hm(r.bas)}–${hm(r.bas + r.sure)} · ${esc(r.ad)}${r.kaynak === 'online' ? '<span class="rozet online">Online</span>' : ''}${r.durum !== 'aktif' ? `<span class="rozet">${DURUM[r.durum]}</span>` : ''}</div><div class="t">${esc(r.hizmet)} · ${tl(r.fiyat)}${r.not ? ' · ' + esc(r.not) : ''}</div></button>`;

function icTik(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.gun) { S.gun = b.dataset.gun; takvimCiz(); }
  else if (b.dataset.r) detay(b.dataset.r);
  else if (b.dataset.mus) musteriDetay(b.dataset.mus);
  else listeTik(e);
}

/* ---------------- Randevu detayı ---------------- */
function hatirlatmaMetni(r) {
  const gun = r.tarih === bugun() ? 'bugün' : r.tarih === tarihEkle(bugun(), 1) ? 'yarın' : tarihYaz(r.tarih);
  return `Merhaba ${r.ad}, ${S.ay.ad} olarak ${gun} saat ${hm(r.bas)} için ${r.hizmet} randevunuzu hatırlatırız.${SITE ? ' Gelemeyecekseniz buradan iptal edebilirsiniz: ' + SITE + '#iptal/' + r.id : ''} Görüşmek üzere!`;
}

function detay(id) {
  const r = S.R.find(x => x.id === id); if (!r) return;
  const tel = telTemiz(r.tel);
  const m = modal(`${hm(r.bas)} · ${r.ad}`, `<div class="detay"><dl>
    <dt>Durum</dt><dd>${DURUM[r.durum] || esc(r.durum)}${r.kaynak === 'online' ? ' <span class="rozet online">Online alındı</span>' : ''}</dd>
    <dt>Tarih</dt><dd>${esc(tarihYaz(r.tarih, true))}</dd>
    <dt>Saat</dt><dd>${hm(r.bas)}–${hm(r.bas + r.sure)} (${r.sure} dk)</dd>
    <dt>Hizmet</dt><dd>${esc(r.hizmet)} · ${tl(r.fiyat)}</dd>
    <dt>Usta</dt><dd>${esc(r.ustaAd || '')}</dd>
    <dt>Telefon</dt><dd>${tel ? esc(telYaz(r.tel)) : '—'}</dd></dl>
    <label style="margin-top:14px">Not<textarea id="dnot" maxlength="300">${esc(r.not || '')}</textarea></label>
    <div class="eylemler">
      ${tel ? `<button class="btn ikincil" data-e="ara">Ara</button><button class="btn yesil" data-e="wa">WhatsApp hatırlat</button>` : ''}
      ${r.durum === 'aktif' ? `<button class="btn" data-e="geldi">Geldi</button><button class="btn ikincil" data-e="gelmedi">Gelmedi</button><button class="btn ikincil" data-e="iptal">İptal et</button>` : `<button class="btn ikincil" data-e="aktif">Bekleniyor yap</button>`}
      <button class="btn ikincil" data-e="not">Notu kaydet</button>
      <button class="btn tehlike" data-e="sil">Sil</button>
    </div><p class="hata" id="dh"></p></div>`);
  m.el.querySelector('.eylemler').onclick = async e => {
    const b = e.target.closest('[data-e]'); if (!b) return;
    const a = b.dataset.e;
    try {
      if (a === 'ara') return linkAc('tel:' + tel);
      if (a === 'wa') return linkAc(`https://wa.me/${telWa(r.tel)}?text=${encodeURIComponent(hatirlatmaMetni(r))}`);
      if (a === 'not') { await notKaydet(r.id, $('#dnot').value.trim()); toast('Not kaydedildi'); return; }
      if (a === 'sil') { if (!(await onayla('Bu randevu kalıcı olarak silinecek.', 'Sil'))) return; await randevuSil(r.id); m.kapat(); toast('Randevu silindi'); return; }
      if (a === 'aktif' && !cakismaYok(r)) { $('#dh').textContent = 'Bu saatte ustanın başka randevusu var, önce onu düzenleyin.'; return; }
      await durumDegistir(r, a); m.kapat(); toast(DURUM[a] === 'Bekleniyor' ? 'Randevu yeniden açıldı' : 'Durum: ' + DURUM[a]);
    } catch (err) { $('#dh').textContent = hataMetni(err); }
  };
}
const cakismaYok = r => !S.R.some(x => x.id !== r.id && aktifMi(x) && x.usta === r.usta && x.tarih === r.tarih && r.bas < x.bas + x.sure && x.bas < r.bas + r.sure);

/* ---------------- Yeni randevu (işletme ekler) ---------------- */
function yeniRandevu(on = {}) {
  const hz = S.ay.hizmetler || [], us = ustalar().filter(u => u.aktif !== false);
  if (!hz.length || !us.length) { toast('Önce ayarlardan hizmet ve usta ekleyin'); S.sekme = 'ayarlar'; return sekmeCiz(); }
  const m = modal('Yeni randevu', `<form class="form" id="yf" novalidate>
    <label>Hizmet<select id="yh">${hz.map(h => `<option value="${esc(h.id)}">${esc(h.ad)} · ${esc(h.dk)} dk · ${tl(h.fiyat)}</option>`).join('')}</select></label>
    <div class="iki"><label>Usta<select id="yu"><option value="">Fark etmez</option>${us.map(u => `<option value="${esc(u.id)}">${esc(u.ad)}</option>`).join('')}</select></label>
    <label>Tarih<input id="yt" type="date" value="${S.sekme === 'takvim' && S.gun >= bugun() ? S.gun : bugun()}" min="${bugun()}"></label></div>
    <label>Saat<select id="ys"></select></label>
    <div class="iki"><label>Müşteri adı<input id="ya" autocomplete="off" value="${esc(on.ad || '')}"></label>
    <label>Telefon (isteğe bağlı)<input id="yp" type="tel" inputmode="tel" value="${esc(on.tel || '')}"></label></div>
    <label>Not (isteğe bağlı)<input id="yn" maxlength="300"></label>
    <button class="btn tam" id="yb">Randevuyu ekle</button><p class="hata" id="yhata"></p></form>`);
  const dolu = () => S.R.filter(aktifMi);
  const saatDoldur = () => {
    const h = hz.find(x => x.id === $('#yh').value), t = $('#yt').value;
    const sl = t ? bosSaatler(S.ay, dolu(), t, Number(h.dk), $('#yu').value || null, { onSure: 0 }) : [];
    $('#ys').innerHTML = sl.length ? sl.map(s => `<option value="${s.t}|${esc(s.usta)}">${hm(s.t)}${$('#yu').value ? '' : ' · ' + esc(us.find(u => u.id === s.usta)?.ad || '')}</option>`).join('') : '<option value="">Boş saat yok</option>';
  };
  ['#yh', '#yu', '#yt'].forEach(s => $(s).addEventListener('change', saatDoldur));
  saatDoldur();
  $('#yf').onsubmit = async e => {
    e.preventDefault();
    const [t, uid] = $('#ys').value.split('|'), ad = $('#ya').value.trim(), h = hz.find(x => x.id === $('#yh').value), u = us.find(x => x.id === uid);
    if (!t || !u) return $('#yhata').textContent = 'Boş bir saat seçin.';
    if (ad.length < 2) return $('#yhata').textContent = 'Müşteri adını yazın.';
    $('#yb').disabled = true;
    try {
      const r = { tarih: $('#yt').value, bas: +t, sure: Number(h.dk), usta: u.id, ustaAd: u.ad, hizmetId: h.id, hizmet: h.ad, fiyat: Number(h.fiyat) || 0, ad, tel: telTemiz($('#yp').value), not: $('#yn').value.trim(), durum: 'aktif', kaynak: 'panel' };
      await randevuOlustur(yeniId(), r);
      m.kapat(); toast('Randevu eklendi');
      S.gun = r.tarih; S.sekme = 'takvim'; sekmeCiz();
    } catch (err) { $('#yhata').textContent = hataMetni(err); $('#yb').disabled = false; }
  };
}

/* ---------------- Müşteriler ---------------- */
function musteriListesi() {
  const M = new Map();
  for (const r of S.R) {
    const k = telTemiz(r.tel) || 'ad:' + r.ad.toLocaleLowerCase('tr');
    const m = M.get(k) || { k, ad: r.ad, tel: r.tel, sayi: 0, gelmedi: 0, harcama: 0, son: '', R: [] };
    m.R.push(r);
    if (r.durum === 'geldi') { m.sayi++; m.harcama += r.fiyat; }
    if (r.durum === 'gelmedi') m.gelmedi++;
    if (r.tarih >= m.son) { m.son = r.tarih; m.ad = r.ad; }
    M.set(k, m);
  }
  return [...M.values()].sort((a, b) => b.son.localeCompare(a.son));
}

function musterilerCiz() {
  const L = musteriListesi();
  const q = S.arama.toLocaleLowerCase('tr');
  const f = q ? L.filter(m => m.ad.toLocaleLowerCase('tr').includes(q) || telTemiz(m.tel).includes(telTemiz(q) || '§')) : L;
  $('#ic').innerHTML = `<h2 style="font-size:22px;margin-bottom:12px">Müşteriler <small class="ipucu">(${L.length})</small></h2>
    <input class="ara" id="ara" type="search" placeholder="İsim ya da telefon ara" value="${esc(S.arama)}">
    <div id="mliste">${f.length ? f.map(m => `<button class="musteri" style="width:100%;text-align:start" data-mus="${esc(m.k)}"><div><div class="ad">${esc(m.ad)}</div><small>${m.tel ? esc(telYaz(m.tel)) + ' · ' : ''}Son: ${esc(tarihYaz(m.son))}</small></div><div style="text-align:end"><b>${m.sayi} ziyaret</b><br><small>${tl(m.harcama)}${m.gelmedi ? ' · ' + m.gelmedi + ' gelmedi' : ''}</small></div></button>`).join('') : '<div class="bos">Henüz müşteri yok.</div>'}</div>
    <p class="ipucu">Son 6 ayın randevularından hesaplanır.</p>`;
  const a = $('#ara');
  a.oninput = () => { S.arama = a.value; const p = a.selectionStart; musterilerCiz(); const y = $('#ara'); y.focus(); y.setSelectionRange(p, p); };
}

function musteriDetay(k) {
  const m = musteriListesi().find(x => x.k === k); if (!m) return;
  const tel = telTemiz(m.tel);
  const md = modal(m.ad, `<div class="detay"><dl><dt>Telefon</dt><dd>${tel ? esc(telYaz(m.tel)) : '—'}</dd><dt>Ziyaret</dt><dd>${m.sayi}</dd><dt>Toplam</dt><dd>${tl(m.harcama)}</dd><dt>Gelmedi</dt><dd>${m.gelmedi}</dd></dl>
    <div class="eylemler">${tel ? '<button class="btn ikincil" data-e="ara">Ara</button><button class="btn yesil" data-e="wa">WhatsApp</button>' : ''}<button class="btn" data-e="yeni">Randevu ver</button></div>
    <h3 style="margin:18px 0 8px">Geçmiş</h3>${m.R.sort((a, b) => (b.tarih + hm(b.bas)).localeCompare(a.tarih + hm(a.bas))).map(r => `<div class="satir"><div class="bu">${esc(tarihYaz(r.tarih))} ${hm(r.bas)}<br><small>${esc(r.hizmet)} · ${esc(r.ustaAd || '')}</small></div><span class="rozet">${DURUM[r.durum]}</span></div>`).join('')}</div>`);
  md.el.querySelector('.eylemler').onclick = e => {
    const a = e.target.closest('[data-e]')?.dataset.e;
    if (a === 'ara') linkAc('tel:' + tel);
    if (a === 'wa') linkAc('https://wa.me/' + telWa(m.tel));
    if (a === 'yeni') { md.kapat(); yeniRandevu({ ad: m.ad, tel: m.tel }); }
  };
}

/* ---------------- Ayarlar ---------------- */
async function kaydet(veri, mesaj = 'Kaydedildi') {
  try { await ayarKaydet(veri); toast(mesaj); return true; } catch (e) { toast(hataMetni(e), 'hata'); return false; }
}

function ayarlarCiz() {
  const a = S.ay;
  const link = SITE;
  $('#ic').innerHTML = `
  <section class="bolum" style="margin-top:0"><h2>Müşteri randevu linki</h2><div class="kart">
    ${link ? `<p style="margin-top:0">Bu linki Instagram profilinize, Google İşletme sayfanıza ve WhatsApp durumunuza ekleyin. Müşteriler buradan randevu alır.</p>
    <div class="link-kutu"><span>${esc(link)}</span><button class="btn" id="lk" style="min-height:40px;padding:8px 14px">Kopyala</button></div>
    <div class="btn-sira" style="justify-content:flex-start"><button class="btn yesil" id="lw">WhatsApp'ta paylaş</button><button class="btn ikincil" id="la">Sayfayı aç</button></div>`
      : '<p class="ipucu" style="margin:0">Link, uygulama GitHub üzerinden derlendiğinde otomatik eklenir.</p>'}
  </div></section>

  <section class="bolum"><h2>İşletme bilgileri</h2><form class="kart form" id="bf" novalidate>
    <label>İşletme adı<input id="ba" maxlength="60" value="${esc(a.ad)}"></label>
    <label>Kısa açıklama<input id="bk" maxlength="120" value="${esc(a.aciklama)}" placeholder="Örn. 2005'ten beri Kadıköy'de"></label>
    <label>Adres<input id="bd" maxlength="160" value="${esc(a.adres)}"></label>
    <label>Telefon<input id="bt" type="tel" inputmode="tel" value="${esc(a.telefon)}"></label>
    <button class="btn">Bilgileri kaydet</button></form></section>

  <section class="bolum"><h2>Çalışma saatleri</h2><form class="kart" id="sf">
    ${[1, 2, 3, 4, 5, 6, 0].map(g => { const s = a.saatler?.[g] || { acik: false, bas: '09:00', bit: '18:00' }; return `<div class="saat-satir"><label><input type="checkbox" data-acik="${g}" ${s.acik ? 'checked' : ''}>${GUNLER[g]}</label><input type="time" data-bas="${g}" value="${esc(s.bas)}" ${s.acik ? '' : 'disabled'} aria-label="${GUNLER[g]} açılış"><input type="time" data-bit="${g}" value="${esc(s.bit)}" ${s.acik ? '' : 'disabled'} aria-label="${GUNLER[g]} kapanış"></div>`; }).join('')}
    <div class="btn-sira"><button class="btn">Saatleri kaydet</button></div></form></section>

  <section class="bolum"><h2>Hizmetler</h2><div class="kart"><div id="hliste"></div><div class="btn-sira"><button class="btn" id="hekle">+ Hizmet ekle</button></div></div></section>

  <section class="bolum"><h2>Ustalar</h2><div class="kart"><div id="uliste"></div><div class="btn-sira"><button class="btn" id="uekle">+ Usta ekle</button></div></div></section>

  <section class="bolum"><h2>Tatil ve kapalı günler</h2><div class="kart"><div id="kliste"></div>
    <div class="iki" style="margin-top:10px;align-items:end"><label>Tarih<input type="date" id="kt" min="${bugun()}"></label><button class="btn" id="kekle">Kapalı gün ekle</button></div></div></section>

  <section class="bolum"><h2>Randevu kuralları</h2><form class="kart form" id="kf">
    <div class="iki"><label>Saat aralığı<select id="ka">${[10, 15, 20, 30, 60].map(n => `<option value="${n}" ${+a.adim === n ? 'selected' : ''}>${n} dakikada bir</option>`).join('')}</select></label>
    <label>En erken randevu<select id="ko">${[[0, 'Hemen'], [30, '30 dk sonrası'], [60, '1 saat sonrası'], [120, '2 saat sonrası'], [240, '4 saat sonrası'], [1440, 'Ertesi gün']].map(([n, t]) => `<option value="${n}" ${+a.onSure === n ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>Kaç gün ileriye<select id="km">${[7, 14, 30, 60, 90].map(n => `<option value="${n}" ${+a.maxGun === n ? 'selected' : ''}>${n} gün</option>`).join('')}</select></label></div>
    <div class="btn-sira"><button class="btn">Kuralları kaydet</button></div></form></section>

  <section class="bolum"><h2>Hesap</h2><div class="kart"><p style="margin-top:0">${esc(S.kullanici.email)}</p><button class="btn ikincil" id="cikis">Çıkış yap</button></div></section>
  <p class="alt-bilgi">Randevu Paneli 1.0</p>`;
  ayarListeleriniCiz();

  const lk = $('#lk');
  if (lk) { lk.onclick = () => kopyala(link); $('#lw').onclick = () => linkAc('https://wa.me/?text=' + encodeURIComponent(`${a.ad} için online randevu: ${link}`)); $('#la').onclick = () => linkAc(link); }
  $('#bf').onsubmit = e => { e.preventDefault(); const ad = $('#ba').value.trim(); if (!ad) return toast('İşletme adı boş olamaz', 'hata'); kaydet({ ad, aciklama: $('#bk').value.trim(), adres: $('#bd').value.trim(), telefon: $('#bt').value.trim() }); };
  $('#sf').onchange = e => { const g = e.target.dataset.acik; if (g !== undefined) $$(`[data-bas="${g}"],[data-bit="${g}"]`).forEach(i => i.disabled = !e.target.checked); };
  $('#sf').onsubmit = e => {
    e.preventDefault();
    const saatler = {};
    for (let g = 0; g < 7; g++) {
      const acik = $(`[data-acik="${g}"]`).checked, bas = $(`[data-bas="${g}"]`).value, bit = $(`[data-bit="${g}"]`).value;
      if (acik && (!bas || !bit || dk(bit) <= dk(bas))) return toast(`${GUNLER[g]}: kapanış saati açılıştan sonra olmalı`, 'hata');
      saatler[g] = { acik, bas: bas || '09:00', bit: bit || '18:00' };
    }
    kaydet({ saatler }, 'Çalışma saatleri kaydedildi');
  };
  $('#kf').onsubmit = e => { e.preventDefault(); kaydet({ adim: +$('#ka').value, onSure: +$('#ko').value, maxGun: +$('#km').value }, 'Kurallar kaydedildi'); };
  $('#hekle').onclick = () => hizmetDuzenle();
  $('#uekle').onclick = () => ustaDuzenle();
  $('#kekle').onclick = () => { const t = $('#kt').value; if (!t) return toast('Bir tarih seçin', 'hata'); const k = [...new Set([...(S.ay.kapaliGunler || []), t])].filter(x => x >= bugun()).sort(); kaydet({ kapaliGunler: k }, 'Kapalı gün eklendi'); $('#kt').value = ''; };
  $('#cikis').onclick = async () => { if (await onayla('Hesaptan çıkış yapılsın mı?', 'Çıkış yap')) cikisYap(); };
}

function ayarListeleriniCiz() {
  if (!$('#hliste')) return;
  const a = S.ay;
  $('#hliste').innerHTML = (a.hizmetler || []).map(h => `<div class="satir"><div class="bu"><b>${esc(h.ad)}</b><br><small>${esc(h.dk)} dk · ${tl(h.fiyat)}</small></div><button class="btn ikincil" data-hd="${esc(h.id)}" style="min-height:40px;padding:8px 14px">Düzenle</button></div>`).join('') || '<div class="bos">Hizmet yok</div>';
  $('#uliste').innerHTML = (a.ustalar || []).map(u => `<div class="satir"><div class="bu"><b>${esc(u.ad)}</b><br><small>${u.aktif !== false ? 'Randevu alıyor' : 'Randevuya kapalı'}</small></div><button class="btn ikincil" data-ud="${esc(u.id)}" style="min-height:40px;padding:8px 14px">Düzenle</button></div>`).join('') || '<div class="bos">Usta yok</div>';
  const k = (a.kapaliGunler || []).filter(x => x >= bugun());
  $('#kliste').innerHTML = k.length ? k.map(t => `<div class="satir"><div class="bu">${esc(tarihYaz(t, true))}</div><button class="ikon-btn" data-ks="${t}" aria-label="Kaldır">✕</button></div>`).join('') : '<p class="ipucu" style="margin:0">Kapalı gün yok. Bayram, tatil gibi günleri buradan kapatabilirsiniz.</p>';
}

function listeTik(e) {
  const b = e.target.closest('button'); if (!b || S.sekme !== 'ayarlar') return;
  if (b.dataset.hd) hizmetDuzenle(b.dataset.hd);
  else if (b.dataset.ud) ustaDuzenle(b.dataset.ud);
  else if (b.dataset.ks) kaydet({ kapaliGunler: (S.ay.kapaliGunler || []).filter(x => x !== b.dataset.ks) }, 'Kapalı gün kaldırıldı');
}

function hizmetDuzenle(id) {
  const L = [...(S.ay.hizmetler || [])], h = L.find(x => x.id === id) || { id: 'h' + kisaId(), ad: '', dk: 30, fiyat: 0 };
  const m = modal(id ? 'Hizmeti düzenle' : 'Yeni hizmet', `<form class="form" id="hf" novalidate>
    <label>Hizmet adı<input id="ha" maxlength="50" value="${esc(h.ad)}" placeholder="Örn. Saç kesimi"></label>
    <div class="iki"><label>Süre (dakika)<input id="hs" type="number" inputmode="numeric" min="5" max="480" step="5" value="${esc(h.dk)}"></label>
    <label>Fiyat (₺)<input id="hp" type="number" inputmode="numeric" min="0" step="10" value="${esc(h.fiyat)}"></label></div>
    <div class="btn-sira">${id ? '<button type="button" class="btn tehlike" id="hsil">Sil</button>' : ''}<button class="btn">Kaydet</button></div></form>`);
  $('#hf').onsubmit = async e => {
    e.preventDefault();
    const yeni = { id: h.id, ad: $('#ha').value.trim(), dk: Math.round(+$('#hs').value), fiyat: Math.max(0, +$('#hp').value || 0) };
    if (!yeni.ad) return toast('Hizmet adı yazın', 'hata');
    if (!(yeni.dk >= 5 && yeni.dk <= 480)) return toast('Süre 5 ile 480 dakika arasında olmalı', 'hata');
    const i = L.findIndex(x => x.id === h.id); i >= 0 ? L[i] = yeni : L.push(yeni);
    if (await kaydet({ hizmetler: L }, 'Hizmet kaydedildi')) m.kapat();
  };
  const s = $('#hsil');
  if (s) s.onclick = async () => { if (!(await onayla(`"${h.ad}" hizmeti silinsin mi? Eski randevular etkilenmez.`, 'Sil'))) return; if (await kaydet({ hizmetler: L.filter(x => x.id !== h.id) }, 'Hizmet silindi')) m.kapat(); };
}

function ustaDuzenle(id) {
  const L = [...(S.ay.ustalar || [])], u = L.find(x => x.id === id) || { id: 'u' + kisaId(), ad: '', aktif: true };
  const m = modal(id ? 'Ustayı düzenle' : 'Yeni usta', `<form class="form" id="uf" novalidate>
    <label>Ad<input id="ua" maxlength="40" value="${esc(u.ad)}"></label>
    <label style="display:flex;align-items:center;gap:10px"><input type="checkbox" id="uak" style="width:22px;height:22px;min-height:0" ${u.aktif !== false ? 'checked' : ''}>Randevu alıyor (izindeyse kapatın)</label>
    <div class="btn-sira">${id ? '<button type="button" class="btn tehlike" id="usil">Sil</button>' : ''}<button class="btn">Kaydet</button></div></form>`);
  $('#uf').onsubmit = async e => {
    e.preventDefault();
    const yeni = { id: u.id, ad: $('#ua').value.trim(), aktif: $('#uak').checked };
    if (!yeni.ad) return toast('Usta adı yazın', 'hata');
    const i = L.findIndex(x => x.id === u.id); i >= 0 ? L[i] = yeni : L.push(yeni);
    if (await kaydet({ ustalar: L }, 'Usta kaydedildi')) m.kapat();
  };
  const s = $('#usil');
  if (s) s.onclick = async () => {
    const bekleyen = S.R.filter(r => r.usta === u.id && r.durum === 'aktif' && r.tarih >= bugun()).length;
    if (!(await onayla(bekleyen ? `${u.ad} ustanın ${bekleyen} bekleyen randevusu var. Yine de silinsin mi? Randevular takvimde kalır.` : `${u.ad} silinsin mi?`, 'Sil'))) return;
    if (await kaydet({ ustalar: L.filter(x => x.id !== u.id) }, 'Usta silindi')) m.kapat();
  };
}

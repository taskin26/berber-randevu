export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const bugun = () => ymd(new Date());
export const tarihEkle = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
export const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
export const dk = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const tl = n => (Number(n) || 0).toLocaleString('tr-TR') + ' ₺';
export const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const GK = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const haftaGunu = s => new Date(s + 'T12:00').getDay();
export const tarihYaz = (s, uzun) => { const d = new Date(s + 'T12:00'); return d.getDate() + ' ' + AYLAR[d.getMonth()] + (uzun ? ' ' + d.getFullYear() : '') + ' ' + GUNLER[d.getDay()]; };
export const kisaId = () => Math.random().toString(36).slice(2, 8);
export const telTemiz = t => String(t || '').replace(/\D/g, '');
export const telWa = t => { let d = telTemiz(t); if (d.startsWith('0')) d = '9' + d; else if (d.length === 10) d = '90' + d; return d; };
export const telYaz = t => { const d = telTemiz(t).replace(/^9?0?(?=5\d{9}$)/, '0'); return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : t; };

export const VARSAYILAN = {
  ad: 'İşletmem',
  adres: '',
  telefon: '',
  aciklama: '',
  saatler: { 0: { acik: false, bas: '10:00', bit: '18:00' }, 1: { acik: true, bas: '09:00', bit: '20:00' }, 2: { acik: true, bas: '09:00', bit: '20:00' }, 3: { acik: true, bas: '09:00', bit: '20:00' }, 4: { acik: true, bas: '09:00', bit: '20:00' }, 5: { acik: true, bas: '09:00', bit: '20:00' }, 6: { acik: true, bas: '09:00', bit: '20:00' } },
  hizmetler: [
    { id: 'h1', ad: 'Saç kesimi', dk: 30, fiyat: 350 },
    { id: 'h2', ad: 'Sakal tıraşı', dk: 20, fiyat: 200 },
    { id: 'h3', ad: 'Saç + sakal', dk: 45, fiyat: 500 }
  ],
  ustalar: [{ id: 'u1', ad: 'Usta 1', aktif: true }],
  adim: 15,
  onSure: 60,
  maxGun: 30,
  kapaliGunler: []
};

// Belirli bir gün için boş başlangıç saatleri.
// dolu: [{tarih,bas,sure,usta}], usta: id ya da null (fark etmez)
export function bosSaatler(ay, dolu, tarih, sure, usta, { onSure = ay.onSure } = {}) {
  const gun = ay.saatler?.[haftaGunu(tarih)];
  if (!gun?.acik || (ay.kapaliGunler || []).includes(tarih)) return [];
  const bas = dk(gun.bas), bit = dk(gun.bit), adim = Number(ay.adim) || 15;
  const ustalar = (ay.ustalar || []).filter(u => u.aktif !== false && (!usta || u.id === usta));
  const o = new Date(), simdi = o.getHours() * 60 + o.getMinutes() + (Number(onSure) || 0);
  const gunDolu = dolu.filter(r => r.tarih === tarih);
  const out = [];
  for (let t = bas; t + sure <= bit; t += adim) {
    if (tarih === bugun() && t < simdi) continue;
    const u = ustalar.find(u => !gunDolu.some(r => r.usta === u.id && t < r.bas + r.sure && r.bas < t + sure));
    if (u) out.push({ t, usta: u.id });
  }
  return out;
}

export function toast(msg, tip = '') {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.className = 'goster ' + tip;
  clearTimeout(el._t); el._t = setTimeout(() => el.className = '', 3200);
}

// Basit modal pencere. icerik: HTML string. Dönüş: kapatma fonksiyonu
export function modal(baslik, icerik, { genis } = {}) {
  const arka = document.createElement('div');
  arka.className = 'modal-arka';
  arka.innerHTML = `<div class="modal${genis ? ' genis' : ''}" role="dialog" aria-modal="true" aria-label="${esc(baslik)}"><div class="modal-bas"><h2>${esc(baslik)}</h2><button class="ikon-btn" data-kapat aria-label="Kapat">✕</button></div><div class="modal-ic">${icerik}</div></div>`;
  const kapat = () => { arka.remove(); modal.acik = modal.acik.filter(k => k !== kapat); };
  arka.addEventListener('click', e => { if (e.target === arka || e.target.closest('[data-kapat]')) kapat(); });
  document.body.append(arka);
  modal.acik.push(kapat);
  return { el: arka, kapat };
}
modal.acik = [];

export function onayla(mesaj, evetYazi = 'Evet') {
  return new Promise(res => {
    const m = modal('Emin misiniz?', `<p>${esc(mesaj)}</p><div class="btn-sira"><button class="btn ikincil" data-h>Vazgeç</button><button class="btn tehlike" data-e>${esc(evetYazi)}</button></div>`);
    m.el.querySelector('[data-h]').onclick = () => { m.kapat(); res(false); };
    m.el.querySelector('[data-e]').onclick = () => { m.kapat(); res(true); };
  });
}

export function linkAc(url) {
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.rel = 'noopener';
  document.body.append(a); a.click(); a.remove();
}

export async function kopyala(metin) {
  try { await navigator.clipboard.writeText(metin); toast('Kopyalandı'); }
  catch { toast('Kopyalanamadı, elle seçip kopyalayın'); }
}

import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/archivo/800.css';
import './style.css';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { ayarliMi } from './db.js';
import { modal } from './util.js';
import { musteriBaslat, iptalSayfasi, musteriDurdur } from './musteri.js';
import { panelBaslat, panelGeri, panelDurdur } from './panel.js';

const root = document.getElementById('app');
const native = Capacitor.isNativePlatform();

function ayarYok() {
  root.innerHTML = `<div class="giris"><div class="kart"><h1>Kurulum tamamlanmadı</h1>
  <p>Uygulamanın Firebase bilgileri girilmemiş. Depodaki <b>src/firebase-config.js</b> dosyasını doldurun ve uygulamayı yeniden derleyin.</p>
  <p class="ipucu">Ayrıntılı adımlar depodaki KURULUM.md dosyasında.</p></div></div>`;
}

let aktif = null;
function yonlendir() {
  const h = location.hash;
  let hedef = 'musteri';
  if (native || h.startsWith('#panel')) hedef = 'panel';
  else if (h.startsWith('#iptal/')) hedef = 'iptal';
  if (hedef === aktif && hedef !== 'iptal') return;
  aktif = hedef;
  if (!ayarliMi) return ayarYok();
  panelDurdur(); musteriDurdur();
  if (hedef === 'panel') { document.title = 'Randevu paneli'; panelBaslat(root); }
  else if (hedef === 'iptal') iptalSayfasi(root, decodeURIComponent(h.slice(7)));
  else musteriBaslat(root);
}
addEventListener('hashchange', yonlendir);
yonlendir();

if (native) {
  App.addListener('backButton', () => {
    if (modal.acik.length) return modal.acik[modal.acik.length - 1]();
    if (!panelGeri()) App.exitApp();
  });
}

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, orderBy, onSnapshot, writeBatch, serverTimestamp } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { firebaseConfig } from './firebase-config.js';
import { VARSAYILAN } from './util.js';

export const ayarliMi = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let app, db, auth;
if (ayarliMi) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
}
export { db, auth };

const ayarRef = () => doc(db, 'ayarlar', 'isletme');
const sahipRef = () => doc(db, 'ayarlar', 'sahip');

export function ayarlariDinle(cb, hata) {
  return onSnapshot(ayarRef(), s => cb(s.exists() ? { ...VARSAYILAN, ...s.data() } : null), hata);
}
export const ayarKaydet = veri => setDoc(ayarRef(), veri, { merge: true });

export async function sahipVarMi() {
  const s = await getDoc(sahipRef());
  return s.exists() ? s.data().uid : null;
}
export async function sahipOl(uid) {
  const b = writeBatch(db);
  b.set(sahipRef(), { uid, olusturma: serverTimestamp() });
  b.set(ayarRef(), VARSAYILAN);
  await b.commit();
}

// Dolu saatler (kişisel bilgi içermez, herkes okuyabilir)
export function doluDinle(bas, bit, cb, hata) {
  const q = query(collection(db, 'dolu'), where('tarih', '>=', bas), where('tarih', '<=', bit));
  return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), hata);
}

// İşletme sahibi: tüm randevular (belirli tarihten sonrası)
export function randevulariDinle(bas, cb, hata) {
  const q = query(collection(db, 'randevular'), where('tarih', '>=', bas), orderBy('tarih'));
  return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })), s), hata);
}

export const yeniId = () => doc(collection(db, 'randevular')).id;

export async function randevuOlustur(id, r) {
  const b = writeBatch(db);
  b.set(doc(db, 'randevular', id), { ...r, olusturma: serverTimestamp() });
  b.set(doc(db, 'dolu', id), { tarih: r.tarih, bas: r.bas, sure: r.sure, usta: r.usta });
  await b.commit();
}

export async function randevuGetir(id) {
  const s = await getDoc(doc(db, 'randevular', id));
  return s.exists() ? { id, ...s.data() } : null;
}

// Durum değişikliği: iptal edilen randevu dolu listesinden çıkar, geri alınırsa yeniden eklenir
export async function durumDegistir(r, durum) {
  const b = writeBatch(db);
  b.update(doc(db, 'randevular', r.id), { durum });
  if (durum === 'iptal') b.delete(doc(db, 'dolu', r.id));
  else b.set(doc(db, 'dolu', r.id), { tarih: r.tarih, bas: r.bas, sure: r.sure, usta: r.usta });
  await b.commit();
}

export async function musteriIptal(id) {
  const b = writeBatch(db);
  b.update(doc(db, 'randevular', id), { durum: 'iptal' });
  b.delete(doc(db, 'dolu', id));
  await b.commit();
}

export async function randevuSil(id) {
  const b = writeBatch(db);
  b.delete(doc(db, 'randevular', id));
  b.delete(doc(db, 'dolu', id));
  await b.commit();
}

export const notKaydet = (id, not) => updateDoc(doc(db, 'randevular', id), { not });

export const girisDinle = cb => onAuthStateChanged(auth, cb);
export const girisYap = (e, s) => signInWithEmailAndPassword(auth, e, s);
export const kayitOl = (e, s) => createUserWithEmailAndPassword(auth, e, s);
export const cikisYap = () => signOut(auth);
export const sifreSifirla = e => sendPasswordResetEmail(auth, e);

export function hataMetni(e) {
  const k = e?.code || '';
  return ({
    'auth/invalid-credential': 'E-posta ya da şifre hatalı.',
    'auth/wrong-password': 'E-posta ya da şifre hatalı.',
    'auth/user-not-found': 'Bu e-posta ile kayıtlı hesap yok.',
    'auth/email-already-in-use': 'Bu e-posta zaten kullanılıyor. Giriş yapmayı deneyin.',
    'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
    'auth/invalid-email': 'Geçerli bir e-posta yazın.',
    'auth/network-request-failed': 'İnternet bağlantısı yok.',
    'auth/too-many-requests': 'Çok fazla deneme yapıldı, biraz sonra tekrar deneyin.',
    'auth/operation-not-allowed': 'Firebase\'de e-posta/şifre girişi açık değil (kurulum rehberine bakın).',
    'permission-denied': 'Bu işlem için yetkiniz yok.',
    'unavailable': 'Sunucuya ulaşılamıyor, internet bağlantınızı kontrol edin.'
  })[k] || 'Bir hata oluştu. Lütfen tekrar deneyin.';
}

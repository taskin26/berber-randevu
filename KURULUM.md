# Kurulum rehberi

Bu sistem iki parçadan oluşur:

- **Randevu Paneli (Android uygulaması):** İşletme sahibi kullanır. Randevuları görür, ekler, hizmetleri, ustaları ve çalışma saatlerini düzenler.
- **Müşteri randevu sayfası:** Müşteriler uygulama yüklemeden bu linkten randevu alır:
  `https://taskin26.github.io/berber-randevu/`

Veriler Google Firebase'de tutulur. Ücretsiz plan bir işletme için yeterlidir.

---

## 1. GitHub ayarları (bir kez)

**a) Müşteri sayfasını yayına aç**
Depoda **Settings → Pages** sayfasına gidin. "Build and deployment" altındaki **Source** kutusundan **GitHub Actions**'ı seçin.

**b) İmza şifresini ekle**
**Settings → Secrets and variables → Actions → New repository secret** yolunu izleyin.
- Name: `KEYSTORE_PASSWORD`
- Secret: size ayrıca verilen imza şifresi

> Bu şifre ve `keystore/randevu-paneli.jks` dosyası uygulamanın imzasıdır. İkisini de kaybetmeyin. Uygulama güncellemeleri ancak aynı imzayla eski sürümün üzerine yüklenebilir.

## 2. Firebase projesi (bir kez, yaklaşık 10 dakika)

1. https://console.firebase.google.com adresine Google hesabınızla girin. **Proje oluştur**'a basın ve bir ad verin (ör. `berber-randevu`). Google Analytics'i kapatabilirsiniz.
2. Soldaki menüden **Authentication → Başlayın** yolunu izleyin. **E-posta/Şifre** yöntemini seçip **Etkinleştir** deyin ve kaydedin.
3. **Firestore Database → Veritabanı oluştur** yolunu izleyin. Konum olarak Avrupa'yı seçin (ör. `europe-west1`) ve **üretim modunda** başlatın.
4. Firestore'da **Kurallar** sekmesini açın. İçindekileri silin, bu depodaki `firestore.rules` dosyasının tamamını yapıştırın ve **Yayınla**'ya basın.
5. Sol üstteki dişli simgesinden **Proje ayarları → Genel** sayfasına gidin. "Uygulamalarınız" bölümünde **web simgesine `</>`** basın, uygulamaya bir ad verip kaydedin. Ekranda `firebaseConfig = { ... }` bilgileri görünecek.
6. GitHub'da bu depodaki `src/firebase-config.js` dosyasını açın ve kalem (düzenle) simgesine basın. Firebase'deki değerleri tırnak içlerine yapıştırın, ardından **Commit changes** deyin.

## 3. Uygulamayı indir

Her değişiklikten sonra GitHub uygulamayı otomatik olarak derler. Bu yaklaşık 5–10 dakika sürer ve ilerlemesini **Actions** sekmesinden izleyebilirsiniz.

Derleme bitince deponun ana sayfasında sağda **Releases** bölümü belirir. En son sürümü açın ve telefonunuzdan **RandevuPaneli.apk** dosyasını indirin. Android "bilinmeyen kaynaklardan yükleme" izni isterse izin verin.

## 4. İlk açılış

1. Uygulama açılınca **İşletme hesabını oluştur** ekranı gelir. E-postanızı ve en az 8 karakterlik bir şifre girin. Bu hesap işletmenin yöneticisi olur, daha sonra başka hesap yönetici olamaz.
2. **Ayarlar** sekmesinden işletme adını, adresi, telefonu, çalışma saatlerini, hizmetleri ve ustaları girin.
3. Ayarlar'daki **Müşteri randevu linki**ni Instagram profilinize, Google İşletme sayfanıza ve WhatsApp'a ekleyin.
4. (Önerilir) Firebase'de **Authentication → Ayarlar → Kullanıcı işlemleri** bölümünden yeni hesap oluşturmayı kapatın. Böylece kimse yeni hesap açamaz.

## Nasıl çalışır?

- Müşteri linkten hizmeti, ustayı, günü ve boş saati seçer, adını ve telefonunu yazar. Randevu anında panele düşer. Uygulama açıksa bildirim de gösterilir.
- Müşteri onay ekranında randevu kodunu ve iptal linkini alır, isterse randevuyu takvimine ekler.
- Panelde her randevuyu **Geldi / Gelmedi / İptal** diye işaretleyebilir, telefonla arayabilir ya da **WhatsApp ile hatırlatma** mesajı gönderebilirsiniz. Mesaj hazır yazılmış gelir.
- Telefonla ya da dükkâna gelen müşteriler için **Yeni randevu** düğmesini kullanın.
- **Müşteriler** sekmesi kim kaç kez geldi, ne kadar harcadı, kaç kez gelmedi bilgilerini gösterir.
- Bayram ya da tatil günlerini **Ayarlar → Tatil ve kapalı günler** bölümünden kapatabilirsiniz.

## Bilinen sınırlar

- Uygulama kapalıyken telefona anlık bildirim gelmez. Yeni randevuları uygulamayı açınca görürsünüz.
- Hatırlatma mesajları otomatik gitmez. Her randevu için WhatsApp düğmesine basarak gönderilir.
- Sistem tek bir işletme içindir. Başka bir işletme için bu depo kopyalanıp ayrı bir Firebase projesiyle kurulur.

## Geliştirici notları

- Web: Vite + saf JavaScript, `src/` klasöründe. `npm install && npm run dev` ile yerelde çalışır.
- Android: Capacitor. `android/` klasörü derleme sırasında üretilir (`.github/workflows/derle.yml`).
- İkonlar: `python3 scripts/ikonlar.py` komutu `resources/` ve `public/favicon.png` dosyalarını yeniden üretir.

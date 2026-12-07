# Kalıcı yayın: Vercel + Neon PostgreSQL

Bu proje Vercel üzerinde Next.js uygulaması, Neon üzerinde yönetilen PostgreSQL kullanacak şekilde yapılandırılmıştır. Vercel'in `*.vercel.app` adresi özel alan adı olmadan da kullanılabilir. Bu işlem mevcut yerel PostgreSQL veritabanını internete açmaz veya yerel verileri otomatik olarak kopyalamaz.

## Yayın öncesi önemli durum

Mevcut menü/yönetim çekirdeği yayına alınabilir; ancak ürün görseli yükleme, e-posta ile parola sıfırlama, tam personel/yetki ekranları, yedekleme ve geri yükleme, Excel içe/dışa aktarma ve gelişmiş analitik tamamlanmış değildir. Ürün ve fiyatlar gerçek verilerle doldurulmalıdır. İşletme için tam üretim kullanımı öncesinde bu kapsam ve yedekleme gereksinimleri ayrıca tamamlanıp test edilmelidir.

## 1. Özel GitHub deposu oluşturun

1. Kendi GitHub hesabınızda **private** bir depo oluşturun.
2. Bu proje klasöründeki kaynak kodunu kendi deponuza yükleyin. `.env`, `.env.production.local`, yerel veritabanı klasörü ve parolalar depoya eklenmemelidir. `.gitignore` bu yerel dosyaları dışarıda bırakır.
3. Vercel hesabınızı bu özel depoya bağlayın. Vercel ve GitHub hesapları size ait olsun; hiçbir hesap parolasını veya erişim token'ını başka kişilere göndermeyin.

## 2. Neon PostgreSQL oluşturun

1. Neon hesabınızda yeni bir PostgreSQL projesi oluşturun.
2. Neon'dan iki bağlantı adresi alın:
   - `DATABASE_URL`: uygulamanın çalışma zamanı için **pooled** bağlantı.
   - `DIRECT_URL`: migration işlemleri için **doğrudan (pooled olmayan)** bağlantı.
3. Bağlantı adreslerini Vercel projesinin Environment Variables bölümünde yalnızca **Production** ortamına ekleyin. Değerleri sohbet, kaynak kodu veya herkese açık depoya koymayın.

## 3. Vercel projesi ve ortam değişkenleri

Vercel'de depoyu import edin ve Next.js projesi olarak varsayılan ayarlarla yayınlayın. Build komutu `npm run build` olmalıdır. Aşağıdaki değişkenleri **Production** ortamına tanımlayın:

| Değişken | Değer |
| --- | --- |
| `DATABASE_URL` | Neon pooled PostgreSQL bağlantısı |
| `DIRECT_URL` | Neon direct PostgreSQL bağlantısı |
| `APP_URL` | İlk yayından sonra Vercel'in verdiği tam `https://<proje>.vercel.app` adresi; sonundaki `/` olmadan |

`APP_URL` ilk yayın için henüz bilinmiyorsa ilk deployment'ı hazırlık amaçlı yapın; ardından Vercel alan adını `APP_URL` olarak kaydedip yeniden deploy edin. Yönetici girişi ve QR bağlantıları bu kanonik adrese göre doğrulanır.

## 4. Production migration ve ilk yönetici

İlk deployment'tan sonra Vercel CLI ile production ortam değişkenlerini proje klasöründe güvenli bir yerel dosyaya alın:

```powershell
npx vercel link
npx vercel env pull .env.production.local --environment production
```

Ardından production şemasını uygulayıp ilk yönetici ve başlangıç kategorilerini oluşturun:

```powershell
npm run db:deploy:production
npm run db:seed:production
```

İlk seed için `INITIAL_ADMIN_EMAIL` ve size özel, güçlü `INITIAL_ADMIN_PASSWORD` değerleri Vercel Production Environment Variables içinde tanımlanmış olmalıdır. Başlangıç yönetici kullanıcı adı `admin` olur. İlk yönetici kurulduktan sonra bu iki başlangıç değişkenini Vercel'den kaldırın ve yeniden deploy edin. Üretim parolasını yerel/demo parolasından farklı seçin; kimseyle paylaşmayın. İlk kurulum tamamlandıktan sonra parolayı değiştirmek için proje sahibinin güvenli ortamında yeni `INITIAL_ADMIN_PASSWORD` ile `npm run db:admin-password` çalıştırılması gerekir; komut mevcut oturumları iptal eder.

> `.env.production.local` gizli bağlantı bilgileri içerir. Depoya eklemeyin veya paylaşmayın; işlem tamamlandığında yerel kopyayı güvenli biçimde kaldırın. Windows'ta bu dosyayı silmeden önce içindeki değerlerin başka yerde güvenli tutulduğunu doğrulayın.

## 5. Kontrol listesi

- Müşteri menüsü: `https://<proje>.vercel.app/`
- Yönetici girişi: `https://<proje>.vercel.app/admin/login`
- Production'da admin kullanıcı adı ve güçlü üretim parolasıyla giriş yapın.
- Ürünün, kategorinin ve fiyatın veritabanında kaydedildiğini doğrulayın.
- QR kodun production `APP_URL` alan adına yönlendiğini test edin.
- Neon yedekleme/geri yükleme politikasını ve işletme sahibinin erişim kurtarma yöntemini doğrulayın.

Vercel/Neon hesabı, özel GitHub deposu ve production değişkenleri hesap sahibince kurulmadan buradan herkese açık URL üretilemez. Yayın sonrası verilen URL hesap panelinizde görünür; bu projede şu anda özel alan adı tanımlı değildir.

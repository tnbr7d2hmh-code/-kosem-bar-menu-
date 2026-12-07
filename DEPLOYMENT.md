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

Vercel'de depoyu import edin; proje adını `kosem-bar-menu` seçin (adres müsait değilse Vercel'in gösterdiği başka adı kullanın). Build command alanına `npm run vercel-build` girin. Bu komut üretim migration'larını uygular, eksik başlangıç yöneticisini/kategorileri idempotent biçimde oluşturur ve Next.js production build çalıştırır. Sonraki deploy'larda var olan yönetici parolası değiştirilmez; initial parola değişkenlerini ilk başarılı deploy sonrasında Vercel'den kaldırabilirsiniz. Aşağıdaki değişkenleri **Production** ortamına ilk deploy'dan önce tanımlayın:

| Değişken | Değer |
| --- | --- |
| `DATABASE_URL` | Neon pooled PostgreSQL bağlantısı |
| `DIRECT_URL` | Neon direct PostgreSQL bağlantısı |
| `INITIAL_ADMIN_EMAIL` | İlk yönetici için size ait e-posta |
| `INITIAL_ADMIN_PASSWORD` | Benzersiz, güçlü ve en az 12 karakterli üretim parolası |

Vercel proje adı ve alan adı oluştuktan sonra `APP_URL` değişkenini `https://<proje>.vercel.app` olarak, sondaki `/` olmadan ekleyip yeniden deploy edin. Bu, girişin kaynak kontrolünü ve QR bağlantılarını kanonik production adresinde tutar.

## 4. Production veritabanı ve ilk yönetici

Build command `npm run vercel-build` olarak ayarlandığında migration, ilk yönetici seed'i ve Next.js build'i Vercel deployment sırasında çalışır. `INITIAL_ADMIN_EMAIL` ve `INITIAL_ADMIN_PASSWORD` değerleri yalnızca Vercel Production Environment Variables alanına girilir; ilk başarılı deployment sonrası bu iki değişkeni kaldırıp yeniden deploy edin. Başlangıç kullanıcı adı `admin` olur. İlk yönetici oluşturulduktan sonra sonraki seed/build işlemleri parolayı değiştirmez. Üretim parolasını yerel/demo parolasından farklı ve benzersiz seçin; kimseyle paylaşmayın.

## 5. Kontrol listesi

- Müşteri menüsü: `https://<proje>.vercel.app/`
- Yönetici girişi: `https://<proje>.vercel.app/admin/login`
- Production'da admin kullanıcı adı ve güçlü üretim parolasıyla giriş yapın.
- Ürünün, kategorinin ve fiyatın veritabanında kaydedildiğini doğrulayın.
- QR kodun production `APP_URL` alan adına yönlendiğini test edin.
- Neon yedekleme/geri yükleme politikasını ve işletme sahibinin erişim kurtarma yöntemini doğrulayın.

Vercel/Neon hesabı, özel GitHub deposu ve production değişkenleri hesap sahibince kurulmadan buradan herkese açık URL üretilemez. Yayın sonrası verilen URL hesap panelinizde görünür; bu projede şu anda özel alan adı tanımlı değildir.

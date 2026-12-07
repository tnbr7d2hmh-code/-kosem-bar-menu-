# Köşem Bar — QR Bar Menu

Next.js App Router, TypeScript, PostgreSQL and Prisma tabanlı QR menü uygulaması. Müşteri menüsü, yönetici girişi/oturum yönetimi, ürün-kategori CRUD, fiyat geçmişi, içerik-alerjen ilişkileri, masa servis çağrıları, QR PNG/SVG ve tarama sayıları PostgreSQL'de tutulur.

> **Kapsam notu:** Bu ilk uygulama çalışan menü ve yönetim çekirdeğini sağlar; istenen tüm opsiyonel modüllerin tamamlandığı iddiasında değildir. Görsel dosya yükleme/depolama, e-posta ile parola sıfırlama, tam personel/yetki yönetimi, kampanya zamanlama, yedekleme/geri yükleme, Excel içe-dışa aktarma, işletme ayarları ve ayrıntılı analitik ekranları üretim öncesi tamamlanmalıdır. Bu operasyonlar, HTTPS, yedek ve geri yükleme denemeleri doğrulanmadan üretime açmayın.

## Gereksinimler

- Node.js 20.9+
- PostgreSQL 14+
- npm

## Yerel kurulum (Windows PowerShell)

1. PostgreSQL'de uygulamaya özel kullanıcı ve veritabanı oluşturun. Migration/çalışma zamanı için gereken en az yetkiyi verin.
2. Bu klasörde `.env.example` dosyasını `.env` olarak kopyalayın; `DATABASE_URL`, `APP_URL`, `INITIAL_ADMIN_EMAIL` ve güçlü, benzersiz `INITIAL_ADMIN_PASSWORD` değerlerini ayarlayın. `.env` dosyasını asla kaynak kontrolüne eklemeyin.
3. Bağımlılıkları kurup Prisma istemcisini üretin:

   ```powershell
   npm install
   npm run db:generate
   ```

4. İlk migration'ı uygulayın ve ilk yöneticiyi/kategorileri oluşturun:

   ```powershell
   npx prisma migrate deploy
   npm run db:seed
   ```

   Seed 12 karakterden kısa parolayı reddeder ve var olan hesabın parolasını asla değiştirmez. İlk yönetici kullanıcı adı `admin` olur; e-posta adresiyle de giriş yapılabilir. Admin parolasını `.env` içindeki `INITIAL_ADMIN_PASSWORD` değerinden güncellemek için `npm run db:admin-password` çalıştırın; mevcut oturumlar iptal edilir. Daha uzun ve benzersiz parola önerilir.
5. Uygulamayı başlatın:

   ```powershell
   npm run dev
   ```

   Müşteri menüsü: `http://localhost:3000/` · Yönetici girişi: `http://localhost:3000/admin/login` · Panel: `http://localhost:3000/admin`.

   Aynı Wi-Fi ağındaki telefonlardan denemek için PowerShell'de `powershell -ExecutionPolicy Bypass -File .\start-lan.ps1` çalıştırın. Script, bilgisayarın yerel ağ adresini seçer ve uygulamayı 3100 portunda başlatır; adresi `ipconfig` çıktısındaki IPv4 adresiyle `http://<IPv4>:3100` olarak açın. Bu yalnızca aynı yerel ağda çalışır; genel internet/üretim yayını değildir.

Üretimde migration dosyalarını kaynak kontrolüne alın ve dağıtım sırasında `npm run db:deploy` kullanın; production veritabanında `migrate dev` çalıştırmayın.

## İnternette kalıcı yayın (Render)

Render Blueprint ve yayın adımları [`RENDER.md`](./RENDER.md) dosyasındadır. Vercel alternatifi için [`DEPLOYMENT.md`](./DEPLOYMENT.md) dosyasına bakın. `render.yaml`, ücretli daima-açık web servisi ve Frankfurt PostgreSQL tanımlar; Render'da oluşturmayı hesap sahibi ve ödeme onayı gerektirir. Gizli anahtarları veya hesap parolalarını herkese açık paylaşmayın.

## Güvenlik ve işletim

- Parolalar bcrypt ile (12 tur) hashlenir. Oturumda rastgele opak token kullanılır; veritabanında SHA-256 özeti tutulur. Çerezler HTTP-only, production'da Secure ve SameSite=Strict'tir.
- Yazma API'leri oturum, rol izni, şema doğrulama ve aynı-origin denetimi gerektirir. Başarısız giriş sınırı PostgreSQL'de tutulur. Üretimde HTTPS ve kanonik HTTPS `APP_URL` kullanın.
- Güvenilir proxy yapılandırın; `x-real-ip` istemci tarafından taklit edilememelidir. DB erişimini kısıtlayın, gizli değerleri döndürün ve şifreli otomatik PostgreSQL yedeklerini/geri yükleme tatbikatlarını yapılandırın.
- Müşteri ekranında yalnızca aktif ve silinmemiş ürünler gösterilir. Alerjen verisi girilmemişse “doğrulanmadı” bilgisi gösterilir; alerjensiz olduğu varsayılmaz.

## Komutlar

- `npm run dev`, `npm run build`, `npm start`
- `npm run lint`, `npm run typecheck`
- `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run db:admin-password`











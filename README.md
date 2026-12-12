# Köşem Bar — QR Bar Menu

Next.js App Router, TypeScript, PostgreSQL and Prisma tabanlı QR menü uygulaması. Müşteri menüsü, yönetici girişi/oturum yönetimi, ürün-kategori CRUD, fiyat geçmişi, içerik-alerjen ilişkileri, masa servis çağrıları, QR PNG/SVG ve tarama sayıları PostgreSQL'de tutulur.

Menü başlığındaki arka plan videosu [Pexels'ten](https://www.pexels.com/video/empty-cocktail-glasses-over-the-table-7084478/) alınmıştır ve `public/videos/bar-ambience.mp4` altında sunulur.

> Ürün görseli yükleme Supabase Storage gerektirir; kurulum [`DEPLOYMENT.md`](./DEPLOYMENT.md) içindedir. İşletme logosu URL olarak ayarlanır. E-posta ile parola sıfırlama, tam personel/yetki yönetimi, kampanya zamanlama, yedekleme/geri yükleme, Excel içe/dışa aktarma ve gelişmiş analitik bu sürümde yoktur.

## Gereksinimler

- Node.js 20.9+
- PostgreSQL 14+
- npm

## Yerel kurulum (Windows PowerShell)

1. PostgreSQL'de uygulamaya özel kullanıcı ve veritabanı oluşturun. Migration/çalışma zamanı için gereken en az yetkiyi verin.
2. Bu klasörde `.env.example` dosyasını `.env` olarak kopyalayın; `DATABASE_URL`, `APP_URL`, `ADMIN_ROUTE_KEY`, `INITIAL_ADMIN_EMAIL` ve güçlü, benzersiz `INITIAL_ADMIN_PASSWORD` değerlerini ayarlayın. `ADMIN_ROUTE_KEY` için `node -p "require('node:crypto').randomBytes(32).toString('base64url')"` komutuyla anahtar üretin. `.env` dosyasını asla kaynak kontrolüne eklemeyin.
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

   Müşteri menüsü: `http://localhost:3000/` · Admin girişi: `http://localhost:3000/<ADMIN_ROUTE_KEY>/login`. Yerel geliştirme için üretilen anahtarı `.env.local` içinde saklayın.

   Aynı Wi-Fi ağındaki telefonlardan denemek için PowerShell'de `powershell -ExecutionPolicy Bypass -File .\start-lan.ps1` çalıştırın. Script, bilgisayarın yerel ağ adresini seçer ve uygulamayı 3100 portunda başlatır; adresi `ipconfig` çıktısındaki IPv4 adresiyle `http://<IPv4>:3100` olarak açın. Bu yalnızca aynı yerel ağda çalışır; genel internet/üretim yayını değildir.

Üretimde migration dosyalarını kaynak kontrolüne alın ve dağıtım sırasında `npm run db:deploy` kullanın; production veritabanında `migrate dev` çalıştırmayın.

## Yayına alma

Mevcut production hedefi Render + Neon'dur; kurulum ve deploy adımları [`RENDER.md`](./RENDER.md) dosyasındadır. Vercel + Supabase alternatifi için [`DEPLOYMENT.md`](./DEPLOYMENT.md) dosyasına bakın. Gizli anahtarları veya hesap parolalarını herkese açık paylaşmayın.

## Güvenlik ve işletim

- Parolalar bcrypt ile (12 tur) hashlenir. Oturumda rastgele opak token kullanılır; veritabanında SHA-256 özeti tutulur. Çerezler HTTP-only, production'da Secure ve SameSite=Strict'tir.
- Yazma API'leri oturum, rol izni, şema doğrulama ve aynı-origin denetimi gerektirir. Başarısız giriş sınırı PostgreSQL'de tutulur. Üretimde HTTPS ve kanonik HTTPS `APP_URL` kullanın.
- Admin sayfaları `ADMIN_ROUTE_KEY` ile oluşturulan gizli URL altında çalışır. Admin API'leri PostgreSQL üzerinde IP bazlı istek sınırlandırması uygular.
- Güvenilir proxy yapılandırın; `x-real-ip` istemci tarafından taklit edilememelidir. DB erişimini kısıtlayın, gizli değerleri döndürün ve şifreli otomatik PostgreSQL yedeklerini/geri yükleme tatbikatlarını yapılandırın.
- Müşteri ekranında yalnızca aktif ve silinmemiş ürünler gösterilir. Alerjen verisi girilmemişse “doğrulanmadı” bilgisi gösterilir; alerjensiz olduğu varsayılmaz.

## Komutlar

- `npm run dev`, `npm run build`, `npm start`
- `npm run lint`, `npm run typecheck`
- `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run db:admin-password`











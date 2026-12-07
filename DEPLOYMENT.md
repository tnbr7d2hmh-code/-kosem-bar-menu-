# Vercel + Supabase kurulum ve test rehberi

Bu projede uygulama Vercel'de, PostgreSQL veritabanı Supabase'te çalışır. Kendi hesabınızı ve kart/ödeme adımlarını yalnızca ilgili servislerin resmi panellerinde tamamlayın. Veritabanı şifresini veya Vercel anahtarlarını herkese açık depoya eklemeyin.

## 1. Supabase projesini oluşturun

1. [Supabase](https://supabase.com/)'ta oturum açıp **New project** seçin.
2. Bir organizasyon, proje adı ve veritabanı parolası belirleyin. Parolayı parola yöneticinize kaydedin.
3. Bölgeyi Vercel'e yakın seçin; proje oluşturma işlemi tamamlanana kadar bekleyin.
4. Proje içinden **Connect** (veya **Project Settings → Database**) sayfasını açın ve PostgreSQL bağlantı bilgilerini bulun.
5. Uygulama bağlantısı olarak **Transaction pooler** bağlantısını, migration bağlantısı için **Direct connection** adresini kullanın. Direct bağlantı ortamınızda çalışmıyorsa Supabase'in **Session pooler** bağlantısını `DIRECT_URL` için seçin. Her iki adresin de parola içerdiğini unutmayın.
6. **Storage → New bucket** bölümünden `product-images` adında bucket oluşturup **Public bucket** seçeneğini etkinleştirin. Bucket'ın herkese açık olması yalnızca yüklenen menü görsellerinin okunabilmesini sağlar; uygulama yüklemeleri admin oturumu ve sunucu anahtarıyla sınırlar.
7. **Project Settings → API** bölümünden Project URL ve `service_role` secret anahtarını alın. Secret anahtarı yalnızca sunucu tarafında kullanılacak; tarayıcıya veya herkese açık depoya koymayın.

## 2. Projeyi özel GitHub deposuna aktarın

1. GitHub'da kendi hesabınız altında **private** depo oluşturun.
2. Proje kaynaklarını bu depoya yükleyin. `.env`, `.env.local`, `.env.production.local`, yerel veritabanı dosyaları ve parolalar depoya eklenmemelidir; `.gitignore` bunları dışarıda bırakır.
3. İlk defa parola oluşturuyorsanız üretim için farklı, benzersiz ve en az 14 karakterli bir değer kullanın. Local geliştirme parolanızı üretimde tekrar kullanmayın.

## 3. Vercel projesini ve environment variables'ı hazırlayın

1. [Vercel](https://vercel.com/)'de **Add New → Project** ile GitHub deposunu import edin.
2. **Build Command** değerini `npm run vercel-build` olarak ayarlayın. Install ve Output ayarlarını varsayılan bırakabilirsiniz.
3. **Settings → Environment Variables** bölümünde aşağıdaki değişkenleri **Production**, **Preview** ve **Development** ortamları için ekleyin. Preview/Development için ayrı veritabanı kullanmanız önerilir.

| Değişken | Değer |
| --- | --- |
| `DATABASE_URL` | Supabase Transaction pooler PostgreSQL URL'si |
| `DIRECT_URL` | Supabase Direct URL veya Session pooler URL'si |
| `INITIAL_ADMIN_EMAIL` | İlk yöneticiye ait e-posta |
| `INITIAL_ADMIN_PASSWORD` | Benzersiz, güçlü, en az 14 karakterli parola |
| `ADMIN_ROUTE_KEY` | Aşağıdaki komutla üretilen gizli, URL-safe rastgele anahtar |
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Sunucu tarafında saklanan `service_role` secret anahtarı |

PowerShell veya terminalde admin yolu için ayrı bir anahtar üretin:

```powershell
node -p "require('node:crypto').randomBytes(32).toString('base64url')"
```

Komutun çıktısını Vercel'de `ADMIN_ROUTE_KEY` değeri olarak kaydedin. Bu değer uygulama koduna veya GitHub'a eklenmez. Vercel'de üretilen `*.vercel.app` alan adını gördükten sonra `APP_URL` değişkenini `https://<proje-adı>.vercel.app` şeklinde girin (sonunda `/` olmasın). Ortam değişkeni değiştirdikten sonra yeniden deploy edin.

## 4. İlk deploy ve veritabanı kurulumu

1. Supabase'te **Database → Migrations** gerektiren bir manuel işlem yoktur; migration'lar uygulamanın build adımında uygulanır.
2. Vercel'den **Deploy** başlatın. `npm run vercel-build`, `prisma migrate deploy` ile tabloları oluşturur, eksik başlangıç yöneticisini/kategorileri seed eder ve Next.js production build alır.
3. Deployment **Ready** olduktan sonra Vercel'deki gizli anahtarla admin giriş adresini açın:
   `https://<proje-adı>.vercel.app/<ADMIN_ROUTE_KEY>/login`
4. İlk yönetici e-posta/parolasıyla giriş yapın. Girişten sonra Vercel'den `INITIAL_ADMIN_EMAIL` ve `INITIAL_ADMIN_PASSWORD` değerlerini kaldırıp yeniden deploy edin. Yönetici parolasını sonraki seed'ler değiştirmez.
5. Müşteri menüsü `https://<proje-adı>.vercel.app/` adresindedir. Admin girişinde public `/admin` adresi kullanılmaz; yanlış veya eksik anahtar 404 döner.

## 5. Yayın sonrası deneme listesi

- Menü ana sayfasını masaüstü ve telefonda açın; dil düğmesini ve kategori carousel'ini parmakla/yatay kaydırmayla deneyin.
- Admin panelinde ürün ve kategori oluşturup sayfayı yenileyin; kayıtların Supabase'te kaldığını doğrulayın.
- Ürün eklerken JPG, PNG veya WebP dosyası seçin (en fazla 4 MB); kayıttan sonra görselin menüde göründüğünü doğrulayın. Bunun için `product-images` bucket'ı ve iki Supabase Storage değişkeni tanımlı olmalıdır.
- **İşletme ayarları** sekmesinden işletme adını, açıklamasını, logo HTTPS URL'sini, telefon/e-posta/web/sosyal bağlantılarını kaydedin. Müşteri menüsündeki başlık ve footer'ı yenileyip doğrulayın.
- Doğru admin yolu ve parolayla giriş yapın; `/admin` ve yanlış anahtarın 404 verdiğini kontrol edin.
- `/api/admin/...` admin API isteğini hızlıca tekrarlayın; dakikada 120 isteği aşınca `429` yanıtı ve `Retry-After` başlığı beklenir. Admin login isteği için ayrı sınır dakikada 10'dur.
- QR kodun production `APP_URL` alan adına yönlendiğini test edin.
- Supabase yedekleme planınızı, veritabanı parola erişimini ve yönetici hesabı kurtarma yöntemini doğrulayın.

## Önemli

- `ADMIN_ROUTE_KEY`, parola yerine geçmez; yalnızca giriş sayfasının yolunu gizler. Anahtarı güvenli yerde saklayın. Sızarsa yeni rastgele anahtar üretip Vercel'e girin ve yeniden deploy edin.
- Ürün fotoğrafları admin panelinden Supabase Storage'a yüklenir (JPG/PNG/WebP, 4 MB sınırı). İşletme logosu URL olarak ayarlanır; logoyu Supabase Storage'a yükleyip herkese açık görsel URL'sini kullanabilirsiniz.
- `SUPABASE_SERVICE_ROLE_KEY` sunucu sırrıdır. `NEXT_PUBLIC_` öneki kullanmayın; Vercel'e yalnızca Environment Variables olarak ekleyin.
- Mevcut yerel veriler Supabase'e kendiliğinden kopyalanmaz. Gerçek menü verilerini production admin panelinden girin veya önce ayrı, doğrulanmış bir veri aktarımı planlayın.
- Migration'ları production'da `npm run db:deploy`/`prisma migrate deploy` ile uygulayın; `prisma migrate dev` kullanmayın.

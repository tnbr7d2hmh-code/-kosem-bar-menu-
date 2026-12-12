# Köşem Bar'ı Render + Neon ile yayımlama

Uygulama Render web servisi ve Neon PostgreSQL veritabanı kullanır. Mevcut servisi kullanıyorsanız yeni Blueprint oluşturarak ikinci servis açmayın; mevcut servisin **Environment** ayarlarını güncelleyin. Render servisi bir süre trafik almadığında uykuya geçebilir ve ilk ziyaretçi beklemek zorunda kalabilir.

## Mevcut Render servisini yapılandırma

1. Render Dashboard'da `kosem-bar-menu` servisini açın ve **Environment** bölümüne şu değerleri güvenli biçimde girin:
   - `DATABASE_URL`: Neon pooled bağlantı adresi.
   - `DIRECT_URL`: Neon doğrudan (pooled olmayan) bağlantı adresi.
   - `APP_URL`: `https://kosem-bar-menu.onrender.com`
   - `ADMIN_ROUTE_KEY`: en az 32 karakterli, URL-safe rastgele anahtar. Üretmek için PowerShell'de `node -p "require('node:crypto').randomBytes(32).toString('base64url')"` çalıştırın.
   - `INITIAL_ADMIN_EMAIL` ve `INITIAL_ADMIN_PASSWORD`: yalnızca veritabanında ilk yönetici oluşturulacaksa gereklidir. Parola en az 12 karakterli ve benzersiz olmalıdır; seed mevcut yöneticinin parolasını değiştirmez.
2. Bağlantı adreslerini GitHub'a, sohbete veya ekran görüntüsüne koymayın. Neon parolası daha önce paylaşılmış olabilirse Neon'da yenileyin ve Render'daki her iki bağlantı adresini de güncelleyin.
3. Build Command şu olmalıdır: `npm ci && npm run db:deploy && npm run db:seed && npm run build`. Start Command `npm start`, Health Check Path `/` olmalıdır. Migration'lar veritabanı tablolarını oluşturur; seed başlangıç yöneticisini ve varsayılan kategorileri sağlar.
4. Değişiklikleri kaydedip en son `main` commit'ini deploy edin. Environment değerleri kaydedilmeden deploy başlatmayın.

## Yayın sonrası kontrol

- Müşteri menüsü `https://kosem-bar-menu.onrender.com/` adresindedir.
- Yönetici girişi `https://kosem-bar-menu.onrender.com/<ADMIN_ROUTE_KEY>/login` adresindedir. `<ADMIN_ROUTE_KEY>` değerini kimseyle paylaşmayın. `/admin/login` doğru giriş adresi değildir.
- Menüde ürünlerin görünmesi için production veritabanında ürün bulunmalıdır. Veritabanına ulaşılamazsa sayfa artık HTTP 500 yerine açıklayıcı bir uyarı gösterir; bu durumda Render loglarını ve `DATABASE_URL` ayarını kontrol edin.
- Yönetici panelinde kategori/ürün ekleyip yenilemeden sonra veritabanında kaldığını doğrulayın. Ürün görseli yüklemek için ayrıca Supabase Storage bucket'ı, `SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` gerekir.
- Neon ücretsiz planının depolama/bağlantı sınırlarını ve yedekleme politikasını kontrol edin; ücretsiz planı kritik tek kopya veri saklama çözümü saymayın.

Render servisi uykudan uyanırken gecikme gösterebilir. Her zaman açık işletme hizmeti gerekirse Render web servisini ücretli plana yükseltin; önce güncel koşulları kontrol edin.

## Deploy sonrası

- Müşteri menüsünü ve `/admin/login` sayfasını gizli pencerede kontrol edin.
- Yönetici hesabıyla giriş yapın ve bir kategori/ürünün kaydedilip sayfa yenilendiğinde veritabanında kaldığını doğrulayın.
- Menüde gerçek ürün ve fiyatları ekleyin; örnek kategori kayıtları ürün/fiyat değildir.
- Neon ücretsiz planının depolama/bağlantı sınırlarını ve yedekleme politikasını kontrol edin; ücretsiz planı kritik tek kopya veri saklama çözümü saymayın.
- Özel depo, Neon bağlantı adresleri ve yönetici parolasını herkese açık paylaşmayın.

Render servisi uykudan uyanırken gecikme gösterebilir. Her zaman açık işletme hizmeti gerekirse Render web servisini ücretli plana yükseltin; önce güncel fiyatı kontrol edin.

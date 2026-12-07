# Köşem Bar'ı ücretsiz Render + Neon ile yayımlama

Projede `render.yaml` Blueprint'i vardır. Bu sürüm Render'ın Frankfurt bölgesindeki ücretsiz web servisini ve kullanıcının daha önce oluşturduğu Neon PostgreSQL veritabanını kullanır. Render servisi bir süre trafik almadığında uykuya geçer ve ilk ziyaretçi beklemek zorunda kalabilir; bu, daima açık ticari hizmet değildir. Ücretsiz plan koşulları sağlayıcı tarafından değiştirilebilir.


## Hesap ve deploy

1. Render'da GitHub ile giriş yapın ve `tnbr7d2hmh-code/-kosem-bar-menu-` özel deposuna erişim izni verin.
2. Render Dashboard'da **New + → Blueprint** ile bu depoyu seçin; branch `main`, Blueprint dosyası `render.yaml` olmalı.
3. Blueprint kurulumu dört Environment Variable değeri sorar:
   - `DATABASE_URL`: Neon'daki pooled bağlantı adresi.
   - `DIRECT_URL`: Neon'daki doğrudan (pooled olmayan) bağlantı adresi.
   - `INITIAL_ADMIN_EMAIL`: yöneticinin e-postası.
   - `INITIAL_ADMIN_PASSWORD`: yeni, güçlü ve en az 12 karakterli üretim parolası.
   Bağlantı adreslerini Render'ın güvenli Environment Variable formuna doğrudan girin; GitHub'a, bu sohbete veya ekran görüntüsüne koymayın. İlk yönetici adı `admin` olur.
4. Render'ın Blueprint özetinde web servisinin **Free** planda olduğunu ve ücretli veritabanı kaynağı oluşturulmadığını kontrol edin, sonra onaylayın. Build migration'ları uygular, ilk yöneticiyi/kategorileri oluşturur ve Next.js production build alır.
5. Deploy bittiğinde `https://<servis-adı>.onrender.com` adresinden müşteri menüsünü; `/admin/login` yolundan yönetici girişini açın. `RENDER_EXTERNAL_URL` sitemap ve QR adreslerinde otomatik kullanılır.

## Deploy sonrası

- Müşteri menüsünü ve `/admin/login` sayfasını gizli pencerede kontrol edin.
- Yönetici hesabıyla giriş yapın ve bir kategori/ürünün kaydedilip sayfa yenilendiğinde veritabanında kaldığını doğrulayın.
- Menüde gerçek ürün ve fiyatları ekleyin; örnek kategori kayıtları ürün/fiyat değildir.
- Neon ücretsiz planının depolama/bağlantı sınırlarını ve yedekleme politikasını kontrol edin; ücretsiz planı kritik tek kopya veri saklama çözümü saymayın.
- Özel depo, Neon bağlantı adresleri ve yönetici parolasını herkese açık paylaşmayın.

Render servisi uykudan uyanırken gecikme gösterebilir. Her zaman açık işletme hizmeti gerekirse Render web servisini ücretli plana yükseltin; önce güncel fiyatı kontrol edin.

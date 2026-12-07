# Köşem Bar'ı Render'da kalıcı yayımlama

Projede `render.yaml` Blueprint'i vardır. Bu yapılandırma Frankfurt bölgesinde sürekli çalışan bir Next.js web servisi ve ayrı, yalnızca özel ağdan erişilen Render PostgreSQL veritabanı kurar. Her deploy öncesinde migration'ları uygular; başlangıç yöneticisi ve kategori seed işlemi parolayı sonradan değiştirmeden tekrarlanabilir.

## Maliyet ve onay

Yapılandırma ücretsiz uykuya geçen demo planı yerine ücretli web (`0.5c-512mb`) ve veritabanı (`0.5c-1g`) planlarını seçer. Render fiyatları ve ödeme gereksinimleri güncellenebilir; Blueprint'i onaylamadan Render ekranında aylık maliyet tahminini kontrol edin. Ücretli kaynakları ancak hesap sahibi onaylayarak oluşturmalıdır. Ücretsiz Postgres kalıcı işletme verisi için uygun değildir.

## Hesap ve deploy

1. Render'da **Continue with GitHub** ile giriş yapın; projeyi içeren özel depoya erişim izni verin. Vercel hesabına gerek yoktur.
2. Render Dashboard'da **New + → Blueprint** seçin ve `tnbr7d2hmh-code/-kosem-bar-menu-` deposunu seçin. Blueprint yolu `render.yaml`, branch `main` olmalıdır.
3. Render, `INITIAL_ADMIN_EMAIL` ve `INITIAL_ADMIN_PASSWORD` değerlerini ister. Kendi e-posta adresinizi ve bu proje için yeni, güçlü, benzersiz bir parola girin. Yerel/demo parolasını production'da kullanmayın; gizli değerleri GitHub'a veya sohbete koymayın.
4. Oluşturma ekranındaki ücret ve kaynak özetini dikkatle kontrol edin; yalnızca uygunsa Blueprint'i onaylayın.
5. Deploy tamamlandığında `https://<render-servis-adı>.onrender.com` adresini açın. Admin adresi `/admin/login`, kullanıcı adı `admin`, parola 3. adımda belirlediğiniz production parolasıdır.
6. Render'da web service → **Environment** bölümüne `APP_URL` değişkeni olarak tam `https://<render-servis-adı>.onrender.com` değerini ekleyin (sonunda `/` olmasın) ve **Save, rebuild, and deploy** seçin. Bu kanonik adres QR kodları, sitemap ve güvenli origin kontrolleri için kullanılır.

## Deploy sonrası

- Müşteri menüsünü ve `/admin/login` sayfasını gizli pencerede kontrol edin.
- Yönetici hesabıyla giriş yapın ve bir kategori/ürünün kaydedilip sayfa yenilendiğinde veritabanında kaldığını doğrulayın.
- Menüde gerçek ürün ve fiyatları ekleyin; örnek kategori kayıtları ürün/fiyat değildir.
- Render PostgreSQL yedekleme politikasını ayrıca etkinleştirip geri yükleme sürecini test edin.
- Özel depo, PostgreSQL parolası ve uygulama secrets değerlerini herkese açık paylaşmayın.

Bu yerel oturum Render hesabında servis oluşturamaz veya maliyetleri sizin yerinize onaylayamaz. Blueprint dosyası depoya gönderildikten sonra yukarıdaki Render Dashboard adımı gerekiyor.

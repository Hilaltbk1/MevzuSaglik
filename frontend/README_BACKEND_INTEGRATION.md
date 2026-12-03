# MevzuSağlık Frontend - Backend Entegrasyonu

## 📋 Genel Bakış

old_frontend'teki tüm backend entegrasyonu başarıyla yeni React frontend'e taşındı. Tasarım ana sayfanın modern, minimalist ve kurumsal tasarım diline uygun şekilde güncellendi.

## ✅ Tamamlanan Özellikler

### 🔐 Authentication (Kimlik Doğrulama)
- ✅ Login sayfası (kullanıcı adı + şifre)
- ✅ JWT token yönetimi
- ✅ Otomatik token refresh
- ✅ Protected routes (oturum kontrolü)
- ✅ Logout fonksiyonu

### 🎨 Tasarım
- ✅ Ana sayfa tasarım diline uygun login sayfası
- ✅ Framer Motion animasyonlar
- ✅ Responsive tasarım
- ✅ Marka renkleri ve tipografi
- ✅ Background effects (weave, blueprint, grain)

### 📡 API Entegrasyonu
- ✅ Axios instance yapılandırması
- ✅ Request/Response interceptors
- ✅ Error handling (401, 429, 403)
- ✅ Authentication headers (Bearer token + X-API-Key)

## 📁 Dosya Yapısı

```
frontend/
├── .env                          # Backend URL yapılandırması
├── .env.example                  # Örnek environment dosyası
├── src/
│   ├── lib/
│   │   └── api.js               # API client ve tüm API fonksiyonları
│   ├── contexts/
│   │   └── AuthContext.js       # Auth state management
│   ├── pages/
│   │   ├── Landing.js           # Ana sayfa
│   │   ├── Login.js             # Giriş sayfası ✨ YENİ
│   │   └── Chat.js              # Chat placeholder ✨ YENİ
│   ├── components/
│   │   └── landing/
│   │       └── Nav.jsx          # Navbar (login butonları güncellendi)
│   └── App.js                   # Routing (/, /login, /chat)
```

## 🔧 API Fonksiyonları

### `authAPI`
- `login(username, password)` - Kullanıcı girişi
- `logout()` - Kullanıcı çıkışı
- `getUserPlan()` - Kullanıcı planını getir

### `sessionAPI`
- `createSession(userName)` - Yeni session oluştur
- `getSessions()` - Kullanıcının tüm sessionlarını getir
- `getSessionHistory(sessionUuid)` - Session geçmişini getir

### `chatAPI`
- `sendMessage(message, userName, sessionUuid, userId)` - Mesaj gönder

### `documentAPI`
- `uploadDocuments(files)` - Belge yükle

## 🚀 Çalıştırma

### 1. Environment Dosyasını Ayarla
```bash
# .env dosyasını düzenle
REACT_APP_API_URL=http://localhost:8000
```

### 2. Bağımlılıkları Yükle
```bash
npm install --legacy-peer-deps
```

### 3. Development Server'ı Başlat
```bash
npm start
```

Frontend: http://localhost:3000

### 4. Backend'i Başlat (Ayrı Terminal)
```bash
cd ../backend
python -m uvicorn main:app --reload --port 8000
```

Backend: http://localhost:8000

## 🌐 Sayfalar

### Ana Sayfa (/)
- Modern landing page
- "Giriş Yap" butonu → `/login`
- "Ücretsiz Başla" butonu → `/login`

### Login Sayfası (/login)
- Kullanıcı adı + şifre girişi
- Başarılı giriş → `/chat`
- "Ana Sayfa" butonu (sol üst)
- Kayıt olma linki

### Chat Sayfası (/chat) 🔒 Protected
- Oturum açmadan erişilemez
- Kullanıcı bilgileri (ad, plan)
- Çıkış butonu
- Placeholder (geliştirilecek)

## 🎨 Tasarım Detayları

### Renk Paleti
- **Ink (Mürekkep):** `#0A0A0B` - Ana metin
- **Burgundy (Bordo):** `#7B1E2E` - Vurgu rengi
- **Burgundy Soft:** `#D08A97` - Açık vurgu
- **Paper (Kağıt):** `#F4F2EE` - Arka plan
- **Ivory (Fildişi):** `#F1F1F3` - İkincil arka plan

### Tipografi
- **Logo Font:** Cormorant Garamond (serif)
- **Display Font:** Cormorant Garamond
- **Body Font:** Schibsted Grotesk (sans-serif)
- **Mono Font:** JetBrains Mono

### Animasyonlar
- Framer Motion kullanılıyor
- Ease: `[0.16, 1, 0.3, 1]`
- Fade-in + slide-up effects

## 🔒 Güvenlik

### Token Yönetimi
- Access token: `localStorage`
- API key: `localStorage`
- Otomatik logout (401 hatası)
- Request interceptor (her istekte token ekler)

### Protected Routes
```jsx
<Route path="/chat" element={
  <ProtectedRoute>
    <Chat />
  </ProtectedRoute>
} />
```

## 📌 Sonraki Adımlar

### ✅ Chat Sayfası (TAMAMLANDI!)
- [x] Mesajlaşma arayüzü (old_frontend'teki gibi)
- [x] Session listesi (sidebar)
- [x] Yeni sohbet butonu
- [x] Mesaj geçmişi
- [x] Real-time mesajlaşma
- [x] Loading states
- [x] Error handling

### Belge Yönetimi (TAMAMLANDI!)
- [x] Belge yükleme UI (input file)
- [x] Plan kontrolü (free plan'da disabled)

### İyileştirmeler (Opsiyonel)
- [ ] Markdown rendering (mesaj formatı)
- [ ] Kaynak linkleri (backend'den gelen kaynaklar)
- [ ] Sesli mesaj
- [ ] Dark mode
- [ ] Mobile responsive sidebar

### Kullanıcı Profili
- [ ] Profil sayfası
- [ ] Plan bilgileri
- [ ] Kullanım istatistikleri
- [ ] Ayarlar

### Ödeme
- [ ] Billing/Pricing entegrasyonu
- [ ] Plan upgrade
- [ ] Ödeme geçmişi

## 🐛 Bilinen Sorunlar

- ✅ Peer dependency uyarıları (--legacy-peer-deps ile çözüldü)
- ✅ Webpack deprecation uyarıları (çalışmayı etkilemiyor)
- ⚠️ Chat sayfası henüz placeholder

## 📝 Notlar

- Backend URL production'da `https://mevzusaglik.com.tr` olmalı
- CORS ayarları backend'de yapılandırılmış
- Token expiry backend tarafından yönetiliyor
- Logout'ta backend'e istek gönderiliyor (token revoke)

## 🤝 Katkı

Yeni özellikler eklerken:
1. API fonksiyonlarını `src/lib/api.js`'e ekle
2. State yönetimi için Context kullan
3. Tasarım diline uygun component'ler yaz
4. Ana sayfa color scheme'ini koru

---

**Durum:** ✅ Backend entegrasyonu tamamlandı
**Tarih:** Aralık 2026
**Version:** 1.0.0

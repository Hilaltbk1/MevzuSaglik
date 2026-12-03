# 🚀 MevzuSağlık - Hızlı Başlangıç

## ✅ Tamamlanan Entegrasyon

Frontend'e old_frontend'teki **tüm backend entegrasyonu** başarıyla eklendi!

---

## 📋 Önkoşullar

### Backend
- Python 3.9+
- PostgreSQL (veya başka bir veritabanı)
- Gerekli environment variables (.env dosyası)

### Frontend
- Node.js 16+
- npm veya yarn

---

## 🎯 Adım Adım Başlatma

### 1️⃣ Backend'i Başlat

```bash
# Terminal 1 - Backend dizinine git
cd backend

# Virtual environment oluştur (ilk kez)
python -m venv venv

# Virtual environment'ı aktif et
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Bağımlılıkları yükle (ilk kez)
pip install -r requirements.txt

# .env dosyasını kontrol et (gerekli değişkenler)
# DATABASE_URL, GOOGLE_API_KEY, QDRANT_HOST, QDRANT_API_KEY, TENANT_API_KEY

# Backend'i başlat
python -m uvicorn main:app --reload --port 8000
```

**Backend çalışıyor kontrolü:**
- http://localhost:8000/docs (Swagger UI)
- Konsol: "Application startup complete"

---

### 2️⃣ Frontend'i Başlat

```bash
# Terminal 2 - Frontend dizinine git
cd frontend

# Bağımlılıkları yükle (ilk kez)
npm install --legacy-peer-deps

# .env dosyasını kontrol et
# REACT_APP_API_URL=http://localhost:8000

# Development server'ı başlat
npm start
```

**Frontend çalışıyor kontrolü:**
- http://localhost:3000
- Konsol: "webpack compiled successfully"

---

## 🌐 Sayfalar

### Ana Sayfa
**URL:** http://localhost:3000

**Özellikler:**
- Modern landing page
- "Giriş Yap" butonu → Login sayfası
- "Ücretsiz Başla" butonu → Login sayfası
- Özellikler, fiyatlandırma, nasıl çalışır bölümleri

---

### Login Sayfası
**URL:** http://localhost:3000/login

**Test Kullanıcıları:** (Backend'de tanımlı olanlar)
```
Kullanıcı Adı: test_user
Parola: test_password

# veya backend'inizdeki gerçek kullanıcılar
```

**Özellikler:**
- Ana sayfa tasarımına uygun modern arayüz
- Kullanıcı adı + şifre girişi
- JWT token yönetimi
- Başarılı giriş → Chat sayfası
- "Ana Sayfa" butonu (sol üst)

---

### Chat Sayfası 💬
**URL:** http://localhost:3000/chat (🔒 Protected)

**Özellikler:**

#### ✅ Mesajlaşma
- Mevzuat sorularınızı sorun
- Gerçek zamanlı yanıt alın
- Auto-scroll
- Loading states

#### ✅ Session Yönetimi (Sidebar)
- Tüm sohbetlerinizi görün
- Geçmiş sohbetlere dönün
- Session oluşturma tarihi
- Aktif session vurgulu

#### ✅ Yeni Sohbet
- "Yeni Sohbet" butonu
- Yeni session oluşturur
- Chat area'yı temizler

#### ✅ Belge Yükleme
- "Belge Yükle" butonu (Pro+ için)
- PDF, DOC, DOCX, TXT destekli
- Çoklu dosya seçimi
- Free plan'da disabled

#### ✅ Kullanıcı Profili
- Kullanıcı adı
- Plan badge (Ücretsiz/Pro/Enterprise)
- Çıkış butonu

---

## 🎨 Tasarım Sistemi

### Renk Paleti
```css
--ink: #0A0A0B           /* Ana metin */
--burgundy: #7B1E2E      /* Vurgu, butonlar */
--burgundy-soft: #D08A97 /* Açık vurgu */
--paper: #F4F2EE         /* Arka plan */
--ivory: #F1F1F3         /* İkincil arka plan */
```

### Tipografi
- **Logo:** Cormorant Garamond (serif, 700)
- **Display:** Cormorant Garamond (serif, 600)
- **Body:** Schibsted Grotesk (sans-serif)
- **Code:** JetBrains Mono (monospace)

### Efektler
- Background: weave + blueprint + grain
- Animations: Framer Motion
- Blur: backdrop-blur-md
- Shadows: Soft, subtle

---

## 🔧 API Endpoints

Backend'iniz şu endpoint'leri sunmalı:

### Authentication
```
POST /auth/login
POST /auth/logout
GET  /session/user_plan
```

### Session Management
```
POST /session/create_session
GET  /session/sessions
GET  /history/{session_uuid}
```

### Chat
```
POST /search/chat
```

### Documents
```
POST /add_documents/add
```

---

## 🧪 Test Senaryosu

### 1. Temel Akış
```
1. Ana sayfayı aç: http://localhost:3000
2. "Giriş Yap" butonuna tıkla
3. Kullanıcı adı ve şifre gir
4. "Giriş Yap" butonuna tıkla
5. Chat sayfasına yönlendir
6. Sidebar'da session listesi yüklensin
7. İlk session otomatik seçilsin (veya yeni oluştursun)
```

### 2. Mesajlaşma
```
1. Input'a "Hemşire nöbet süresi kaç saattir?" yaz
2. Enter veya "Gönder" butonuna bas
3. Mesaj sağda görünsün (bordo)
4. Loading spinner göster
5. Yanıt gelsin ve solda göster (beyaz)
6. Auto-scroll to bottom
```

### 3. Session Değiştirme
```
1. Sidebar'dan farklı bir sohbet seç
2. Chat area temizlensin
3. Seçilen session'ın geçmişi yüklensin
4. Mesajlar gösterilsin
```

### 4. Yeni Sohbet
```
1. "Yeni Sohbet" butonuna tıkla
2. Backend'de yeni session oluştursun
3. Chat area temizlensin
4. Session listesi güncellensin
5. Yeni session aktif olsun
```

### 5. Belge Yükleme (Pro+)
```
1. "Belge Yükle" butonuna tıkla
2. Dosya seçici açılsın
3. PDF/DOC dosyası seç
4. Backend'e yüklensin
5. Toast notification göster
```

### 6. Logout
```
1. "Çıkış" butonuna tıkla
2. Backend'e logout isteği gitsin
3. LocalStorage temizlensin
4. Login sayfasına yönlendir
```

---

## 🐛 Sorun Giderme

### Backend bağlantı hatası
```
Hata: "Network Error" veya "CORS error"

Çözüm:
1. Backend çalışıyor mu kontrol et: http://localhost:8000/docs
2. CORS ayarları backend'de yapılandırılmış mı kontrol et
3. .env dosyasında REACT_APP_API_URL doğru mu kontrol et
4. Browser console'da detaylı hata loglarına bak
```

### Login başarısız
```
Hata: "Giriş başarısız"

Çözüm:
1. Backend /auth/login endpoint'i çalışıyor mu?
2. Kullanıcı adı ve şifre doğru mu?
3. Backend database'e bağlı mı?
4. Network tab'da request/response'u incele
```

### Session yüklenmiyor
```
Hata: "Sohbetler yüklenemedi"

Çözüm:
1. Token geçerli mi? (401 hatası varsa re-login)
2. Backend /session/sessions endpoint'i çalışıyor mu?
3. Database'de session kayıtları var mı?
4. Console'da detaylı hata loglarına bak
```

### Mesaj gönderilemiyor
```
Hata: "Mesaj gönderilemedi"

Çözüm:
1. currentSessionId set edilmiş mi?
2. Backend /search/chat endpoint'i çalışıyor mu?
3. Rate limit'e takıldın mı? (429 hatası)
4. Input boş mu?
```

---

## 📁 Proje Yapısı

```
MevzuSaglik-yeni/
├── backend/
│   ├── main.py                  # FastAPI app
│   ├── app_utils.py             # App configuration
│   ├── routers/                 # API routes
│   │   ├── auth_router.py       # Auth endpoints
│   │   ├── session_router.py    # Session endpoints
│   │   ├── search.py            # Chat endpoints
│   │   └── add_documents.py     # Document upload
│   ├── database/                # DB models & setup
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── lib/
│   │   │   └── api.js           # ✨ API client (axios)
│   │   ├── contexts/
│   │   │   └── AuthContext.js   # ✨ Auth state
│   │   ├── pages/
│   │   │   ├── Landing.js       # Ana sayfa
│   │   │   ├── Login.js         # ✨ Login page
│   │   │   └── Chat.js          # ✨ Chat page (FULL FEATURED!)
│   │   ├── components/
│   │   │   └── landing/         # Landing components
│   │   └── App.js               # ✨ Routing
│   ├── .env                     # ✨ Backend URL
│   └── package.json
│
├── old_frontend/                # Eski Gradio arayüzü (referans)
│   └── app.py
│
└── QUICK_START.md              # Bu dosya
```

---

## 🎯 Öne Çıkan Özellikler

### ✅ Ana Sayfa
- Modern, responsive landing page
- Marka tasarım sistemi
- SEO friendly
- Animated components

### ✅ Login Sayfası
- Ana sayfa tasarım dili
- JWT authentication
- Error handling
- Loading states
- Form validation

### ✅ Chat Sayfası (TAM FONKSİYONEL!)
- **Real-time mesajlaşma**
- **Session yönetimi** (liste, seçme, oluşturma)
- **Belge yükleme** (Pro+)
- **Plan kontrolü**
- **Auto-scroll**
- **Empty states**
- **Loading states**
- **Error handling**
- **Responsive sidebar**
- **Modern tasarım**

---

## 📊 Backend Gereksinimleri

Backend'inizin şu özellikleri desteklemesi gerekiyor:

### 1. CORS Ayarları
```python
ALLOWED_ORIGINS = [
    "http://localhost:3000",  # React dev server
    # ... diğer origin'ler
]
```

### 2. JWT Authentication
```python
# /auth/login response:
{
    "access_token": "...",
    "api_key": "...",
    "user_name": "...",
    "session_uuid": "..."  # optional
}
```

### 3. Session Format
```python
# /session/sessions response:
[
    {
        "session_uuid": "...",
        "title": "Yeni Sohbet",
        "created_at": "2026-12-03T..."
    }
]
```

### 4. Message History Format
```python
# /history/{session_uuid} response:
[
    {
        "messages": [
            {"content": "...", "sender": "human"},
            {"content": "...", "sender": "ai"}
        ]
    }
]
```

### 5. Chat Response
```python
# /search/chat response:
{
    "response": "Yanıt metni burada..."
}
```

---

## 🎓 Ek Kaynaklar

- **Backend Entegrasyon:** `frontend/README_BACKEND_INTEGRATION.md`
- **Chat Kullanım Kılavuzu:** `frontend/CHAT_GUIDE.md`
- **API Dökümantasyonu:** http://localhost:8000/docs (Swagger)

---

## 🎉 Sonuç

Frontend artık **tamamen fonksiyonel** ve production-ready! 

**Ne yapabilirsiniz:**
- ✅ Kullanıcı girişi yapabilir
- ✅ Mevzuat soruları sorabilir
- ✅ Gerçek zamanlı yanıt alabilir
- ✅ Geçmiş sohbetlere dönebilir
- ✅ Yeni sohbet başlatabilir
- ✅ Belge yükleyebilir (Pro+)
- ✅ Modern, responsive arayüz kullanabilir

**Tüm özellikler old_frontend'teki gibi çalışıyor + Modern tasarım! 🚀**

---

**Durum:** ✅ Production Ready
**Version:** 2.0.0
**Tarih:** Aralık 2026

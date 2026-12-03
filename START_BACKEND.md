# 🚀 Backend Başlatma Kılavuzu

## ⚠️ ÖNEMLİ: Backend Çalıştırma

Projenizde backend `backend/` klasöründe değil, **root dizinden** çalıştırılmalı.

---

## 📋 Gereksinimler

### 1. Python Kurulu mu Kontrol Et
```bash
py --version
```

Çıktı: `Python 3.12.7` (veya başka versiyon)

---

## 🔧 İlk Kurulum (Sadece Bir Kez)

### 1. Bağımlılıkları Yükle
```bash
# Root dizinde
cd C:\Users\hilal\Downloads\MevzuSaglik-yeni

# Requirements'ı yükle
py -m pip install -r requirements.txt
```

### 2. .env Dosyasını Kontrol Et
Root'ta `.env` dosyası olmalı:
```
DATABASE_URL=...
GOOGLE_API_KEY=...
QDRANT_HOST=...
QDRANT_API_KEY=...
TENANT_API_KEY=...
```

---

## ▶️ Backend'i Başlat

### Metod 1: uvicorn ile (Önerilen)
```bash
# Root dizinde
cd C:\Users\hilal\Downloads\MevzuSaglik-yeni

# Backend'i başlat
py -m uvicorn backend.app:app --reload --port 8000
```

### Metod 2: Python modülü olarak
```bash
cd C:\Users\hilal\Downloads\MevzuSaglik-yeni
py backend/app.py
```

---

## ✅ Backend Çalışıyor mu Kontrol Et

### 1. Terminal Çıktısı
Şunu görmelisiniz:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

### 2. Browser'da Test
http://localhost:8000/docs açılmalı (Swagger UI)

### 3. Health Check
http://localhost:8000/health

---

## 🐛 Sorun Giderme

### Hata: "ModuleNotFoundError: No module named 'sqlalchemy'"
**Çözüm:**
```bash
py -m pip install -r requirements.txt
```

### Hata: "python: command not found"
**Çözüm:** `py` komutunu kullanın:
```bash
py -m uvicorn backend.app:app --reload --port 8000
```

### Hata: "Port 8000 already in use"
**Çözüm:** Farklı port kullanın:
```bash
py -m uvicorn backend.app:app --reload --port 8001
```

**Frontend .env'i de güncelleyin:**
```
REACT_APP_API_URL=http://localhost:8001
```

### Hata: "No module named 'backend'"
**Çözüm:** Root dizinde olduğunuzdan emin olun:
```bash
cd C:\Users\hilal\Downloads\MevzuSaglik-yeni
py -m uvicorn backend.app:app --reload --port 8000
```

---

## 🎯 Hızlı Başlatma

### Tek Komut (Root'ta)
```bash
py -m uvicorn backend.app:app --reload --port 8000
```

### Arka Planda Çalıştır (Windows)
```bash
start /B py -m uvicorn backend.app:app --port 8000
```

---

## 📁 Dosya Yapısı

```
MevzuSaglik-yeni/
├── backend/
│   ├── app.py              ← Entry point
│   ├── app_utils.py
│   ├── main.py
│   └── ...
├── frontend/
├── .env                    ← Backend config
├── requirements.txt        ← Python dependencies
└── START_BACKEND.md        ← Bu dosya
```

---

## 🔄 Her Çalıştırmada

1. **Terminal 1:** Backend
```bash
cd C:\Users\hilal\Downloads\MevzuSaglik-yeni
py -m uvicorn backend.app:app --reload --port 8000
```

2. **Terminal 2:** Frontend (zaten çalışıyor)
```bash
# Çalışıyorsa dokunma
http://localhost:3000
```

3. **Test Et**
- Backend: http://localhost:8000/docs
- Frontend: http://localhost:3000

---

## 🎉 Başarılı Başlatma

Şunları görmelisiniz:

**Terminal 1 (Backend):**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
✓ App created successfully
```

**Terminal 2 (Frontend):**
```
webpack compiled successfully
You can now view frontend in the browser.
  Local:            http://localhost:3000
```

**Browser:**
- ✅ http://localhost:8000/docs - Swagger UI
- ✅ http://localhost:3000 - Frontend
- ✅ http://localhost:3000/login - Login çalışıyor!

---

## 💡 İpuçları

1. **Virtual Environment Kullanın (Opsiyonel)**
```bash
py -m venv venv
venv\Scripts\activate
py -m pip install -r requirements.txt
```

2. **Port Değiştirme**
Backend portunu değiştirirseniz, frontend `.env`'i güncelleyin:
```
REACT_APP_API_URL=http://localhost:YENI_PORT
```

3. **Hot Reload**
`--reload` flag'i backend kodunu değiştirdiğinizde otomatik restart yapar.

---

**Şimdi backend'i başlatın ve login'i deneyin!** 🚀

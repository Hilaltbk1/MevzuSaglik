# 🤗 HuggingFace Deployment Kılavuzu

## 📦 Frontend için Yüklenecek Dosyalar

### ✅ YÜKLE (Git ile otomatik)

```
frontend/
├── public/               ✅ Tüm dosyalar
│   ├── index.html
│   ├── images/
│   └── logo.png
├── src/                  ✅ Tüm dosyalar
│   ├── components/
│   ├── pages/
│   ├── lib/
│   ├── contexts/
│   ├── hooks/
│   ├── constants/
│   ├── images/
│   ├── App.js
│   ├── App.css
│   ├── index.js
│   └── index.css
├── plugins/              ✅ Tüm dosyalar
├── package.json          ✅ MUTLAKA (dependencies)
├── .env.example          ✅ Şablon
├── .env.production       ✅ Production config
├── .gitignore            ✅ Ignore kuralları
├── jsconfig.json         ✅ Path aliases
├── craco.config.js       ✅ Build config
├── postcss.config.js     ✅ PostCSS
├── tailwind.config.js    ✅ TailwindCSS
├── tailwind-config.js    ✅
├── tailwind.jsx          ✅
└── components.json       ✅ shadcn/ui config
```

---

### ❌ YÜKLEME (Zaten .gitignore'da)

```
❌ node_modules/          # 500+ MB, Docker içinde yüklenecek
❌ build/                 # Docker içinde build edilecek
❌ .env                   # Gizli, GitHub'a gitmesin
❌ package-lock.json      # (Git'te var, otomatik gelir)
```

---

## 🐳 Docker Build Süreci

HuggingFace Docker içinde şunları yapacak:

```dockerfile
# 1. Node.js yükle
RUN apt-get install nodejs npm

# 2. package.json'dan dependencies yükle
RUN npm install --legacy-peer-deps

# 3. React'ı build et
RUN npm run build
# → frontend/build/ klasörü oluşur

# 4. Backend build'i serve eder
# FastAPI static files ile
```

---

## 📂 Yüklenecek Toplam Dosyalar

```
MevzuSaglik-yeni/
├── backend/              ✅ Tüm Python kodları
│   ├── routers/
│   ├── database/
│   ├── schemas/
│   ├── services/
│   └── ...
├── frontend/             ✅ Kaynak kodları (node_modules hariç)
│   ├── src/              ✅ ~100 dosya
│   ├── public/           ✅ ~10 dosya
│   └── package.json      ✅
├── Dockerfile            ✅ Docker build script
├── .dockerignore         ✅ Ignore kuralları
├── requirements.txt      ✅ Python dependencies
├── .env                  ⚠️  HF Settings'e eklenecek (dosya olarak değil)
└── README.md             ✅
```

---

## 🔢 Dosya Sayısı ve Boyutları

### Frontend (node_modules OLMADAN):

```
Toplam dosya: ~200 dosya
Toplam boyut: ~10-15 MB

✅ src/           ~5 MB (kod + resimler)
✅ public/        ~2 MB (assets)
✅ configs        ~100 KB (json, js)
```

### Frontend (node_modules İLE):

```
❌ node_modules/  ~500 MB
❌ 50,000+ dosya
❌ GİTHUB'A YÜKLEME!
```

---

## 🚀 HuggingFace'e Yükleme Yöntemi

### Yöntem 1: Git Push (Önerilen)

```bash
# Zaten feature branch'tesiniz
git add .
git commit -m "feat: add HF deployment configs"
git push origin feature/react-frontend-integration

# Sonra HF'de GitHub'ı bağla
```

**Avantaj:** 
- ✅ Otomatik sync
- ✅ .gitignore kuralları çalışır
- ✅ node_modules otomatik ignore

---

### Yöntem 2: HF'de Manuel Upload (Zahmetli)

Her dosyayı tek tek yükle... (ÖNERİLMEZ!)

---

## ⚙️ HuggingFace Space Settings

### SDK Değiştir:
```
SDK: Docker
App file: Dockerfile
```

### Environment Variables (Secrets):

```bash
# HF Settings → Variables and Secrets

DATABASE_URL=postgresql://...
GOOGLE_API_KEY=...
QDRANT_HOST=...
QDRANT_API_KEY=...
TENANT_API_KEY=...
ENVIRONMENT=production
```

---

## 📝 .env Dosyası İÇİN

`.env` dosyasını **GitHub'a yüklemeyin!**

HuggingFace'te:
1. Settings → Variables and Secrets
2. Her satırı ayrı ayrı ekle:
   - `DATABASE_URL` → değer
   - `GOOGLE_API_KEY` → değer
   - vb.

---

## ✅ Kontrol Listesi

Deployment'tan önce:

```
☐ .dockerignore var mı?
☐ .gitignore node_modules ignore ediyor mu?
☐ frontend/.env.production var mı?
☐ Dockerfile var mı? (sonraki adımda eklenecek)
☐ package.json dependencies güncel mi?
☐ backend/app.py static files serve ediyor mu? (eklenecek)
☐ CORS ayarları doğru mu?
☐ HF Space SDK: Docker seçili mi?
☐ Environment variables HF'de ayarlandı mı?
```

---

## 🎯 Özet

**YÜKLENMESİ GEREKEN:**
- ✅ Frontend kaynak kodları (~200 dosya, ~15 MB)
- ✅ Backend kodları
- ✅ Config dosyaları
- ✅ package.json

**YÜKLENMEMESI GEREKEN:**
- ❌ node_modules (Docker içinde yüklenecek)
- ❌ build (Docker içinde build edilecek)
- ❌ .env (HF Settings'e girilecek)

---

## 📊 Build Süresi Tahmini

```
HuggingFace Docker Build:
├── Python dependencies: ~2 dakika
├── Node.js install: ~1 dakika
├── npm install: ~3 dakika
├── npm build: ~2 dakika
└── Toplam: ~8-10 dakika
```

---

**Sonraki adım: Dockerfile oluşturma! Ready?** 🚀

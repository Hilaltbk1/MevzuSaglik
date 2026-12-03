# 💬 Chat Sayfası - Kullanım Kılavuzu

## 🎉 Tamamlanan Özellikler

Chat sayfası artık **tamamen fonksiyonel** ve old_frontend'teki tüm özellikleri modern tasarımla sunuyor!

---

## 📱 Arayüz Bölümleri

### 1. **Header (Üst Bar)**
```
┌─────────────────────────────────────────────────────┐
│ MevzuSağlık    ·  kullanıcı_adı   [Plan] [Çıkış]   │
└─────────────────────────────────────────────────────┘
```

**Özellikler:**
- Logo (sol)
- Kullanıcı adı
- Plan badge (Ücretsiz/Pro/Enterprise)
- Çıkış butonu

---

### 2. **Sidebar (Sol Panel)** - Desktop Only

```
┌──────────────────┐
│ [Yeni Sohbet]    │
│ [Belge Yükle]    │
│                  │
│ Sohbetleriniz:   │
│ ┌──────────────┐ │
│ │ 💬 Sohbet 1  │ │
│ │ 🕐 Tarih     │ │
│ └──────────────┘ │
│ ┌──────────────┐ │
│ │ 💬 Sohbet 2  │ │
│ └──────────────┘ │
└──────────────────┘
```

**Özellikler:**
- **Yeni Sohbet:** Yeni bir oturum başlatır
- **Belge Yükle:** PDF/DOC/TXT yükler (Pro+ için)
- **Session Listesi:** Geçmiş sohbetleri gösterir
- **Aktif Session:** Seçili oturum vurguludur

---

### 3. **Chat Area (Ana Alan)**

```
┌─────────────────────────────────────────────────┐
│                                                 │
│           [Kullanıcı Mesajı]                   →│
│                                                 │
│  ← [Asistan Yanıtı]                            │
│                                                 │
│           [Kullanıcı Mesajı]                   →│
│                                                 │
│  ← [Asistan Yanıtı]                            │
│                                                 │
└─────────────────────────────────────────────────┘
│ [Mesaj yazın...]                    [Gönder]   │
└─────────────────────────────────────────────────┘
```

**Özellikler:**
- Kullanıcı mesajları: Sağda, bordo arka plan
- Asistan yanıtları: Solda, beyaz arka plan
- Auto-scroll: Yeni mesajda otomatik kayma
- Empty state: İlk mesaj için hoş geldin ekranı

---

## 🎯 Kullanım Senaryoları

### 📝 1. İlk Giriş
```
1. Login sayfasından giriş yap
2. Chat sayfasına yönlendir
3. Otomatik olarak yeni session oluştur
4. Hoş geldin ekranı göster
```

### 💬 2. Mesaj Gönderme
```
1. Input alanına mesaj yaz
2. Enter veya "Gönder" butonuna tıkla
3. Mesaj optimistically ekle (hemen göster)
4. Backend'den yanıt gelince güncelle
5. Auto-scroll to bottom
```

**Örnek Sorular:**
- "Hemşire nöbet süresi kaç saattir?"
- "Sağlık çalışanlarının izin hakları nedir?"
- "İlaç ruhsatlandırma süreci nasıl işler?"

### 🔄 3. Session Değiştirme
```
1. Sidebar'dan farklı bir sohbet seç
2. Session geçmişini yükle
3. Chat area'yı güncelle
4. İnput aktif hale gel
```

### ➕ 4. Yeni Sohbet Başlatma
```
1. "Yeni Sohbet" butonuna tıkla
2. Backend'de yeni session oluştur
3. Chat area'yı temizle
4. Session listesini güncelle
5. Yeni session'ı aktif yap
```

### 📤 5. Belge Yükleme (Pro+ only)
```
1. "Belge Yükle" butonuna tıkla
2. Dosya seçici aç
3. PDF/DOC/TXT seç (çoklu destekli)
4. Backend'e gönder
5. Toast notification göster
```

**Free Plan:**
- Buton disabled
- "Pro plan gerekli" mesajı

---

## 🎨 Tasarım Detayları

### Renk Kullanımı
```css
Kullanıcı Mesajı:
- Background: #7B1E2E (burgundy)
- Text: white
- Border-radius: 24px

Asistan Mesajı:
- Background: white
- Text: #0A0A0B (ink)
- Border: 1px solid hairline
- Border-radius: 24px

Session Card (Aktif):
- Border: #7B1E2E
- Background: rgba(123, 30, 46, 0.05)

Session Card (Normal):
- Border: hairline
- Background: white
- Hover: border opacity artışı
```

### Animasyonlar
- **Message Appear:** Fade-in + slide-up (0.4s)
- **Loading Dots:** Spinner animation
- **Scroll:** Smooth scroll behavior
- **Button Hover:** Border color transition

---

## ⚙️ State Management

### Local States
```javascript
sessions          // Tüm session'lar
currentSessionId  // Aktif session UUID
messages          // Mevcut session'ın mesajları
inputMessage      // Input değeri
isLoading         // Session geçmişi yükleniyor
isSending         // Mesaj gönderiliyor
isLoadingSessions // Session listesi yükleniyor
```

### Message Format
```javascript
{
  user: "Kullanıcı mesajı",
  assistant: "Asistan yanıtı"
}
```

Backend'den gelen format:
```javascript
[
  { content: "...", sender: "human" },
  { content: "...", sender: "ai" }
]
```

---

## 🔄 Data Flow

### 1. Session Yükleme
```
Component Mount
    ↓
loadSessions()
    ↓
sessionAPI.getSessions()
    ↓
setSessions(data)
    ↓
Auto-select first session
    ↓
loadSessionHistory(sessionId)
```

### 2. Mesaj Gönderme
```
User types & submits
    ↓
handleSendMessage()
    ↓
Optimistic update (add user message)
    ↓
chatAPI.sendMessage()
    ↓
Update with assistant response
    ↓
scrollToBottom()
```

### 3. Session Değiştirme
```
User clicks session card
    ↓
setCurrentSessionId(newId)
    ↓
useEffect triggers
    ↓
loadSessionHistory(newId)
    ↓
formatMessages()
    ↓
setMessages()
```

---

## 🚨 Error Handling

### Network Errors
```javascript
catch (error) {
  if (error.response?.status === 429) {
    toast.error("Günlük limitinize ulaştınız")
  } else if (error.response?.status === 401) {
    // Auto-logout (interceptor handles this)
  } else {
    toast.error("Bir hata oluştu")
  }
}
```

### Loading States
- **isLoading:** Session geçmişi yüklenirken spinner
- **isSending:** Mesaj gönderilirken input disabled
- **isLoadingSessions:** Session listesi yüklenirken spinner

### Empty States
- **No Messages:** Hoş geldin ekranı + yönlendirme
- **No Sessions:** "Henüz sohbet yok" mesajı

---

## 📊 Backend Integration

### API Endpoints Kullanımı

**Session Management:**
```javascript
GET  /session/sessions           // Tüm session'ları getir
POST /session/create_session     // Yeni session oluştur
GET  /history/{session_uuid}     // Session geçmişini getir
```

**Chat:**
```javascript
POST /search/chat
Body: {
  message: "...",
  user_name: "...",
  session_uuid: "...",
  user_id: "..."
}
```

**Documents:**
```javascript
POST /add_documents/add
Content-Type: multipart/form-data
Files: [...files]
```

---

## 🔧 Customization

### Mesaj Stilini Değiştir
```jsx
// Chat.js içinde
<div className="max-w-[80%] rounded-2xl bg-[var(--burgundy)] px-5 py-3 text-white">
  <p className="text-[15px] leading-relaxed">{msg.user}</p>
</div>
```

### Sidebar Genişliğini Ayarla
```jsx
<motion.aside className="w-80 ...">
  // w-80 = 320px
  // w-64 = 256px
  // w-96 = 384px
</motion.aside>
```

### Animasyon Hızını Değiştir
```javascript
const EASE = [0.16, 1, 0.3, 1];
// veya
const EASE = [0.4, 0, 0.2, 1]; // Daha hızlı
```

---

## 🐛 Troubleshooting

### "Session yüklenemedi" hatası
```
Çözüm:
1. Backend çalışıyor mu kontrol et
2. Token'ın geçerli olduğunu doğrula
3. Console'da network tab'ı kontrol et
4. CORS ayarlarını kontrol et
```

### Mesajlar gözükmüyor
```
Çözüm:
1. currentSessionId set edilmiş mi kontrol et
2. loadSessionHistory çağrıldı mı kontrol et
3. messages state'inde veri var mı kontrol et
4. Console'da hata var mı kontrol et
```

### Belge yüklenmiyor
```
Çözüm:
1. Plan kontrolü: Pro+ olmalı
2. Dosya formatı: PDF/DOC/DOCX/TXT
3. Backend endpoint: /add_documents/add
4. multipart/form-data header'ı otomatik
```

---

## 📱 Responsive Davranış

### Desktop (≥768px)
- Sidebar görünür
- 2-column layout
- Hover effects aktif

### Mobile (<768px)
- Sidebar gizli
- Full-width chat
- Touch-friendly buttons
- TODO: Hamburger menu ekle

---

## ✅ Test Checklist

- [ ] Login sonrası chat sayfası açılıyor
- [ ] Session listesi yükleniyor
- [ ] İlk session otomatik seçiliyor
- [ ] Mesaj gönderebiliyorum
- [ ] Yanıt alabiliyorum
- [ ] Session değiştirebiliyorum
- [ ] Yeni sohbet başlatabiliyor um
- [ ] Belge yükleyebiliyorum (Pro+)
- [ ] Logout çalışıyor
- [ ] Loading states gösteriliyor
- [ ] Error handling çalışıyor
- [ ] Auto-scroll çalışıyor
- [ ] Empty states güzel görünüyor

---

## 🎓 Kod Örnekleri

### Custom Hook Oluşturma (Opsiyonel)
```javascript
// hooks/useChat.js
export function useChat(sessionId) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadHistory = async () => {
    setIsLoading(true);
    const data = await sessionAPI.getSessionHistory(sessionId);
    setMessages(formatMessages(data));
    setIsLoading(false);
  };

  useEffect(() => {
    if (sessionId) loadHistory();
  }, [sessionId]);

  return { messages, isLoading };
}
```

### Message Component (Opsiyonel)
```javascript
// components/Message.jsx
export function Message({ msg }) {
  return (
    <div className="space-y-4">
      {msg.user && (
        <div className="flex justify-end">
          <div className="max-w-[80%] rounded-2xl bg-[var(--burgundy)] px-5 py-3">
            <p className="text-white">{msg.user}</p>
          </div>
        </div>
      )}
      {msg.assistant && (
        <div className="flex justify-start">
          <div className="max-w-[80%] rounded-2xl border bg-white px-5 py-4">
            <p className="text-[var(--ink)]">{msg.assistant}</p>
          </div>
        </div>
      )}
    </div>
  );
}
```

---

## 🚀 Performans İpuçları

1. **Lazy Loading:** Çok uzun mesaj geçmişi için pagination ekle
2. **Debounce:** Input onChange'de debounce kullan
3. **Memoization:** useMemo ile formatMessages optimize et
4. **Virtual Scrolling:** 1000+ mesaj için react-window kullan

---

**Durum:** ✅ Fully Functional
**Version:** 2.0.0
**Son Güncelleme:** Aralık 2026

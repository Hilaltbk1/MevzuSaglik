import axios from "axios";

// ==================== BACKEND URL ====================
// Production ortamında aynı origin kullanılır.
// Development ortamında localhost:8000 kullanılır.
const API_URL =
  process.env.NODE_ENV === "production"
    ? ""
    : process.env.REACT_APP_API_URL || "http://localhost:8000";

// ==================== AXIOS INSTANCE ====================

const api = axios.create({
  baseURL: API_URL,
  timeout: 240000, // 240 saniye (4 dakika)
  headers: {
    "Content-Type": "application/json",
  },
});

// ==================== REQUEST INTERCEPTOR ====================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    const apiKey = localStorage.getItem("api_key");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (apiKey) {
      config.headers["X-API-Key"] = apiKey;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ==================== RESPONSE INTERCEPTOR ====================

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthCall = url.includes("/auth/login") || url.includes("/auth/2fa/login") || url.includes("/auth/register");
    // Login/register sirasinda gelen 401 oturumu silmez; gercek oturum bitiminde girise donus adresiyle yonlendir
    if (error.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("api_key");
      localStorage.removeItem("user_name");
      localStorage.removeItem("user_plan");
      const next = window.location.pathname + window.location.search + window.location.hash;
      const back = next && next !== "/login" ? ("?next=" + encodeURIComponent(next)) : "";
      if (!window.location.pathname.startsWith("/login")) window.location.href = "/login" + back;
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH API ====================

export const authAPI = {

  // Login
  login: async (username, password) => {
    const response = await api.post("/auth/login", {
      user_name: username,
      password: password,
    });

    return response.data;
  },

  // 2FA ikinci adim: sifre + kod (veya kurtarma kodu)
  login2FA: async (username, password, code) => {
    const response = await api.post("/auth/2fa/login", { user_name: username, password: password, code: code });
    return response.data;
  },

  // Register
  register: async (userData) => {
    const response = await api.post("/auth/register", userData);

    return response.data;
  },

  // Logout
  logout: async () => {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("api_key");
      localStorage.removeItem("user_name");
      localStorage.removeItem("user_plan");
    }
  },

  // Kullanıcı planını getir
  getUserPlan: async () => {
    const response = await api.get("/session/user_plan");

    return response.data?.plan || "free";
  },

  // Oturum/token dogrulama (yenilemede bozuk tokeni yakalamak icin)
  me: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },
};

// ==================== SESSION API ====================

export const sessionAPI = {

  // Yeni session oluştur
  createSession: async (userName) => {
    const response = await api.post("/session/create_session", {
      user_name: userName,
    });

    return response.data;
  },

  // Kullanıcının tüm sessionlarını getir
  getSessions: async () => {
    const response = await api.get("/session/sessions");

    return response.data;
  },

  // Session geçmişini getir
  getSessionHistory: async (sessionUuid) => {
    const response = await api.get(`/history/${sessionUuid}`);

    return response.data;
  },
};

// ==================== CHAT API ====================

export const chatAPI = {

  // Normal mesaj gönderme
  sendMessage: async (
    message,
    userName,
    sessionUuid,
    userId = "Anonymous"
  ) => {
    const response = await api.post("/search/chat", {
      message: message,
      user_name: userName,
      session_uuid: sessionUuid,
      user_id: userId,
    });

    return response.data;
  },

  // Streaming mesaj gönderme
  streamMessage: async (
    message,
    userName,
    sessionUuid,
    onChunk,
    onSources = () => {}
  ) => {

    const token = localStorage.getItem("access_token");
    const apiKey = localStorage.getItem("api_key");

    const response = await fetch(`${API_URL}/search/chat/stream`, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",

        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),

        ...(apiKey
          ? { "X-API-Key": apiKey }
          : {}),
      },

      body: JSON.stringify({
        message: message,
        user_name: userName,
        session_uuid: sessionUuid,
      }),
    });

    // Kota kontrolü
    if (response.status === 429) {
      const error = new Error("kota");
      error.status = 429;
      throw error;
    }

    // Sunucu hata kontrolü
    if (!response.ok) {
      const error = new Error("sunucu");
      error.status = response.status;
      throw error;
    }

    // Stream kontrolü
    if (!response.body) {
      throw new Error("Streaming desteklenmiyor.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let buffer = "";

    const processLine = (line) => {
      if (!line.trim()) return;

      let event;

      try {
        event = JSON.parse(line);
      } catch (error) {
        console.error("Stream JSON parse error:", error);
        return;
      }

      if (event.type === "chunk") {
        onChunk(event.text);
      }

      else if (event.type === "sources") {
        onSources(event.sources || []);
      }

      else if (event.type === "error") {
        const error = new Error(
          event.detail === "kota" ? "kota" : "sunucu"
        );

        throw error;
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");

        buffer = lines.pop() || "";

        for (const line of lines) {
          processLine(line);
        }
      }

      // Decoder içerisinde kalan son veriyi al
      buffer += decoder.decode();

      // Son satırı işle
      if (buffer.trim()) {
        processLine(buffer);
      }

    } catch (error) {
      await reader.cancel().catch(() => {});
      throw error;
    }
  },
};

// ==================== DOCUMENT API ====================

export const documentAPI = {

  // Belge yükleme
  uploadDocuments: async (files) => {
    const formData = new FormData();

    files.forEach((file) => {
      formData.append("files", file);
    });

    const response = await api.post(
      "/add_documents/add",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );

    return response.data;
  },
    // Kullanicinin kendi belgeleri
  getMyDocuments: async () => {
    const response = await api.get("/add_documents/my_documents");
    return response.data;
  },

  deleteMyDocument: async (docId) => {
    const response = await api.delete(`/add_documents/delete/${docId}`);
    return response.data;
  },

  // Yukleme sonucunu sorgula (duplicate mesaji burada)
 // Yukleme sonucunu sorgula (duplicate mesaji burada)

  getUploadStatus: async (taskId) => {

    const response = await api.get(`/add_documents/status/${taskId}`);

    return response.data;

  },

  // Kaynak PDF'i JWT ile cekip yeni sekmede acar
  // (<a href> linki Authorization tasimadigi icin fetch + blob yontemi sart)
  openPdf: async (urlPath) => {
    const token = localStorage.getItem("access_token");
    const apiKey = localStorage.getItem("api_key");
    const res = await fetch(`${API_URL}${urlPath}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(apiKey ? { "X-API-Key": apiKey } : {}),
      },
    });
    if (!res.ok) {
      let detail = "PDF açılamadı";
      try {
        const j = await res.json();
        if (j?.detail) detail = j.detail;
      } catch {}
      throw new Error(detail);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
};

// ==================== BILLING API ====================

export const billingAPI = {
  // Stripe checkout session olustur, checkout_url doner
  createCheckout: async (plan) => {
    const response = await api.post(`/billing/checkout?plan=${plan}`);
    return response.data;
  },
};
// ==================== DEFAULT EXPORT ====================

export default api;
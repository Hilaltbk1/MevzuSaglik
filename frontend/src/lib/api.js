import axios from "axios";

// Backend URL
// Backend URL - production'da ayni origin (backend build'i kendisi serve ediyor)
const API_URL = process.env.NODE_ENV === "production"
  ? ""
  : (process.env.REACT_APP_API_URL || "http://localhost:8000");
// Axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 240000, // 120 saniye timeout (chat için uzun olabilir)
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - Her istekte token ekle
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

// Response interceptor - Hata yönetimi
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token geçersiz, oturumu temizle
      localStorage.removeItem("access_token");
      localStorage.removeItem("api_key");
      localStorage.removeItem("user_name");
      window.location.href = "/login";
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
  register: async (userData) => {
  const res = await api.post("/auth/register", userData);
  return res.data;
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

  // Kullanıcı planını al
  getUserPlan: async () => {
    const response = await api.get("/session/user_plan");
    return response.data?.plan || "free";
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
  // Mesaj gönder
  sendMessage: async (message, userName, sessionUuid, userId = "Anonymous") => {
    const response = await api.post("/search/chat", {
      message: message,
      user_name: userName,
      session_uuid: sessionUuid,
      user_id: userId,
    });
    return response.data;
  },
    // sendMessage'in virgulunden sonra, ayni obje icine ekle:
  streamMessage: async (message, userName, sessionUuid, onChunk) => {
    const token = localStorage.getItem("access_token");
    const apiKey = localStorage.getItem("api_key");

const response = await fetch(`${API_URL}/search/chat/stream`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(apiKey ? { "X-API-Key": apiKey } : {}),
  },
  body: JSON.stringify({
    message: message,
    user_name: userName,
    session_uuid: sessionUuid,
  }),
});

if (response.status === 429) {
  const err = new Error("kota");
  err.status = 429;
  throw err;
}
if (!response.ok) {
  const err = new Error("sunucu");
  err.status = response.status;
  throw err;
}

const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = "";

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split("\n");
  buffer = lines.pop();

  for (const line of lines) {
    if (!line.trim()) continue;
    let evt;
    try { evt = JSON.parse(line); } catch (e) { continue; }
    if (evt.type === "chunk") {
      onChunk(evt.text);
    } else if (evt.type === "error") {
      throw new Error(evt.detail === "kota" ? "kota" : "sunucu");
    }
  }
}

  },
};

// ==================== DOCUMENT API ====================

export const documentAPI = {
  // Belge yükle
  uploadDocuments: async (files) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });

    const response = await api.post("/add_documents/add", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },
};

export default api;

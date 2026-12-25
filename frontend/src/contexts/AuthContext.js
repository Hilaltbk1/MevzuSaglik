import React, { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from "@/lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sayfa yüklendiğinde localStorage'dan kullanıcı bilgilerini al
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const userName = localStorage.getItem("user_name");
    const userPlan = localStorage.getItem("user_plan");
    const userRole = localStorage.getItem("user_role");

    if (token && userName) {
      // Once yereldeki bilgiyi goster, sonra tokeni gercekten dogrula;
      // bozuk/eski token yarim oturum birakir, o yuzden hata durumunda temizle.
      setUser({
        userName: userName,
        plan: userPlan || "free",
        role: userRole || "user",
      });
      authAPI.me().then((me) => {
        if (!me) return;
        setUser({ userName: me.username || userName, plan: userPlan || "free", role: me.role || userRole || "user" });
      }).catch(() => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("api_key");
        localStorage.removeItem("user_name");
        localStorage.removeItem("user_plan");
        setUser(null);
      });
    }
    setLoading(false);
  }, []);

  // Login fonksiyonu
  const login = async (username, password, code) => {
    try {
      // 2FA adımı: kod varsa /auth/2fa/login, yoksa normal giris. Backend 2fa_required donerse token yazmadan geri don.
      const data = code ? await authAPI.login2FA(username, password, code) : await authAPI.login(username, password);
      if (data?.["2fa_required"]) {
        return { success: false, needs2FA: true, data };
      }
      // Token ve bilgileri kaydet
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("api_key", data.api_key || "");
      localStorage.setItem("user_name", data.user_name || username);
      if (data.role) localStorage.setItem("user_role", data.role);

      // Kullanıcı planını al
      let plan = "free";
      try {
        plan = await authAPI.getUserPlan();
        localStorage.setItem("user_plan", plan);
      } catch (error) {
        console.error("Plan alınamadı:", error);
      }

      // State'i güncelle
      setUser({
        userName: data.user_name || username,
        plan: plan,
        role: data.role || "user",
        sessionUuid: data.session_uuid,
      });

      return { success: true, data };
    } catch (error) {
      console.error("Login error:", error);
      return {
        success: false,
        error: error.response?.data?.detail || "Giriş başarısız. Lütfen tekrar deneyin.",
      };
    }
  };

  // Logout fonksiyonu
  const logout = async () => {
    await authAPI.logout();
    setUser(null);
  };

  // Plan güncelleme (ödeme sonrası kullanılabilir)
  const updatePlan = async () => {
    try {
      const plan = await authAPI.getUserPlan();
      localStorage.setItem("user_plan", plan);
      setUser((prev) => ({ ...prev, plan }));
      return plan;
    } catch (error) {
      console.error("Plan güncellenemedi:", error);
      return user?.plan || "free";
    }
  };

  const value = {
    user,
    loading,
    login,
    logout,
    updatePlan,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
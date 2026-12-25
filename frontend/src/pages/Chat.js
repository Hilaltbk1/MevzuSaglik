import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  LogOut,
  MessageSquare,
  Plus,
  Send,
  Upload,
  Loader2,
  Check,
  ChevronDown,
  Shield,
  Clock,
  FileText,
  PanelLeft,
  PanelLeftClose,
  X
} from "lucide-react";
import { toast } from "sonner";
import { sessionAPI, chatAPI, documentAPI, billingAPI } from "@/lib/api";
const EASE = [0.16, 1, 0.3, 1];

const CHAT_STYLE = `
.chat-progress { width: 70%; animation: chatfill 3.2s cubic-bezier(.22,1,.36,1) infinite alternate; }
@keyframes chatfill { from { width: 12%; } to { width: 78%; } }
`;

export function Chat() {
  const { user, logout, updatePlan } = useAuth();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const gonderimAktifRef = useRef(false);

  // States
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(() => {
    try { return null; } catch { return null; }
  });
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [beklemeSn, setBeklemeSn] = useState(0);
  const [kullaniciMenuOpen, setKullaniciMenuOpen] = useState(false);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [showMyDocs, setShowMyDocs] = useState(false);
  const [myDocs, setMyDocs] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const saved = localStorage.getItem("mevzusahlik_sidebar");
    if (saved === "closed") return false;
    if (saved === "open") return true;
    return window.innerWidth >= 768;
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  useEffect(() => {
    if (!isSending) { setBeklemeSn(0); return; }
    const t = setInterval(() => setBeklemeSn((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [isSending]);
  useEffect(() => {
    localStorage.setItem("mevzusahlik_sidebar", sidebarOpen ? "open" : "closed");
  }, [sidebarOpen]);
  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load sessions on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {

    const params = new URLSearchParams(window.location.search);

    const payment = params.get("payment");

    if (!payment) return;

    if (payment === "success") {

      toast.success("Ödemeniz alındı! Pro plana hoş geldiniz.");

      updatePlan();

    } else if (payment === "cancel") {

      toast.info("Ödeme iptal edildi");

    }
    // Parametreyi temizle - yenilemede tekrar mesaj cikmasin
    window.history.replaceState({}, "", window.location.pathname);

  }, []);
  // Load session history when session changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (currentSessionId) {
      loadSessionHistory(currentSessionId);
    }
  }, [currentSessionId]);

  // Load all sessions
  const loadSessions = async () => {
    setIsLoadingSessions(true);
    try {
      const data = await sessionAPI.getSessions();
      setSessions(data || []);

      // Liste yuklenir ama hicbir sohbet otomatik acilmaz
      if (data && data.length > 0) {
    try { return null; } catch { return null; }
      } else {
        await handleNewSession();
      }
    } catch (error) {
      console.error("Sessions yüklenemedi:", error);
      toast.error("Sohbetler yüklenemedi");
    } finally {
      setIsLoadingSessions(false);
    }
  };

  // Load session history
  const loadSessionHistory = async (sessionId) => {
    if (gonderimAktifRef.current) return; // mesaj gonderilirken gecmis yukleyip ekrani bosaltma
    setIsLoading(true);
    try {
      const data = await sessionAPI.getSessionHistory(sessionId);

      if (data && data.length > 0 && data[0].messages) {
        const formatted = formatMessages(data[0].messages);
        setMessages(formatted);
      } else {
        // Yeni/bos sohbette mevcut ekrani koru
      }
    } catch (error) {
      console.error("Geçmiş yüklenemedi:", error);
      setMessages([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Format messages from backend
  const formatMessages = (backendMessages) => {
    const formatted = [];
    let tempUser = null;

    backendMessages.forEach((msg) => {
      const content = msg.content || "";
      const sender = msg.sender || "human";

      if (sender === "human") {
        tempUser = content;
      } else {
        formatted.push({
          user: tempUser,
          assistant: content,
          sources: [],
        });
        tempUser = null;
      }
    });

    // If there's a dangling user message
    if (tempUser) {
           formatted.push({
        user: tempUser,
        assistant: null,
        sources: [],
      });
    }

    return formatted;
  };

  // Create new session
  const handleNewSession = async () => {
    try {
      const data = await sessionAPI.createSession(user?.userName);
      const newSessionId = data.session_uuid;

      setCurrentSessionId(newSessionId);
      try { localStorage.setItem("mevzusahlik_acik_sohbet", newSessionId); } catch {}
        setMessages([]);

      // Reload sessions list (don't auto-select, keep current)
      const updatedSessions = await sessionAPI.getSessions();
      setSessions(updatedSessions || []);
      setMobileSidebarOpen(false);

      toast.success("Yeni sohbet başlatıldı");
    } catch (error) {
      console.error("Yeni session oluşturulamadı:", error);
      toast.error("Yeni sohbet başlatılamadı");
    }
  };

   // Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!inputMessage.trim()) return;
    let aktifSessionId = currentSessionId;
    if (!currentSessionId) {
      try {
        const yeni = await sessionAPI.createSession(user?.userName);
        aktifSessionId = yeni.session_uuid;
        setCurrentSessionId(yeni.session_uuid);
        try { localStorage.setItem("mevzusahlik_acik_sohbet", yeni.session_uuid); } catch {}
        const guncel = await sessionAPI.getSessions();
        setSessions(guncel || []);
      } catch (err) {
        console.error("Sohbet olusturulamadi:", err);
        toast.error("Sohbet baslatilamadi");
        return;
      }
    }

    gonderimAktifRef.current = true;
    const userMessage = inputMessage.trim();
    setInputMessage("");
    setIsSending(true);

    // Optimistic ekleme (assistant: "" -> ilk parca gelene kadar spinner gorunur)
    setMessages((prev) => [...prev, { user: userMessage, assistant: "", sources: [] }]);
    try {
      await chatAPI.streamMessage(
        userMessage,
        user?.userName,
        aktifSessionId,
        (text) => {
          // Her parca geldiginde son mesaja ekle
          setMessages((prev) => {
            const newMessages = [...prev];
            const last = newMessages[newMessages.length - 1];
            newMessages[newMessages.length - 1] = {
              ...last,
              assistant: (last.assistant || "") + text,
            };
            return newMessages;
          });
        },
        (sources) => {
          // Kaynaklar cevaptan once gelir, son mesaja isle
          setMessages((prev) => {
            const newMessages = [...prev];
            const last = newMessages[newMessages.length - 1];
            newMessages[newMessages.length - 1] = { ...last, sources: sources };
            return newMessages;
          });
        }
      );
    } catch (error) {
      console.error("Mesaj gönderilemedi:", error);

      setMessages((prev) => {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1].assistant =
          error.message === "kota"
            ? "⚠️ Kota sınırına ulaşıldı. Lütfen 1 dakika bekleyip tekrar deneyin."
            : "❌ Bir hata oluştu. Lütfen tekrar deneyin.";
        return newMessages;
      });

      if (error.status === 429 || error.message === "kota") {
        toast.error("Günlük limitinize ulaştınız");
      } else {
        toast.error("Mesaj gönderilemedi");
      }
    } finally {
      setIsSending(false);
      gonderimAktifRef.current = false;
    }

  };

  // Handle file upload
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    if (user?.plan === "free") {
      toast.error("Ücretsiz planda belge yükleyemezsiniz. Pro plana yükseltin.");
      return;
    }

    toast.loading("Belgeler yükleniyor...", { id: "upload" });

    try {
      const response = await documentAPI.uploadDocuments(files);

      if (response.task_id) {
        // Arka plan islemesi bitince sonucu bildir (duplicate dahil)
        const poll = setInterval(async () => {
          try {
            const st = await documentAPI.getUploadStatus(response.task_id);
            if (st?.status && st.status !== "processing") {
              clearInterval(poll);
              const msg = st.message || "İşlem tamamlandı";
              if (msg.includes("zaten mevcut") || msg.includes("Atlanan")) {
                toast.warning(msg, { id: "upload", duration: 10000 });
              } else {
                toast.success(msg, { id: "upload", duration: 8000 });
              }
            }
          } catch {
            clearInterval(poll);
          }
        }, 3000);
      } else {
        toast.success(response.message || "Belgeler başarıyla yüklendi", { id: "upload" });
      }
    } catch (error) {
      console.error("Belge yüklenemedi:", error);

      if (error.response?.status === 403) {
        toast.error("Belge yükleme yetkiniz yok", { id: "upload" });
      } else {
        toast.error("Belgeler yüklenemedi", { id: "upload" });
      }
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };
  // Belgelerim
  const loadMyDocs = async () => {
    setIsLoadingDocs(true);
    try {
      const data = await documentAPI.getMyDocuments();
      setMyDocs(data || []);
    } catch (error) {
      toast.error("Belgeler yüklenemedi");
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const handleDeleteMyDoc = async (docId) => {
    if (!window.confirm("Bu belgeyi silmek istediğine emin misin? Artık soru sorulamaz hale gelir.")) return;
    try {
      await documentAPI.deleteMyDocument(docId);
      toast.success("Belge silindi");
      loadMyDocs();
    } catch (error) {
      toast.error("Silme başarısız");
    }
  };

    // Pro'ya yukselt -> Stripe checkout'a yonlendir
  const handleUpgrade = async () => {
    try {
      const data = await billingAPI.createCheckout("pro");
      if (data?.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        toast.error("Ödeme sayfası açılamadı");
      }
    } catch (error) {
      console.error("Checkout hatası:", error);
      toast.error("Ödeme sayfası açılamadı");
    }
  };
  // Handle logout
  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  // Get plan badge
  const getPlanBadge = (plan) => {
    const badges = {
      free: { label: "Ücretsiz", color: "text-[#4C4C54] bg-[#F1F1F3]" },
      pro: { label: "Pro", color: "text-[#7B1E2E] bg-[#D08A97]/30" },
      enterprise: { label: "Enterprise", color: "text-[#0A0A0B] bg-[#D4AF37]/30" },
    };
    return badges[plan] || badges.free;
  };

  const badge = getPlanBadge(user?.plan);

  return (
    <div className="relative h-screen overflow-hidden bg-[var(--paper)]">
      <style>{CHAT_STYLE}</style>
      {/* Background layers */}
      <div className="weave" aria-hidden="true" />
      <div className="blueprint" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="relative z-10 border-b border-[var(--hairline)] bg-white/70 backdrop-blur-md"
      >
        <div className="mx-auto max-w-full px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.innerWidth < 768) {
                    setMobileSidebarOpen((open) => !open);
                  } else {
                    setSidebarOpen((open) => !open);
                  }
                }}
                className="hidden md:flex rounded-full border border-[var(--hairline)] bg-white p-2 text-[var(--ink)] transition-all hover:border-[var(--burgundy)] hover:text-[var(--burgundy)]"
                aria-label="Sohbet sütununu aç kapat"
                title="Sohbet sütununu gizle / göster"
              >
                {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
              </button>
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="md:hidden rounded-full border border-[var(--hairline)] bg-white p-2 text-[var(--ink)] transition-all hover:border-[var(--burgundy)] hover:text-[var(--burgundy)]"
                aria-label="Sohbet listesini aç"
                title="Sohbet listesini aç"
              >
                <PanelLeft size={18} />
              </button>
              <h1 className="font-logo text-2xl text-[var(--ink)]">
                Mevzu<span className="gold-text">Sağlık</span>
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.color}`}>
                {badge.label}
              </span>
              <div className="relative">
                <button
                  onClick={() => setKullaniciMenuOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-white py-1.5 pl-1.5 pr-3 text-sm font-medium text-[var(--ink)] shadow-sm transition-all hover:border-[var(--burgundy)] hover:text-[var(--burgundy)]"
                  aria-label="Kullanıcı menüsü"
                  title={user?.userName}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--burgundy)] text-sm font-bold text-white">
                    {(user?.userName || "?").charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[160px] truncate font-semibold sm:inline">
                    {user?.userName}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${kullaniciMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence>
                  {kullaniciMenuOpen && (
                    <>
                      <button
                        onClick={() => setKullaniciMenuOpen(false)}
                        className="fixed inset-0 z-40 cursor-default"
                        aria-label="Kullanıcı menüsünü kapat"
                      />
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: EASE }}
                        className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-[var(--hairline)] bg-white p-1.5 shadow-lg"
                      >
                        <div className="px-3 py-2">
                          <p className="truncate text-sm font-semibold text-[var(--ink)]">
                            {user?.userName}
                          </p>
                          <p className="text-xs text-[#6C6C74]">{badge.label} plan</p>
                        </div>
                        <div className="my-1 h-px bg-[var(--hairline)]" />
                        {(user?.role === "admin" || user?.isAdmin || user?.is_admin) && (
                          <button
                            onClick={() => {
                              setKullaniciMenuOpen(false);
                              navigate("/admin?tab=documents");
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--burgundy)]/10 hover:text-[var(--burgundy)]"
                          >
                            <Shield size={16} />
                            Admin Paneli
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setKullaniciMenuOpen(false);
                            handleLogout();
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--burgundy)]/10 hover:text-[var(--burgundy)]"
                        >
                          <LogOut size={16} />
                          Çıkış Yap
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Layout */}
      <div className="relative z-[2] flex h-[calc(100vh-73px)]">
        {/* Sidebar - Sessions */}
        <motion.aside
          initial={false}
          animate={{ width: sidebarOpen ? 320 : 0, opacity: sidebarOpen ? 1 : 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="hidden md:flex flex-col overflow-hidden border-r border-[var(--hairline)] bg-white/50 backdrop-blur-sm"
        >
          <div className="flex w-80 flex-col h-full">
          <div className="p-4">
            <button
              onClick={handleNewSession}
              className="btn-navy w-full group flex items-center justify-center gap-2"
            >
              <Plus size={16} />
              Yeni Sohbet
            </button>
          </div>

          {/* Upload Button */}
          <div className="px-4 pb-4">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileUpload}
              className="hidden"
              accept=".pdf,.doc,.docx,.txt"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={user?.plan === "free"}
              className="btn-ghost w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload size={16} />
              Belge Yükle
            </button>
            {user?.plan === "free" && (
              <button
                onClick={handleUpgrade}
                className="btn-navy mt-2 w-full justify-center text-sm"
              >
                Pro'ya Yükselt
              </button>
            )}
          </div>

          {/* Belgelerim */}
          <div className="px-4 pb-4">
            <button
              onClick={() => { setMobileSidebarOpen(false); setShowMyDocs(true); loadMyDocs(); }}
              className="btn-ghost w-full flex items-center justify-center gap-2"
            >
              <FileText size={16} />
              Belgelerim
            </button>
          </div>

          {/* Sessions List */}
          <div className="flex-1 overflow-y-auto px-4">
            <h3 className="mb-3 text-sm font-semibold text-[#4C4C54]">
              Sohbetleriniz
            </h3>
            {isLoadingSessions ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 size={20} className="animate-spin text-[var(--burgundy)]" />
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-sm text-[#6C6C74] text-center py-4">
                Henüz sohbet yok
              </p>
            ) : (
              <div className="space-y-2">
                {sessions.map((session) => (
                  <button
                    key={session.session_uuid}
                    onClick={() => { setCurrentSessionId(session.session_uuid); setMobileSidebarOpen(false); try { localStorage.setItem("mevzusahlik_acik_sohbet", session.session_uuid); } catch {} }}
                    className={`w-full rounded-lg border p-3 text-left transition-all ${
                      currentSessionId === session.session_uuid
                        ? "border-[var(--burgundy)] bg-[var(--burgundy)]/10"
                        : "border-[var(--hairline)] bg-[#F4F2EE] hover:border-[var(--burgundy)]/30"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <MessageSquare size={16} className="mt-0.5 shrink-0 text-[var(--burgundy)]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--ink)]">
                          {session.title || "Yeni Sohbet"}
                        </p>
                        {session.created_at && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-[#6C6C74]">
                            <Clock size={12} />
                            {new Date(session.created_at).toLocaleDateString("tr-TR")}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          </div>
        </motion.aside>

        {/* Mobile sidebar drawer */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <>
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileSidebarOpen(false)}
                className="fixed inset-0 z-40 bg-black/40 md:hidden"
                aria-label="Sohbet listesini kapat"
              />
              <motion.aside
                initial={{ x: -320 }}
                animate={{ x: 0 }}
                exit={{ x: -320 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col border-r border-[var(--hairline)] bg-white md:hidden"
              >
                <div className="flex items-center justify-between px-4 pt-4">
                  <button
                    onClick={() => setMobileSidebarOpen(false)}
                    className="rounded-full border border-[var(--hairline)] bg-white p-1.5 text-[var(--ink)] transition-all hover:border-[var(--burgundy)] hover:text-[var(--burgundy)]"
                    aria-label="Sohbet listesini kapat"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="p-4">
                  <button
                    onClick={() => { handleNewSession(); setMobileSidebarOpen(false); }}
                    className="btn-navy w-full group flex items-center justify-center gap-2"
                  >
                    <Plus size={16} />
                    Yeni Sohbet
                  </button>
                </div>
                <div className="px-4 pb-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt"
                  />
                  <button
                    onClick={() => { fileInputRef.current?.click(); setMobileSidebarOpen(false); }}
                    disabled={user?.plan === "free"}
                    className="btn-ghost w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Upload size={16} />
                    Belge Yükle
                  </button>
                  {user?.plan === "free" && (
                    <button
                      onClick={handleUpgrade}
                      className="btn-navy mt-2 w-full justify-center text-sm"
                    >
                      Pro'ya Yükselt
                    </button>
                  )}
                </div>
                <div className="px-4 pb-4">
                  <button
                    onClick={() => { setMobileSidebarOpen(false); setShowMyDocs(true); loadMyDocs(); }}
                    className="btn-ghost w-full flex items-center justify-center gap-2"
                  >
                    <FileText size={16} />
                    Belgelerim
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-4">
                  <h3 className="mb-3 text-sm font-semibold text-[#4C4C54]">
                    Sohbetleriniz
                  </h3>
                  {isLoadingSessions ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 size={20} className="animate-spin text-[var(--burgundy)]" />
                    </div>
                  ) : sessions.length === 0 ? (
                    <p className="text-sm text-[#6C6C74] text-center py-4">
                      Henüz sohbet yok
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {sessions.map((session) => (
                        <button
                          key={session.session_uuid}
                    onClick={() => { setCurrentSessionId(session.session_uuid); setMobileSidebarOpen(false); try { localStorage.setItem("mevzusahlik_acik_sohbet", session.session_uuid); } catch {} }}
                          className={`w-full rounded-lg border p-3 text-left transition-all ${
                            currentSessionId === session.session_uuid
                              ? "border-[var(--burgundy)] bg-[var(--burgundy)]/10"
                              : "border-[var(--hairline)] bg-[#F4F2EE] hover:border-[var(--burgundy)]/30"
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <MessageSquare size={16} className="mt-0.5 shrink-0 text-[var(--burgundy)]" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-[var(--ink)]">
                                {session.title || "Yeni Sohbet"}
                              </p>
                              {session.created_at && (
                                <p className="mt-1 flex items-center gap-1 text-xs text-[#6C6C74]">
                                  <Clock size={12} />
                                  {new Date(session.created_at).toLocaleDateString("tr-TR")}
                                </p>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Chat Area */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {isLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 size={32} className="animate-spin text-[var(--burgundy)]" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-4 rounded-full bg-[var(--burgundy)]/10 p-4">
                  <MessageSquare size={32} className="text-[var(--burgundy)]" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-[var(--ink)] mb-2">
                  Mevzuat sorunuzu sorun
                </h2>
                <p className="text-[#4C4C54] max-w-md">
                  Sağlık mevzuatı hakkında merak ettiklerinizi yazın,
                  kaynaklarıyla birlikte yanıt alın.
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-4xl space-y-6">
                <AnimatePresence>
                  {messages.map((msg, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.4, ease: EASE }}
                      className="space-y-4"
                    >
                      {/* User Message */}
                      {msg.user && (
                        <div className="flex justify-end">
                          <div className="max-w-[80%] rounded-2xl bg-[var(--burgundy)] px-5 py-3 text-white">
                            <p className="text-[15px] leading-relaxed">{msg.user}</p>
                          </div>
                        </div>
                      )}
                      {msg.assistant ? (
                        <div className="flex justify-start">
                          <div className="max-w-[80%] rounded-2xl border border-[var(--hairline)] bg-white px-5 py-4 shadow-sm">
                            <div className="chat-markdown text-[15px] leading-relaxed text-[var(--ink)]">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {msg.assistant}
                              </ReactMarkdown>
                            </div>
                            {msg.sources && msg.sources.length > 0 && (
                              <div className="mt-4 border-t border-[var(--hairline)] pt-4">
                                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--burgundy)]">
                                  Kaynaklar
                                </p>
                                <ul className="space-y-2">
                                  {msg.sources.map((s, i) => (
                                    <li key={i}>
                                      {s.url ? (
                                        <a
                                          href={s.url}
                                          onClick={async (e) => {
                                            e.preventDefault();
                                            try {
                                              await documentAPI.openPdf(s.url);
                                            } catch (err) {
                                              toast.error(err.message || "PDF açılamadı");
                                            }
                                          }}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center justify-between gap-3 rounded-lg border border-[var(--hairline)] bg-[#F4F2EE] px-3 py-2 text-[13px] transition-colors hover:border-[var(--burgundy)]/40 hover:text-[var(--burgundy)] cursor-pointer"
                                        >
                                          <span className="truncate text-[var(--ink)]">{s.title}</span>
                                          {s.article && !s.title.includes(s.article) ? (
                                            <span className="shrink-0 font-semibold text-[var(--burgundy)]">{s.article}</span>
                                          ) : null}
                                        </a>
                                      ) : (
                                        <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--hairline)] bg-[#F4F2EE] px-3 py-2 text-[13px]">
                                          <span className="truncate text-[var(--ink)]">{s.title}</span>
                                          {s.article ? (
                                            <span className="shrink-0 font-semibold text-[var(--burgundy)]">{s.article}</span>
                                          ) : null}
                                        </div>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : msg.user ? (
                        <div className="flex justify-start">
                          <div className="w-full max-w-[80%] rounded-2xl border border-[var(--hairline)] bg-white px-5 py-4">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-sm font-medium text-[var(--ink)]">Yanıt hazırlanıyor</span>
                              <span className="text-sm font-semibold text-[var(--burgundy)]">{beklemeSn},0 sn</span>
                            </div>
                            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#0A0A0B]/10">
                              <div className="chat-progress h-full rounded-full bg-gradient-to-r from-[#0A0A0B] to-[var(--burgundy)]" />
                            </div>
                            {msg.sources && msg.sources.length > 0 ? (
                              <div className="mt-3 flex items-center gap-2 text-sm text-[#6C6C74]">
                                <Check size={16} className="text-[var(--burgundy)]" />
                                <span>{msg.sources.length} ilgili madde bulundu</span>
                              </div>
                            ) : (
                              <div className="mt-3 flex items-center gap-2 text-sm text-[#6C6C74]">
                                <Loader2 size={16} className="animate-spin text-[var(--burgundy)]" />
                                <span>Kaynaklar taranıyor...</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : null}
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="border-t border-[var(--hairline)] bg-white/70 px-6 py-4 backdrop-blur-md">
            <form onSubmit={handleSendMessage} className="w-full">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Mevzuat sorunuzu yazın..."
                  disabled={isSending}
                  className="flex-1 rounded-xl border border-[var(--hairline)] bg-white px-5 py-3.5 text-[15px] text-[var(--ink)] outline-none transition-all placeholder:text-[#6C6C74] focus:border-[var(--burgundy)] focus:ring-2 focus:ring-[var(--burgundy)]/20 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  disabled={isSending || !inputMessage.trim()}
                  className="btn-navy flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  <span className="hidden sm:inline">Gönder</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      {/* Belgelerim modal */}
      <AnimatePresence>
        {showMyDocs && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={() => setShowMyDocs(false)}
          >
            <div
              className="max-h-[70vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-lg text-[var(--ink)]">Belgelerim</h3>
                <button onClick={() => setShowMyDocs(false)} className="text-sm text-[#6C6C74] hover:text-[var(--ink)]">
                  Kapat
                </button>
              </div>
              {isLoadingDocs ? (
                <div className="flex justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-[var(--burgundy)]" />
                </div>
              ) : myDocs.length === 0 ? (
                <p className="py-4 text-center text-sm text-[#6C6C74]">
                  Henüz belge yüklemedin. Sol üstteki "Belge Yükle" butonuyla yükleyebilirsin.
                </p>
              ) : (
                <div className="space-y-3">
                  {myDocs.map((d) => (
                    <div key={d.id} className="flex items-center justify-between rounded-xl border border-[var(--hairline)] p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--ink)]">{d.title}</p>
                        <p className="text-xs text-[#6C6C74]">
                          {d.status === "ready" ? "Hazır" : d.status === "processing" ? "İşleniyor..." : d.status}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteMyDoc(d.id)}
                        className="shrink-0 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Sil
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
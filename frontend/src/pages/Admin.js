import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, RefreshCw, Trash2, FileText, Users, BarChart3 } from "lucide-react";
import api from "@/lib/api";

function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("metrics"); // metrics | documents | users
  const [metrics, setMetrics] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reindexDoc, setReindexDoc] = useState(null);
  const [reindexFiles, setReindexFiles] = useState(null);

  const loadMetrics = async () => {
    try {
      const res = await api.get("/admin/metrics/summary");
      setMetrics(res.data);
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error("Admin yetkiniz yok");
      } else {
        toast.error("Metrikler yüklenemedi");
      }
    }
  };

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/documents");
      setDocuments(res.data.documents || res.data || []);
    } catch (err) {
      toast.error("Belgeler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/users");
      setUsers(res.data.users || res.data || []);
    } catch (err) {
      toast.error("Kullanıcılar yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const handleReindexSubmit = async () => {
    if (!reindexFiles || reindexFiles.length === 0) {
      toast.error("Yeniden indeksleme icin dosya secin");
      return;
    }
    const fd = new FormData();
    for (const f of reindexFiles) {
      fd.append("files", f);
    }
    try {
      const res = await api.post(
        `/admin/documents/$setReindexDoc(d)/reindex`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      toast.success(res.data?.message || "Yeniden indeksleme basladi");
      setReindexDoc(null);
      setReindexFiles(null);
      loadDocuments();
    } catch (err) {
      toast.error("Yeniden indeksleme basarisiz");
    }
  };

  const deleteDocument = async (id) => {
    if (!window.confirm("Bu belgeyi silmek istediğine emin misin? Vektörleriyle birlikte silinir.")) return;
    try {
      await api.delete(`/admin/documents/${id}`);
      toast.success("Belge silindi");
      setDocuments((prev) => prev.filter((d) => d.id !== id && d.document_id !== id));
    } catch (err) {
      toast.error("Silme başarısız");
    }
  };

  const updateUser = async (userId, patch) => {
    try {
      await api.patch(`/admin/users/${userId}`, patch);
      toast.success("Kullanıcı güncellendi");
      loadUsers();
    } catch (err) {
      toast.error("Güncelleme başarısız");
    }
  };

  useEffect(() => {
    if (tab === "metrics") loadMetrics();
    if (tab === "documents") loadDocuments();
    if (tab === "users") loadUsers();
  }, [tab]);

  return (
    <div className="min-h-screen bg-[var(--paper)] p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-logo text-4xl text-[var(--ink)]">
            Admin <span className="gold-text">Paneli</span>
          </h1>
          <button onClick={() => navigate("/chat")}
            className="flex items-center gap-2 text-sm font-medium text-[var(--ink)] hover:text-[var(--burgundy)]">
            <ArrowLeft size={16} /> Sohbete dön
          </button>
        </div>

        <div className="mb-6 flex gap-3">
          <button onClick={() => setTab("metrics")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${tab === "metrics" ? "bg-[var(--ink)] text-white" : "bg-white text-[var(--ink)] border border-[var(--hairline)]"}`}>
            <BarChart3 size={16} /> Metrikler
          </button>
          <button onClick={() => setTab("documents")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${tab === "documents" ? "bg-[var(--ink)] text-white" : "bg-white text-[var(--ink)] border border-[var(--hairline)]"}`}>
            <FileText size={16} /> Belgeler
          </button>
          <button onClick={() => setTab("users")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${tab === "users" ? "bg-[var(--ink)] text-white" : "bg-white text-[var(--ink)] border border-[var(--hairline)]"}`}>
            <Users size={16} /> Kullanıcılar
          </button>
        </div>

        {tab === "metrics" && (
          <div className="rounded-2xl border border-[var(--hairline)] bg-white/70 p-6">
            {!metrics ? (
              <p className="text-sm text-[#6C6C74]">Yükleniyor...</p>
            ) : (
              <pre className="overflow-auto text-sm text-[var(--ink)]">
                {JSON.stringify(metrics, null, 2)}
              </pre>
            )}
          </div>
        )}

    {tab === "documents" && (
      <div className="space-y-6">
        {loading && <p className="text-sm text-[#6C6C74]">Yükleniyor...</p>}
        {!loading && documents.length === 0 && (
          <p className="text-sm text-[#6C6C74]">Belge bulunamadı.</p>
        )}
        {(() => {
          // Kategorilere grupla (topics alanindan)
          const groups = {};
          const tekil = [];
          for (const d of documents) {
            // topics: dizi veya string olabilir
            let topics = d.categories || [];
            if (typeof topics === "string") {
              try { topics = JSON.parse(topics); } catch { topics = [topics]; }
            }
            if (!Array.isArray(topics) || topics.length === 0) {
              tekil.push(d);
              continue;
            }
            for (const t of topics) {
              const key = String(t);
              if (!groups[key]) groups[key] = [];
              groups[key].push(d);
            }
          }
          const sortedGroups = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);

          const DocRow = ({ d }) => (
            <div className="flex items-center justify-between rounded-xl border border-[var(--hairline)] bg-white p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--ink)]">
                  {d.title || d.filename || d.source_url || "İsimsiz belge"}
                </p>
                <p className="text-xs text-[#6C6C74]">
                  {d.document_type || ""} {d.chunk_count != null ? "· " + d.chunk_count + " chunk" : ""}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button onClick={() => reindexDocument(d.id || d.document_id)}
                  className="flex items-center gap-1 rounded-lg border border-[var(--hairline)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-gray-50">
                  <RefreshCw size={13} /> Yeniden indeksle
                </button>
                <button onClick={() => deleteDocument(d.id || d.document_id)}
                  className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
                  <Trash2 size={13} /> Sil
                </button>
              </div>
            </div>
          );

          return (
            <>
              {sortedGroups.map(([category, docs]) => (
                <div key={category}>
                  <h2 className="mb-2 flex items-center gap-2 font-display text-lg text-[var(--ink)]">
                    {category}
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-[#6C6C74]">{docs.length}</span>
                  </h2>
                  <div className="space-y-3">
                    {docs.map((d, i) => <DocRow key={(d.id || d.document_id) + "-" + i} d={d} />)}
                  </div>
                </div>
              ))}
              {tekil.length > 0 && (
                <div>
                  <h2 className="mb-2 flex items-center gap-2 font-display text-lg text-[var(--ink)]">
                    Kategorisiz
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-[#6C6C74]">{tekil.length}</span>
                  </h2>
                  <div className="space-y-3">
                    {tekil.map((d, i) => <DocRow key={(d.id || d.document_id) + "-u" + i} d={d} />)}
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </div>
    )}

        {tab === "users" && (
          <div className="space-y-3">
            {loading && <p className="text-sm text-[#6C6C74]">Yükleniyor...</p>}
            {users.map((u) => (
              <div key={u.id}
                className="flex items-center justify-between rounded-xl border border-[var(--hairline)] bg-white p-4">
                <div>
                  <p className="font-semibold text-[var(--ink)]">
                    {u.username} <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs">{u.role}</span>
                    {u.plan && <span className="ml-1 rounded bg-gray-100 px-2 py-0.5 text-xs">{u.plan}</span>}
                  </p>
                  <p className="text-xs text-[#6C6C74]">id: {u.id}</p>
                </div>
                <div className="flex gap-2">
                  {u.role !== "admin" && (
                    <button onClick={() => updateUser(u.id, { role: "admin" })}
                      className="rounded-lg border border-[var(--hairline)] px-3 py-1.5 text-xs font-semibold hover:bg-gray-50">
                      Admin yap
                    </button>
                  )}
                  {u.role === "admin" && (
                  <button
                    onClick={() => updateUser(u.id, { role: "user" })}
                    className="rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                  >
                    User yap
                  </button>
                )}
                  {u.plan !== "pro" && (
                    <button onClick={() => updateUser(u.id, { plan: "pro" })}
                      className="rounded-lg border border-[var(--hairline)] px-3 py-1.5 text-xs font-semibold hover:bg-gray-50">
                      Pro yap
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {reindexDoc && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
    onClick={() => setReindexDoc(null)}
  >
    <div
      className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <h3 className="mb-2 font-display text-lg text-[var(--ink)]">
        Yeniden indeksle
      </h3>
      <p className="mb-4 text-sm text-[#6C6C74]">
        {reindexDoc.title || reindexDoc.filename || "Bu belge"} icin eski
        vektorler silinecek, sectigin dosya yeniden islenecek.
      </p>
      <input
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.txt"
        onChange={(e) => setReindexFiles(e.target.files)}
        className="mb-4 block w-full text-sm"
      />
      <div className="flex justify-end gap-2">
        <button
          onClick={() => setReindexDoc(null)}
          className="rounded-lg border border-[var(--hairline)] px-4 py-2 text-sm font-semibold"
        >
          Iptal
        </button>
        <button
          onClick={handleReindexSubmit}
          className="rounded-lg bg-[var(--burgundy)] px-4 py-2 text-sm font-semibold text-white"
        >
          Baslat
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}

export default Admin;
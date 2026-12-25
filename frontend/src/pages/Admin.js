import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft, RefreshCw, Trash2, FileText, Users, BarChart3,
  Plus, ChevronDown, ChevronRight,
} from "lucide-react";
import api from "@/lib/api";

function Admin() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = ["metrics", "documents", "users"].includes(searchParams.get("tab")) ? searchParams.get("tab") : "metrics";
  const setTab = (t) => setSearchParams((prev) => { const p = new URLSearchParams(prev); if (t === "metrics") p.delete("tab"); else p.set("tab", t); return p; }, { replace: true });
  const [metrics, setMetrics] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Katlanabilir kategoriler (varsayilan: kapali - ustune tiklayinca acilir)
  const [openCats, setOpenCats] = useState({});
              const okunakli = (s) => {
                const m = {
                  halk_sagligi: "Halk Sağlığı ve Hastalıklar", anne_cocuk_uremme: "Anne, Çocuk ve Üreme Sağlığı",
                  beslenme_gida_su: "Beslenme, Gıda ve Su", tutun_madde: "Tütün ve Madde Bağımlılığı",
                  acil_saglik: "Acil Sağlık Hizmetleri", hizmet_sunumu_kurumlar: "Sağlık Hizmeti Sunumu ve Kurumlar",
                  calisanlar_hasta_haklari: "Sağlık Çalışanları ve Hasta Hakları", ilac_cihaz_eczacilik: "İlaç, Eczacılık ve Tıbbi Cihaz",
                  cevre_denetim: "Çevre Sağlığı ve Denetim", genel: "Genel / Çapraz Konulu"
                };
                if (m[s]) return m[s];
                return String(s).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toLocaleUpperCase("tr-TR"));
              };

  // Kategoriye belge ekleme modal'i
  const [uploadCat, setUploadCat] = useState(null);
  const [uploadFiles, setUploadFiles] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Yeniden indeksleme modal'i
  const [reindexDoc, setReindexDoc] = useState(null);
  const [reindexFiles, setReindexFiles] = useState(null);

  const loadMetrics = async () => {
    try {
      const res = await api.get("/admin/metrics/dashboard");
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

  // BUG FIX 1: eksik fonksiyon tanimlandi (buton crash yapiyordu)
  const reindexDocument = (d) => setReindexDoc(d);

  const toggleCat = (cat) =>
    setOpenCats((prev) => ({ ...prev, [cat]: !prev[cat] }));

  const handleReindexSubmit = async () => {
    if (!reindexFiles || reindexFiles.length === 0) {
      toast.error("Yeniden indeksleme için dosya seçin");
      return;
    }
    const fd = new FormData();
    for (const f of reindexFiles) {
      fd.append("files", f);
    }
    try {
      // BUG FIX 2: URL'de literal $setReindexDoc(d) kalmisti -> 404 veriyordu
      const res = await api.post(
        `/admin/documents/${reindexDoc.id || reindexDoc.document_id}/reindex`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      toast.success(res.data?.message || "Yeniden indeksleme başladı");
      setReindexDoc(null);
      setReindexFiles(null);
      setTimeout(loadDocuments, 5000);
    } catch (err) {
      toast.error("Yeniden indeksleme başarısız");
    }
  };

  const handleUploadSubmit = async () => {
    if (!uploadFiles || uploadFiles.length === 0) {
      toast.error("Dosya seçin");
      return;
    }
    setUploading(true);
    const fd = new FormData();
    for (const f of uploadFiles) {
      fd.append("files", f);
    }
    try {
      const res = await api.post("/add_documents/add", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const taskId = res.data?.task_id;
      if (!taskId) {
        toast.success("Belge işleniyor");
        setUploading(false);
        setUploadCat(null);
        setUploadFiles(null);
        return;
      }
      // Arka plan isini bitene kadar yokla -> son mesaji (duplicate dahil) goster
      const poll = setInterval(async () => {
        try {
          const st = await api.get(`/add_documents/status/${taskId}`);
          if (st.data?.status && st.data.status !== "processing") {
            clearInterval(poll);
            const msg = st.data.message || "İşlem tamamlandı";
            if (msg.includes("zaten mevcut") || msg.includes("Atlanan")) {
              toast.warning(msg, { duration: 10000 });
            } else {
              toast.success(msg, { duration: 8000 });
            }
            setUploading(false);
            setUploadCat(null);
            setUploadFiles(null);
            loadDocuments();
          }
        } catch {
          clearInterval(poll);
          setUploading(false);
        }
      }, 3000);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Yükleme başarısız");
      setUploading(false);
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
          <div className="space-y-6">
            {!metrics ? (
              <p className="text-sm text-[#6C6C74]">Yükleniyor...</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div className="rounded-2xl border border-[var(--hairline)] bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6C6C74]">Toplam olay</p>
                    <p className="mt-1 font-display text-3xl text-[var(--ink)]">{metrics.total ?? "-"}</p>
                  </div>
                  <div className="rounded-2xl border border-[var(--hairline)] bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6C6C74]">Başarı oranı</p>
                    <p className="mt-1 font-display text-3xl text-[var(--ink)]">{metrics.success_rate != null ? metrics.success_rate + "%" : "-"}</p>
                  </div>
                  <div className="rounded-2xl border border-[var(--hairline)] bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6C6C74]">Ort. cevap süresi</p>
                    <p className="mt-1 font-display text-3xl text-[var(--ink)]">{metrics.avg_latency_s != null ? metrics.avg_latency_s + " sn" : "-"}</p>
                  </div>
                  <div className="rounded-2xl border border-[var(--hairline)] bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6C6C74]">Kaynaksız cevap</p>
                    <p className="mt-1 font-display text-3xl text-[var(--ink)]">{metrics.no_source_count ?? "-"}</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--hairline)] bg-white p-6">
                  <h3 className="mb-4 font-display text-lg text-[var(--ink)]">Günlük soru sayısı</h3>
                  {(!metrics.daily || metrics.daily.length === 0) ? (
                    <p className="text-sm text-[#6C6C74]">Bu aralıkta kayıt yok.</p>
                  ) : (
                    <div className="flex items-end gap-2" style={{ height: 170 }}>
                      {metrics.daily.map((d) => {
                        const max = Math.max(...metrics.daily.map((x) => x.total), 1);
                        return (
                          <div key={d.date} className="flex flex-1 flex-col items-center justify-end gap-1">
                            <span className="text-[10px] text-[#6C6C74]">{d.total}</span>
                            <div
                              className="w-full rounded-t-md bg-[var(--burgundy)]"
                              style={{ height: `${Math.max((d.total / max) * 120, 4)}px` }}
                              title={`${d.date}: ${d.total} soru`}
                            />
                            <span className="text-[9px] text-[#6C6C74]">{d.date.slice(5)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-[var(--hairline)] bg-white p-6">
                    <h3 className="mb-3 font-display text-lg text-[var(--ink)]">Hata dağılımı</h3>
                    {Object.keys(metrics.by_error_kind || {}).length === 0 ? (
                      <p className="text-sm text-[#6C6C74]">Hata yok, temiz.</p>
                    ) : (
                      <ul className="space-y-2 text-sm">
                        {Object.entries(metrics.by_error_kind).map(([k, v]) => (
                          <li key={k} className="flex justify-between">
                            <span className="text-[var(--ink)]">{k}</span>
                            <span className="font-semibold text-red-600">{v}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="rounded-2xl border border-[var(--hairline)] bg-white p-6">
                    <h3 className="mb-3 font-display text-lg text-[var(--ink)]">En aktif kullanıcılar</h3>
                    {(!metrics.top_users || metrics.top_users.length === 0) ? (
                      <p className="text-sm text-[#6C6C74]">Kayıt yok.</p>
                    ) : (
                      <ul className="space-y-2 text-sm">
                        {metrics.top_users.map(([uid, count]) => (
                          <li key={uid} className="flex justify-between">
                            <span className="text-[var(--ink)]">Kullanıcı #{uid}</span>
                            <span className="font-semibold text-[var(--ink)]">{count} soru</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </>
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
              const groups = {}; // slug -> belge listesi
              const groupNames = {}; // slug -> okunakli isim (name yoksa slug)
              const tekil = [];
              for (const d of documents) {
                let topics = d.categories || [];
                if (typeof topics === "string") {
                  try { topics = JSON.parse(topics); } catch { topics = [topics]; }
                }
                if (!Array.isArray(topics) || topics.length === 0) {
                  tekil.push(d);
                  continue;
                }
                for (const t of topics) {
                  const slug = String((t && typeof t === "object") ? (t.slug || t.name || "") : t);
                  const rawName = (t && typeof t === "object" && t.name) ? String(t.name) : "";
                  // Isim bos/yoksa ya da hala alt cizgili slug gorunuyorsa okunakli hale getir
                  const dispName = (rawName && rawName !== slug && !/_/.test(rawName)) ? rawName : okunakli(slug);
                  if (!slug) continue;
                  if (!groups[slug]) groups[slug] = [];
                  groupNames[slug] = dispName;
                  groups[slug].push(d);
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
                      {d.document_type || ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => reindexDocument(d)}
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

              const GroupHeader = ({ slug, name, docs }) => {
                const isOpen = openCats[slug] === true;
                return (
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => toggleCat(slug)}
                      className="flex items-center gap-2 font-display text-lg text-[var(--ink)] hover:text-[var(--burgundy)]"
                    >
                      {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      {name}
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-[#6C6C74]">{docs.length}</span>
                    </button>
                    <button
                      onClick={() => setUploadCat(slug)}
                      title={`${name} kategorisine belge ekle`}
                      className="flex items-center gap-1 rounded-lg border border-[var(--hairline)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--burgundy)] hover:text-[var(--burgundy)]"
                    >
                      <Plus size={14} /> Belge ekle
                    </button>
                  </div>
                );
              };

              return (
                <>
                  {sortedGroups.map(([category, docs]) => {
                    const isOpen = openCats[category] === true;
                    return (
                      <div key={category}>
                        <GroupHeader slug={category} name={groupNames[category] || category} docs={docs} />
                        {isOpen && (
                          <div className="mt-2 space-y-3">
                            {docs.map((d, i) => <DocRow key={(d.id || d.document_id) + "-" + i} d={d} />)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {tekil.length > 0 && (
                    <div>
                      <GroupHeader slug="Kategorisiz" name="Kategorisiz" docs={tekil} />
                      {openCats["Kategorisiz"] === true && (
                        <div className="mt-2 space-y-3">
                          {tekil.map((d, i) => <DocRow key={(d.id || d.document_id) + "-u" + i} d={d} />)}
                        </div>
                      )}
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
                    <button onClick={() => updateUser(u.id, { role: "user" })}
                      className="rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50">
                      User yap
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {uploadCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => !uploading && setUploadCat(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-2 font-display text-lg text-[var(--ink)]">
              Belge ekle: {okunakli(uploadCat)}
            </h3>
            <p className="mb-4 text-sm text-[#6C6C74]">
              Kategori, dosya adından otomatik atanır. Aynı belge tekrar yüklenirse sistem seni uyarır.
            </p>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.txt"
              onChange={(e) => setUploadFiles(e.target.files)}
              className="mb-4 block w-full text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setUploadCat(null)}
                disabled={uploading}
                className="rounded-lg border border-[var(--hairline)] px-4 py-2 text-sm font-semibold">
                İptal
              </button>
              <button onClick={handleUploadSubmit} disabled={uploading}
                className="rounded-lg bg-[var(--burgundy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {uploading ? "İşleniyor..." : "Yükle"}
              </button>
            </div>
          </div>
        </div>
      )}

      {reindexDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setReindexDoc(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-2 font-display text-lg text-[var(--ink)]">Yeniden indeksle</h3>
            <p className="mb-4 text-sm text-[#6C6C74]">
              {reindexDoc.title || reindexDoc.filename || "Bu belge"} için eski vektörler silinecek, seçtiğin dosya yeniden işlenecek.
            </p>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.txt"
              onChange={(e) => setReindexFiles(e.target.files)}
              className="mb-4 block w-full text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setReindexDoc(null)}
                className="rounded-lg border border-[var(--hairline)] px-4 py-2 text-sm font-semibold">
                İptal
              </button>
              <button onClick={handleReindexSubmit}
                className="rounded-lg bg-[var(--burgundy)] px-4 py-2 text-sm font-semibold text-white">
                Başlat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
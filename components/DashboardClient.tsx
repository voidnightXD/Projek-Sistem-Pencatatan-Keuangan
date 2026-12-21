"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { HitungTagihanTab } from "@/components/tabs/HitungTagihanTab";
import { PemasukanTab } from "@/components/tabs/PemasukanTab";
import { PengeluaranTab } from "@/components/tabs/PengeluaranTab";
import { PrintWarnaTab } from "@/components/tabs/PrintWarnaTab";
import { RekapTab } from "@/components/tabs/RekapTab";
import { SambunganTab } from "@/components/tabs/SambunganTab";
import {
  deletePemasukan,
  deletePengeluaran,
  deletePrintWarna,
  deleteSambungan,
  deleteTagihan,
  fetchAllDashboardData,
  insertPemasukan,
  insertPengeluaran,
  insertPrintWarna,
  insertSambungan,
  insertTagihanMany,
  updatePemasukan,
  updatePengeluaran,
  updatePrintWarna,
  updateSambungan,
  updateTagihan,
} from "@/lib/db";
import { createId, exportDashboardCsv, getTodayISO } from "@/lib/format";
import {
  EMPTY_DASHBOARD_DATA,
  getDashboardSnapshot,
  getServerDashboardSnapshot,
  subscribeDashboardData,
  updateDashboardData,
} from "@/lib/storage";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import type { DashboardData, TabKey } from "@/lib/types";

interface TabDefinition {
  key: TabKey;
  label: string;
}

const TABS: TabDefinition[] = [
  { key: "pemasukan", label: "Pemasukan" },
  { key: "pengeluaran", label: "Pengeluaran" },
  { key: "hitung-tagihan", label: "Hitung Tagihan" },
  { key: "sambungan", label: "Sambungan" },
  { key: "print-warna", label: "Print Warna" },
  { key: "rekap", label: "Rekap" },
];

const emptySubscribe = () => () => {};

export function DashboardClient() {
  const router = useRouter();
  const supabaseEnabled = isSupabaseConfigured();
  const [activeTab, setActiveTab] = useState<TabKey>("pemasukan");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const localData = useSyncExternalStore(
    subscribeDashboardData,
    getDashboardSnapshot,
    getServerDashboardSnapshot,
  );
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [remoteData, setRemoteData] = useState<DashboardData>(EMPTY_DASHBOARD_DATA);
  const [loadingRemote, setLoadingRemote] = useState(supabaseEnabled);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const data = supabaseEnabled ? remoteData : localData;

  const setLocalData = (updater: DashboardData | ((prev: DashboardData) => DashboardData)) => {
    updateDashboardData(updater);
  };

  useEffect(() => {
    if (!supabaseEnabled) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        router.replace("/login");
        router.refresh();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseEnabled, router]);

  useEffect(() => {
    if (!supabaseEnabled) return;
    let cancelled = false;

    fetchAllDashboardData()
      .then((fetched) => {
        if (cancelled) return;
        setRemoteData(fetched);
        setRemoteError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Gagal memuat data Supabase.";
        if (message.includes("Sesi login tidak ditemukan")) {
          router.replace("/login");
          router.refresh();
          return;
        }
        setRemoteError(message);
      })
      .finally(() => {
        if (!cancelled) setLoadingRemote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [supabaseEnabled, router]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const hasAnyData =
    data.pemasukan.length > 0 ||
    data.pengeluaran.length > 0 ||
    data.tagihan.length > 0 ||
    data.sambungan.length > 0 ||
    data.printWarna.length > 0;

  function showToast(message: string) {
    setToast(message);
  }

  async function runRemote(action: () => Promise<void>, successMessage: string) {
    try {
      await action();
      setRemoteError(null);
      showToast(successMessage);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan pada database.";
      setRemoteError(message);
      showToast(`Gagal: ${message}`);
    }
  }

  async function handleLogout() {
    const supabase = getSupabaseClient();
    if (!supabase || loggingOut) return;

    setLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        showToast(`Gagal logout: ${error.message}`);
        return;
      }
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const isLoading = !hydrated || (supabaseEnabled && loadingRemote);

  return (
    <div className="flex min-h-screen bg-[#f2f2f3] text-neutral-900 lg:h-screen lg:overflow-hidden">
      {/* Sidebar: Logo top-left, Nav middle, Lokal/Supabase badge bottom-left */}
      <aside
        aria-hidden={!sidebarOpen}
        className={`shrink-0 overflow-hidden bg-white transition-[width,opacity,border-color] duration-300 ease-out ${
          sidebarOpen
            ? "w-52 border-r border-neutral-200 opacity-100 sm:w-56"
            : "w-0 border-r-0 opacity-0"
        }`}
      >
        <div className="sticky top-0 flex h-screen w-52 flex-col sm:w-56">
          {/* Top-left Logo + Collapse toggle */}
          <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
            <Image
              src="/dasaprint.png"
              alt="DasaPrint"
              width={84}
              height={30}
              preload
              style={{ height: "30px", width: "auto" }}
              className="h-[30px] w-auto select-none object-contain"
            />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              tabIndex={sidebarOpen ? 0 : -1}
              aria-label="Sembunyikan menu"
              aria-expanded={sidebarOpen}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] text-neutral-400 transition-colors duration-200 hover:bg-neutral-100 hover:text-neutral-900"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          </div>

          <nav aria-label="Menu" className="flex flex-1 flex-col overflow-y-auto py-3">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  tabIndex={sidebarOpen ? 0 : -1}
                  onClick={() => setActiveTab(tab.key)}
                  className={`group relative flex w-full items-center px-5 py-3 text-left text-[13px] transition-all duration-200 ease-out ${
                    isActive
                      ? "bg-[#ed1e2c]/[0.06] font-semibold text-[#ed1e2c]"
                      : "font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-1.5 left-0 w-[3px] origin-center rounded-r-[2px] bg-[#ed1e2c] transition-all duration-250 ease-out ${
                      isActive ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                    }`}
                  />
                  <span className="transition-transform duration-200 ease-out group-hover:translate-x-0.5">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Bottom-left Badge */}
          <div className="border-t border-neutral-100 px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2 py-1 text-[11px] font-medium ${
                  supabaseEnabled
                    ? "bg-[#ed1e2c] text-white"
                    : "bg-neutral-100 text-neutral-600"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    supabaseEnabled ? "bg-white" : "bg-neutral-400"
                  }`}
                />
                {supabaseEnabled ? "Supabase" : "Lokal"}
              </span>

              {supabaseEnabled ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1 rounded-[3px] border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-[#ed1e2c]/40 hover:bg-[#ed1e2c]/[0.04] hover:text-[#ed1e2c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>{loggingOut ? "Keluar..." : "Logout"}</span>
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"
                    />
                  </svg>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <main className="flex min-w-0 flex-1 flex-col bg-[#f2f2f3] px-5 py-6 sm:px-8 lg:h-screen lg:overflow-hidden lg:px-10 lg:py-8">
        {!sidebarOpen ? (
          <div className="mb-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Tampilkan menu"
              aria-expanded={sidebarOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-neutral-300 bg-white text-neutral-700 transition hover:border-[#ed1e2c] hover:text-[#ed1e2c]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
            <Image
              src="/dasaprint.png"
              alt="DasaPrint"
              width={79}
              height={28}
              preload
              style={{ height: "28px", width: "auto" }}
              className="h-7 w-auto select-none object-contain"
            />
          </div>
        ) : null}

        {remoteError ? (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-[3px] border border-[#ed1e2c]/30 bg-white px-4 py-3 text-xs text-neutral-800">
            <span>
              <strong className="text-[#ed1e2c]">Koneksi Supabase:</strong> {remoteError}
            </span>
            <button
              type="button"
              onClick={() => setRemoteError(null)}
              className="rounded-[3px] px-2 py-0.5 font-medium text-neutral-600 hover:bg-neutral-100"
            >
              Tutup
            </button>
          </div>
        ) : null}

          {isLoading ? (
            <div className="py-16 text-center text-xs text-neutral-400">Memuat data...</div>
          ) : (
            <div key={activeTab} className="animate-tab-enter lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
              {activeTab === "pemasukan" ? (
                <PemasukanTab
                  items={data.pemasukan}
                  onAdd={(payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const created = await insertPemasukan(payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          pemasukan: [...prev.pemasukan, created],
                        }));
                      }, "Pemasukan berhasil ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pemasukan: [
                        ...prev.pemasukan,
                        {
                          id: createId("pm"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                      ],
                    }));
                    showToast("Pemasukan berhasil ditambahkan.");
                  }}
                  onUpdate={(id, payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const updated = await updatePemasukan(id, payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          pemasukan: prev.pemasukan.map((item) =>
                            item.id === id ? updated : item,
                          ),
                        }));
                      }, "Pemasukan berhasil diperbarui.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pemasukan: prev.pemasukan.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Pemasukan berhasil diperbarui.");
                  }}
                  onDelete={(id) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        await deletePemasukan(id);
                        setRemoteData((prev) => ({
                          ...prev,
                          pemasukan: prev.pemasukan.filter((item) => item.id !== id),
                        }));
                      }, "Pemasukan dihapus.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pemasukan: prev.pemasukan.filter((item) => item.id !== id),
                    }));
                    showToast("Pemasukan dihapus.");
                  }}
                />
              ) : null}

              {activeTab === "pengeluaran" ? (
                <PengeluaranTab
                  items={data.pengeluaran}
                  onAdd={(payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const created = await insertPengeluaran(payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          pengeluaran: [...prev.pengeluaran, created],
                        }));
                      }, "Pengeluaran berhasil ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pengeluaran: [
                        ...prev.pengeluaran,
                        {
                          id: createId("pg"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                      ],
                    }));
                    showToast("Pengeluaran berhasil ditambahkan.");
                  }}
                  onUpdate={(id, payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const updated = await updatePengeluaran(id, payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          pengeluaran: prev.pengeluaran.map((item) =>
                            item.id === id ? updated : item,
                          ),
                        }));
                      }, "Pengeluaran berhasil diperbarui.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pengeluaran: prev.pengeluaran.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Pengeluaran berhasil diperbarui.");
                  }}
                  onDelete={(id) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        await deletePengeluaran(id);
                        setRemoteData((prev) => ({
                          ...prev,
                          pengeluaran: prev.pengeluaran.filter((item) => item.id !== id),
                        }));
                      }, "Pengeluaran dihapus.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pengeluaran: prev.pengeluaran.filter((item) => item.id !== id),
                    }));
                    showToast("Pengeluaran dihapus.");
                  }}
                />
              ) : null}

              {activeTab === "hitung-tagihan" ? (
                <HitungTagihanTab
                  items={data.tagihan}
                  onAddMany={(payloads) => {
                    if (payloads.length === 0) return;
                    const message =
                      payloads.length === 1
                        ? "Item tagihan ditambahkan."
                        : `${payloads.length} item tagihan ${payloads[0].konsumen} ditambahkan.`;

                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const created = await insertTagihanMany(payloads);
                        setRemoteData((prev) => ({
                          ...prev,
                          tagihan: [...prev.tagihan, ...created],
                        }));
                      }, message);
                      return;
                    }

                    const createdAt = new Date().toISOString();
                    const newItems = payloads.map((payload) => ({
                      id: createId("tg"),
                      ...payload,
                      createdAt,
                    }));
                    setLocalData((prev) => ({
                      ...prev,
                      tagihan: [...prev.tagihan, ...newItems],
                    }));
                    showToast(message);
                  }}
                  onUpdate={(id, payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const updated = await updateTagihan(id, payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          tagihan: prev.tagihan.map((item) =>
                            item.id === id ? updated : item,
                          ),
                        }));
                      }, "Item tagihan diperbarui.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      tagihan: prev.tagihan.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Item tagihan diperbarui.");
                  }}
                  onDelete={(id) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        await deleteTagihan(id);
                        setRemoteData((prev) => ({
                          ...prev,
                          tagihan: prev.tagihan.filter((item) => item.id !== id),
                        }));
                      }, "Item tagihan dihapus.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      tagihan: prev.tagihan.filter((item) => item.id !== id),
                    }));
                    showToast("Item tagihan dihapus.");
                  }}
                  onRecordToPemasukan={(konsumen, total) => {
                    const payload = {
                      konsumen,
                      jumlah: total,
                      tanggal: getTodayISO(),
                    };
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const created = await insertPemasukan(payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          pemasukan: [...prev.pemasukan, created],
                        }));
                      }, `Tagihan ${konsumen} dicatat ke Pemasukan.`);
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pemasukan: [
                        ...prev.pemasukan,
                        {
                          id: createId("pm"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                      ],
                    }));
                    showToast(`Tagihan ${konsumen} dicatat ke Pemasukan.`);
                  }}
                />
              ) : null}

              {activeTab === "sambungan" ? (
                <SambunganTab
                  items={data.sambungan}
                  onAdd={(payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const created = await insertSambungan(payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          sambungan: [...prev.sambungan, created],
                        }));
                      }, "Data sambungan ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      sambungan: [
                        ...prev.sambungan,
                        {
                          id: createId("sb"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                      ],
                    }));
                    showToast("Data sambungan ditambahkan.");
                  }}
                  onUpdate={(id, payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const updated = await updateSambungan(id, payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          sambungan: prev.sambungan.map((item) =>
                            item.id === id ? updated : item,
                          ),
                        }));
                      }, "Data sambungan diperbarui.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      sambungan: prev.sambungan.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Data sambungan diperbarui.");
                  }}
                  onDelete={(id) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        await deleteSambungan(id);
                        setRemoteData((prev) => ({
                          ...prev,
                          sambungan: prev.sambungan.filter((item) => item.id !== id),
                        }));
                      }, "Data sambungan dihapus.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      sambungan: prev.sambungan.filter((item) => item.id !== id),
                    }));
                    showToast("Data sambungan dihapus.");
                  }}
                />
              ) : null}

              {activeTab === "print-warna" ? (
                <PrintWarnaTab
                  items={data.printWarna}
                  onAdd={(payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const created = await insertPrintWarna(payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          printWarna: [...prev.printWarna, created],
                        }));
                      }, "Data print warna ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      printWarna: [
                        ...prev.printWarna,
                        {
                          id: createId("pw"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                      ],
                    }));
                    showToast("Data print warna ditambahkan.");
                  }}
                  onUpdate={(id, payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const updated = await updatePrintWarna(id, payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          printWarna: prev.printWarna.map((item) =>
                            item.id === id ? updated : item,
                          ),
                        }));
                      }, "Data print warna diperbarui.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      printWarna: prev.printWarna.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Data print warna diperbarui.");
                  }}
                  onDelete={(id) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        await deletePrintWarna(id);
                        setRemoteData((prev) => ({
                          ...prev,
                          printWarna: prev.printWarna.filter((item) => item.id !== id),
                        }));
                      }, "Data print warna dihapus.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      printWarna: prev.printWarna.filter((item) => item.id !== id),
                    }));
                    showToast("Data print warna dihapus.");
                  }}
                />
              ) : null}

              {activeTab === "rekap" ? (
                <RekapTab
                  data={data}
                  onNavigateTab={setActiveTab}
                  hasAnyData={hasAnyData}
                  onExportCsv={() => {
                    exportDashboardCsv(data);
                    showToast("Laporan CSV berhasil diunduh.");
                  }}
                />
              ) : null}
            </div>
          )}
        </main>

      {/* Toast Notification */}
      {toast ? (
        <div className="fixed bottom-5 right-5 z-50 rounded-[3px] bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white shadow-md">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

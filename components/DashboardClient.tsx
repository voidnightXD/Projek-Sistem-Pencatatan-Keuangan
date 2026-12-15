"use client";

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
  resetAllDashboardData,
  seedSampleDashboardData,
  updatePemasukan,
  updatePengeluaran,
  updatePrintWarna,
  updateSambungan,
  updateTagihan,
} from "@/lib/db";
import { createId, exportDashboardCsv, getTodayISO } from "@/lib/format";
import {
  createSampleDashboardData,
  EMPTY_DASHBOARD_DATA,
  getDashboardSnapshot,
  getServerDashboardSnapshot,
  subscribeDashboardData,
  updateDashboardData,
} from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase";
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
  const supabaseEnabled = isSupabaseConfigured();
  const [activeTab, setActiveTab] = useState<TabKey>("pemasukan");
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
  const [confirmReset, setConfirmReset] = useState(false);

  const data = supabaseEnabled ? remoteData : localData;

  const setLocalData = (updater: DashboardData | ((prev: DashboardData) => DashboardData)) => {
    updateDashboardData(updater);
  };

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
        setRemoteError(message);
      })
      .finally(() => {
        if (!cancelled) setLoadingRemote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [supabaseEnabled]);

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

  function handleLoadSample() {
    if (supabaseEnabled) {
      void runRemote(async () => {
        const seeded = await seedSampleDashboardData();
        setRemoteData(seeded);
        setConfirmReset(false);
      }, "Data contoh berhasil dimuat ke Supabase.");
      return;
    }
    setLocalData(createSampleDashboardData());
    setConfirmReset(false);
    showToast("Data contoh berhasil dimuat.");
  }

  function handleResetAll() {
    if (supabaseEnabled) {
      void runRemote(async () => {
        await resetAllDashboardData();
        setRemoteData(EMPTY_DASHBOARD_DATA);
        setConfirmReset(false);
      }, "Semua data di Supabase berhasil dikosongkan.");
      return;
    }
    setLocalData(EMPTY_DASHBOARD_DATA);
    setConfirmReset(false);
    showToast("Semua data berhasil dikosongkan.");
  }

  const isLoading = !hydrated || (supabaseEnabled && loadingRemote);

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* Plain Top Navbar */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label={sidebarOpen ? "Sembunyikan menu" : "Tampilkan menu"}
            aria-expanded={sidebarOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors duration-200 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <svg
              className="h-4 w-4 transition-transform duration-300"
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
          <span
            className={`hidden rounded-full px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${
              supabaseEnabled
                ? "bg-neutral-900 text-white"
                : "bg-neutral-100 text-neutral-500"
            }`}
          >
            {supabaseEnabled ? "Supabase" : "Lokal"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!hasAnyData && !isLoading ? (
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              Muat Data Contoh
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              exportDashboardCsv(data);
              showToast("Laporan CSV berhasil diunduh.");
            }}
            disabled={!hasAnyData}
            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Ekspor CSV
          </button>

          {hasAnyData ? (
            confirmReset ? (
              <div className="flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-2 py-1">
                <span className="text-xs font-medium text-neutral-800">Hapus?</span>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="rounded px-1.5 py-0.5 text-xs font-semibold text-neutral-900 hover:bg-neutral-200"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded px-1.5 py-0.5 text-xs font-medium text-neutral-600 hover:bg-white"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
              >
                Reset
              </button>
            )
          ) : null}
        </div>
      </header>

      {/* Body Shell: Always-Open-by-Default Animated Seamless Sidebar + Main Canvas */}
      <div className="flex flex-1">
        <aside
          aria-hidden={!sidebarOpen}
          className={`shrink-0 overflow-hidden bg-neutral-50 transition-[width,opacity,border-color] duration-300 ease-out ${
            sidebarOpen
              ? "w-52 border-r border-neutral-200 opacity-100 sm:w-56"
              : "w-0 border-r-0 opacity-0"
          }`}
        >
          <div className="sticky top-14 flex h-[calc(100vh-3.5rem)] w-52 flex-col overflow-y-auto sm:w-56">
            <nav aria-label="Menu" className="flex flex-1 flex-col py-4">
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
                        ? "bg-white font-semibold text-neutral-950"
                        : "font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-1.5 left-0 w-[3px] origin-center rounded-r-full bg-neutral-900 transition-all duration-250 ease-out ${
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
          </div>
        </aside>

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 bg-white px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
          {remoteError ? (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-neutral-300 bg-neutral-100 px-4 py-3 text-xs text-neutral-800">
              <span>
                <strong>Koneksi Supabase:</strong> {remoteError}
              </span>
              <button
                type="button"
                onClick={() => setRemoteError(null)}
                className="rounded px-2 py-0.5 font-medium text-neutral-600 hover:bg-neutral-200"
              >
                Tutup
              </button>
            </div>
          ) : null}

          {isLoading ? (
            <div className="py-16 text-center text-xs text-neutral-400">Memuat data...</div>
          ) : (
            <div key={activeTab} className="animate-tab-enter">
              {activeTab === "pemasukan" ? (
                <PemasukanTab
                  items={data.pemasukan}
                  onAdd={(payload) => {
                    if (supabaseEnabled) {
                      void runRemote(async () => {
                        const created = await insertPemasukan(payload);
                        setRemoteData((prev) => ({
                          ...prev,
                          pemasukan: [created, ...prev.pemasukan],
                        }));
                      }, "Pemasukan berhasil ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pemasukan: [
                        {
                          id: createId("pm"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                        ...prev.pemasukan,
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
                          pengeluaran: [created, ...prev.pengeluaran],
                        }));
                      }, "Pengeluaran berhasil ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pengeluaran: [
                        {
                          id: createId("pg"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                        ...prev.pengeluaran,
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
                          tagihan: [...created, ...prev.tagihan],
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
                      tagihan: [...newItems, ...prev.tagihan],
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
                          pemasukan: [created, ...prev.pemasukan],
                        }));
                      }, `Tagihan ${konsumen} dicatat ke Pemasukan.`);
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      pemasukan: [
                        {
                          id: createId("pm"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                        ...prev.pemasukan,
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
                          sambungan: [created, ...prev.sambungan],
                        }));
                      }, "Data sambungan ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      sambungan: [
                        {
                          id: createId("sb"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                        ...prev.sambungan,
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
                          printWarna: [created, ...prev.printWarna],
                        }));
                      }, "Data print warna ditambahkan.");
                      return;
                    }
                    setLocalData((prev) => ({
                      ...prev,
                      printWarna: [
                        {
                          id: createId("pw"),
                          ...payload,
                          createdAt: new Date().toISOString(),
                        },
                        ...prev.printWarna,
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
                <RekapTab data={data} onNavigateTab={setActiveTab} />
              ) : null}
            </div>
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast ? (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white shadow-md">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

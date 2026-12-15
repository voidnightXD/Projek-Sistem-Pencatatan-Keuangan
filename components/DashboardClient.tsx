"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { HitungTagihanTab } from "@/components/tabs/HitungTagihanTab";
import { PemasukanTab } from "@/components/tabs/PemasukanTab";
import { PengeluaranTab } from "@/components/tabs/PengeluaranTab";
import { PrintWarnaTab } from "@/components/tabs/PrintWarnaTab";
import { RekapTab } from "@/components/tabs/RekapTab";
import { SambunganTab } from "@/components/tabs/SambunganTab";
import { createId, exportDashboardCsv, getTodayISO } from "@/lib/format";
import {
  createSampleDashboardData,
  EMPTY_DASHBOARD_DATA,
  getDashboardSnapshot,
  getServerDashboardSnapshot,
  subscribeDashboardData,
  updateDashboardData,
} from "@/lib/storage";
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
  const [activeTab, setActiveTab] = useState<TabKey>("pemasukan");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const data = useSyncExternalStore(
    subscribeDashboardData,
    getDashboardSnapshot,
    getServerDashboardSnapshot,
  );
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const setData = (updater: DashboardData | ((prev: DashboardData) => DashboardData)) => {
    updateDashboardData(updater);
  };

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

  function handleLoadSample() {
    setData(createSampleDashboardData());
    setConfirmReset(false);
    showToast("Data contoh berhasil dimuat.");
  }

  function handleResetAll() {
    setData(EMPTY_DASHBOARD_DATA);
    setConfirmReset(false);
    showToast("Semua data berhasil dikosongkan.");
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* Plain Top Navbar */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
        <div className="flex items-center">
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
        </div>

        <div className="flex items-center gap-1.5">
          {!hasAnyData ? (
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
          {!hydrated ? (
            <div className="py-16 text-center text-xs text-neutral-400">Memuat...</div>
          ) : (
            <div key={activeTab} className="animate-tab-enter">
              {activeTab === "pemasukan" ? (
                <PemasukanTab
                  items={data.pemasukan}
                  onAdd={(payload) => {
                    setData((prev) => ({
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
                    setData((prev) => ({
                      ...prev,
                      pemasukan: prev.pemasukan.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Pemasukan berhasil diperbarui.");
                  }}
                  onDelete={(id) => {
                    setData((prev) => ({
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
                    setData((prev) => ({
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
                    setData((prev) => ({
                      ...prev,
                      pengeluaran: prev.pengeluaran.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Pengeluaran berhasil diperbarui.");
                  }}
                  onDelete={(id) => {
                    setData((prev) => ({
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
                    const createdAt = new Date().toISOString();
                    const newItems = payloads.map((payload) => ({
                      id: createId("tg"),
                      ...payload,
                      createdAt,
                    }));
                    setData((prev) => ({
                      ...prev,
                      tagihan: [...newItems, ...prev.tagihan],
                    }));
                    showToast(
                      payloads.length === 1
                        ? "Item tagihan ditambahkan."
                        : `${payloads.length} item tagihan ${payloads[0].konsumen} ditambahkan.`,
                    );
                  }}
                  onUpdate={(id, payload) => {
                    setData((prev) => ({
                      ...prev,
                      tagihan: prev.tagihan.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Item tagihan diperbarui.");
                  }}
                  onDelete={(id) => {
                    setData((prev) => ({
                      ...prev,
                      tagihan: prev.tagihan.filter((item) => item.id !== id),
                    }));
                    showToast("Item tagihan dihapus.");
                  }}
                  onRecordToPemasukan={(konsumen, total) => {
                    setData((prev) => ({
                      ...prev,
                      pemasukan: [
                        {
                          id: createId("pm"),
                          konsumen,
                          jumlah: total,
                          tanggal: getTodayISO(),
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
                    setData((prev) => ({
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
                    setData((prev) => ({
                      ...prev,
                      sambungan: prev.sambungan.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Data sambungan diperbarui.");
                  }}
                  onDelete={(id) => {
                    setData((prev) => ({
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
                    setData((prev) => ({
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
                    setData((prev) => ({
                      ...prev,
                      printWarna: prev.printWarna.map((item) =>
                        item.id === id ? { ...item, ...payload } : item,
                      ),
                    }));
                    showToast("Data print warna diperbarui.");
                  }}
                  onDelete={(id) => {
                    setData((prev) => ({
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

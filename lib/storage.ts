import { getTodayISO } from "./format";
import type { DashboardData } from "./types";

const STORAGE_KEY = "dp_financial_dashboard_v1";

export const EMPTY_DASHBOARD_DATA: DashboardData = {
  pemasukan: [],
  pengeluaran: [],
  tagihan: [],
  sambungan: [],
  printWarna: [],
};

export function createSampleDashboardData(): DashboardData {
  const today = getTodayISO();
  const now = new Date().toISOString();

  return {
    pemasukan: [
      {
        id: "pm_sample_1",
        konsumen: "CV Maju Jaya",
        jumlah: 1450000,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "pm_sample_2",
        konsumen: "Toko Berkah Abadi",
        jumlah: 650000,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "pm_sample_3",
        konsumen: "Ibu Siti Rahma",
        jumlah: 275000,
        tanggal: today,
        createdAt: now,
      },
    ],
    pengeluaran: [
      {
        id: "pg_sample_1",
        namaPengeluaran: "Pembelian Tinta Printer CMYK",
        jumlah: 480000,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "pg_sample_2",
        namaPengeluaran: "Kertas Art Paper A3+ (2 Rim)",
        jumlah: 320000,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "pg_sample_3",
        namaPengeluaran: "Biaya Listrik & Internet",
        jumlah: 250000,
        tanggal: today,
        createdAt: now,
      },
    ],
    tagihan: [
      {
        id: "tg_sample_1",
        konsumen: "CV Maju Jaya",
        kode: "P",
        namaBarang: "Plot",
        harga: 15000,
        satuan: "lembar",
        jumlah: 10,
        total: 150000,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "tg_sample_2",
        konsumen: "CV Maju Jaya",
        kode: "S1",
        namaBarang: "Sambung 1",
        harga: 4000,
        satuan: "unit",
        jumlah: 5,
        total: 20000,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "tg_sample_3",
        konsumen: "Toko Berkah Abadi",
        kode: "W",
        namaBarang: "Warna",
        harga: 3000,
        satuan: "lembar",
        jumlah: 25,
        total: 75000,
        tanggal: today,
        createdAt: now,
      },
    ],
    sambungan: [
      {
        id: "sb_sample_1",
        konsumen: "PT Sinar Terang",
        kodeSambungan: "1",
        jumlah: 12,
        harga: 4000,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "sb_sample_2",
        konsumen: "Warung Nusantara",
        kodeSambungan: "2",
        jumlah: 5,
        harga: 5000,
        tanggal: today,
        createdAt: now,
      },
    ],
    printWarna: [
      {
        id: "pw_sample_1",
        jumlahPrintWarna: 145,
        tanggal: today,
        createdAt: now,
      },
      {
        id: "pw_sample_2",
        jumlahPrintWarna: 80,
        tanggal: today,
        createdAt: now,
      },
    ],
  };
}

export function loadDashboardData(): DashboardData {
  if (typeof window === "undefined") return EMPTY_DASHBOARD_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DASHBOARD_DATA;
    const parsed = JSON.parse(raw) as Partial<DashboardData>;
    return {
      pemasukan: Array.isArray(parsed.pemasukan) ? parsed.pemasukan : [],
      pengeluaran: Array.isArray(parsed.pengeluaran) ? parsed.pengeluaran : [],
      tagihan: Array.isArray(parsed.tagihan) ? parsed.tagihan : [],
      sambungan: Array.isArray(parsed.sambungan) ? parsed.sambungan : [],
      printWarna: Array.isArray(parsed.printWarna) ? parsed.printWarna : [],
    };
  } catch {
    return EMPTY_DASHBOARD_DATA;
  }
}

export function saveDashboardData(data: DashboardData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors silently
  }
}

let cachedSnapshot: DashboardData | null = null;
const listeners = new Set<() => void>();

export function getDashboardSnapshot(): DashboardData {
  if (cachedSnapshot === null) {
    cachedSnapshot = loadDashboardData();
  }
  return cachedSnapshot;
}

export function getServerDashboardSnapshot(): DashboardData {
  return EMPTY_DASHBOARD_DATA;
}

export function subscribeDashboardData(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedSnapshot = loadDashboardData();
      listeners.forEach((cb) => cb());
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function updateDashboardData(
  updater: DashboardData | ((prev: DashboardData) => DashboardData),
): void {
  const current = getDashboardSnapshot();
  const next = typeof updater === "function" ? updater(current) : updater;
  cachedSnapshot = next;
  saveDashboardData(next);
  listeners.forEach((cb) => cb());
}

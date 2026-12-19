import type { DashboardData } from "./types";

const STORAGE_KEY = "dp_financial_dashboard_v1";

export const EMPTY_DASHBOARD_DATA: DashboardData = {
  pemasukan: [],
  pengeluaran: [],
  tagihan: [],
  sambungan: [],
  printWarna: [],
};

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

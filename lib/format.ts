import type { DashboardData } from "./types";

export const PRINT_WARNA_PRICE = 3000;
export const SAMBUNGAN_PERSEN = 70;

export function calculateSambunganPersen(amount: number): number {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return Math.round(safeAmount * SAMBUNGAN_PERSEN) / 100;
}

export function formatRupiah(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

export function formatNumber(value: number): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(safeValue);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftISODate(isoDate: string, deltaDays: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const base =
    year && month && day ? new Date(year, month - 1, day) : new Date();
  base.setDate(base.getDate() + deltaDays);
  return toISODate(base);
}

export function getWeekRangeISO(todayISO: string): { start: string; end: string } {
  const [year, month, day] = todayISO.split("-").map(Number);
  const base =
    year && month && day ? new Date(year, month - 1, day) : new Date();
  const dayOfWeek = base.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return {
    start: toISODate(monday),
    end: toISODate(sunday),
  };
}

export function getMonthRangeISO(todayISO: string): { start: string; end: string } {
  const [year, month] = todayISO.split("-").map(Number);
  const safeYear = year || new Date().getFullYear();
  const safeMonth = month || new Date().getMonth() + 1;
  const firstDay = new Date(safeYear, safeMonth - 1, 1);
  const lastDay = new Date(safeYear, safeMonth, 0);
  return {
    start: toISODate(firstDay),
    end: toISODate(lastDay),
  };
}

export function getYearRangeISO(todayISO: string): { start: string; end: string } {
  const [year] = todayISO.split("-").map(Number);
  const safeYear = year || new Date().getFullYear();
  return {
    start: `${safeYear}-01-01`,
    end: `${safeYear}-12-31`,
  };
}

export function formatDateID(isoDate: string): string {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function parsePositiveNumber(raw: string): number {
  const cleaned = raw.replace(/[^0-9.,]/g, "").replace(",", ".");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function formatCommaDigits(raw: string | number): string {
  const digitsOnly = String(raw).replace(/\D/g, "");
  if (!digitsOnly) return "";
  const normalized = digitsOnly.replace(/^0+(?=\d)/, "");
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function parseCurrencyInput(raw: string): number {
  const digitsOnly = raw.replace(/\D/g, "");
  if (!digitsOnly) return 0;
  const parsed = Number.parseInt(digitsOnly, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportDashboardCsv(data: DashboardData): void {
  const rows: string[] = [];
  rows.push("Kategori,Tanggal,Kolom 1,Kolom 2,Kolom 3,Harga/Nominal,Satuan,Jumlah,Total");

  for (const item of data.pemasukan) {
    rows.push(
      [
        "Pemasukan",
        item.tanggal,
        item.konsumen,
        "",
        "",
        item.jumlah,
        "",
        1,
        item.jumlah,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  for (const item of data.pengeluaran) {
    rows.push(
      [
        "Pengeluaran",
        item.tanggal,
        item.namaPengeluaran,
        "",
        "",
        item.jumlah,
        "",
        1,
        item.jumlah,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  for (const item of data.tagihan) {
    rows.push(
      [
        "Hitung Tagihan",
        item.tanggal,
        item.konsumen,
        item.kode,
        item.namaBarang,
        item.harga,
        item.satuan,
        item.jumlah,
        item.total,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  for (const item of data.sambungan) {
    rows.push(
      [
        "Sambungan",
        item.tanggal,
        item.konsumen,
        item.kodeSambungan,
        "",
        item.harga,
        "unit",
        item.jumlah,
        item.jumlah * item.harga,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  for (const item of data.printWarna) {
    rows.push(
      [
        "Print Warna",
        item.tanggal,
        "",
        "",
        "",
        PRINT_WARNA_PRICE,
        "lembar",
        item.jumlahPrintWarna,
        item.jumlahPrintWarna * PRINT_WARNA_PRICE,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  const totalPemasukan = data.pemasukan.reduce((acc, item) => acc + item.jumlah, 0);
  const totalPengeluaran = data.pengeluaran.reduce((acc, item) => acc + item.jumlah, 0);
  const labaKotor = totalPemasukan - totalPengeluaran;
  const totalSambunganNilai = data.sambungan.reduce(
    (acc, item) => acc + item.jumlah * item.harga,
    0,
  );
  const totalSambungan70 = calculateSambunganPersen(totalSambunganNilai);
  const totalSambunganJumlah = data.sambungan.reduce((acc, item) => acc + item.jumlah, 0);
  const totalPrintWarna = data.printWarna.reduce(
    (acc, item) => acc + item.jumlahPrintWarna,
    0,
  );
  const totalPrintWarnaNilai = totalPrintWarna * PRINT_WARNA_PRICE;

  rows.push("");
  rows.push("Ringkasan Rekap,Nilai");
  rows.push(`Pemasukan,${totalPemasukan}`);
  rows.push(`Pengeluaran,${totalPengeluaran}`);
  rows.push(`Laba Kotor,${labaKotor}`);
  rows.push(`Sambungan (Total Nilai),${totalSambunganNilai}`);
  rows.push(`Sambungan (${SAMBUNGAN_PERSEN}%),${totalSambungan70}`);
  rows.push(`Sambungan (Total Jumlah),${totalSambunganJumlah}`);
  rows.push(`Print Warna (Total Nilai),${totalPrintWarnaNilai}`);
  rows.push(`Print Warna (Total Jumlah),${totalPrintWarna}`);

  const csvContent = "\uFEFF" + rows.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `rekap-keuangan-dp-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

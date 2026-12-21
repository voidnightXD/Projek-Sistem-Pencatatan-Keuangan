"use client";

import { useMemo, useState } from "react";
import {
  BUTTON_PRIMARY_CLASS,
  SectionPanel,
} from "@/components/ui/DashboardPrimitives";
import {
  calculateSambunganPersen,
  formatDateID,
  formatNumber,
  formatRupiah,
  getMonthRangeISO,
  getTodayISO,
  getWeekRangeISO,
  getYearRangeISO,
  PRINT_WARNA_PRICE,
  SAMBUNGAN_PERSEN,
} from "@/lib/format";
import type { DashboardData, TabKey } from "@/lib/types";

interface RekapTabProps {
  data: DashboardData;
  onNavigateTab: (tab: TabKey) => void;
  onExportCsv: () => void;
  hasAnyData: boolean;
}

type FilterPeriod = "today" | "week" | "month" | "year" | "custom";

function isWithinRange(
  tanggal: string,
  period: FilterPeriod,
  fromDate: string,
  toDate: string,
  todayISO: string,
  weekRange: { start: string; end: string },
  monthRange: { start: string; end: string },
  yearRange: { start: string; end: string },
): boolean {
  if (!tanggal) return false;
  if (period === "today") return tanggal === todayISO;
  if (period === "week") return tanggal >= weekRange.start && tanggal <= weekRange.end;
  if (period === "month") return tanggal >= monthRange.start && tanggal <= monthRange.end;
  if (period === "year") return tanggal >= yearRange.start && tanggal <= yearRange.end;
  if (fromDate && tanggal < fromDate) return false;
  if (toDate && tanggal > toDate) return false;
  return true;
}

export function RekapTab({
  data,
  onNavigateTab,
  onExportCsv,
  hasAnyData,
}: RekapTabProps) {
  const todayISO = getTodayISO();
  const weekRange = useMemo(() => getWeekRangeISO(todayISO), [todayISO]);
  const monthRange = useMemo(() => getMonthRangeISO(todayISO), [todayISO]);
  const yearRange = useMemo(() => getYearRangeISO(todayISO), [todayISO]);
  const [period, setPeriod] = useState<FilterPeriod>("today");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const activeRangeLabel = useMemo(() => {
    if (period === "today") return formatDateID(todayISO);
    if (period === "week") {
      return `${formatDateID(weekRange.start)} – ${formatDateID(weekRange.end)}`;
    }
    if (period === "month") {
      return `${formatDateID(monthRange.start)} – ${formatDateID(monthRange.end)}`;
    }
    if (period === "year") {
      return `${formatDateID(yearRange.start)} – ${formatDateID(yearRange.end)}`;
    }
    if (fromDate || toDate) {
      return `${fromDate ? formatDateID(fromDate) : "..."} – ${toDate ? formatDateID(toDate) : "..."}`;
    }
    return "Pilih rentang tanggal";
  }, [period, todayISO, weekRange, monthRange, yearRange, fromDate, toDate]);

  const stats = useMemo(() => {
    const filterByPeriod = <T extends { tanggal: string }>(list: T[]) =>
      list.filter((i) =>
        isWithinRange(
          i.tanggal,
          period,
          fromDate,
          toDate,
          todayISO,
          weekRange,
          monthRange,
          yearRange,
        ),
      );

    const pemasukanItems = filterByPeriod(data.pemasukan);
    const pengeluaranItems = filterByPeriod(data.pengeluaran);
    const sambunganItems = filterByPeriod(data.sambungan);
    const printWarnaItems = filterByPeriod(data.printWarna);
    const tagihanItems = filterByPeriod(data.tagihan);

    const totalPemasukan = pemasukanItems.reduce((sum, i) => sum + i.jumlah, 0);
    const totalPengeluaran = pengeluaranItems.reduce((sum, i) => sum + i.jumlah, 0);
    const labaKotor = totalPemasukan - totalPengeluaran;
    const totalSambunganNilai = sambunganItems.reduce(
      (sum, i) => sum + i.jumlah * i.harga,
      0,
    );
    const totalSambungan70 = calculateSambunganPersen(totalSambunganNilai);
    const totalSambunganJumlah = sambunganItems.reduce((sum, i) => sum + i.jumlah, 0);
    const totalPrintWarna = printWarnaItems.reduce(
      (sum, i) => sum + i.jumlahPrintWarna,
      0,
    );
    const totalPrintWarnaNilai = totalPrintWarna * PRINT_WARNA_PRICE;
    const totalTagihan = tagihanItems.reduce((sum, i) => sum + i.total, 0);

    const marginPersen =
      totalPemasukan > 0 ? Math.round((labaKotor / totalPemasukan) * 1000) / 10 : 0;

    return {
      totalPemasukan,
      pemasukanCount: pemasukanItems.length,
      totalPengeluaran,
      pengeluaranCount: pengeluaranItems.length,
      labaKotor,
      marginPersen,
      totalSambunganNilai,
      totalSambungan70,
      totalSambunganJumlah,
      sambunganCount: sambunganItems.length,
      totalPrintWarna,
      totalPrintWarnaNilai,
      printWarnaCount: printWarnaItems.length,
      totalTagihan,
      tagihanCount: tagihanItems.length,
    };
  }, [data, period, fromDate, toDate, todayISO, weekRange, monthRange, yearRange]);

  const maxBarValue = Math.max(
    stats.totalPemasukan,
    stats.totalPengeluaran,
    Math.abs(stats.labaKotor),
    stats.totalSambunganNilai,
    stats.totalPrintWarnaNilai,
    1,
  );

  const isLabaPositif = stats.labaKotor >= 0;

  return (
    <div className="table-scroll space-y-8 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
      {/* Seamless Filter Header */}
      <div className="flex flex-col gap-3 border-b border-neutral-300/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-sm font-semibold tracking-tight text-neutral-900">Rekap</h2>
          <span className="text-xs text-neutral-500 tabular-nums">{activeRangeLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "today", label: "Hari Ini" },
              { key: "week", label: "Minggu Ini" },
              { key: "month", label: "Bulan Ini" },
              { key: "year", label: "Tahun Ini" },
              { key: "custom", label: "Tanggal" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPeriod(opt.key)}
              className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition ${
                period === opt.key
                  ? "bg-[#ed1e2c] text-white hover:bg-[#d41623]"
                  : "border border-transparent text-neutral-600 hover:border-neutral-300 hover:bg-white hover:text-neutral-900"
              }`}
            >
              {opt.label}
            </button>
          ))}

          {period === "custom" ? (
            <div className="flex items-center gap-1.5 pl-1">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="Dari tanggal"
                className="rounded-[3px] border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-700 focus:border-[#ed1e2c] focus:outline-none"
              />
              <span className="text-xs text-neutral-400">-</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                aria-label="Sampai tanggal"
                className="rounded-[3px] border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-700 focus:border-[#ed1e2c] focus:outline-none"
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Unified Metric Strip */}
      <div className="grid divide-y divide-neutral-200 rounded-[3px] border border-neutral-200 bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-5">
        <button
          type="button"
          onClick={() => onNavigateTab("pemasukan")}
          className="px-4 py-4 text-left transition-colors hover:bg-neutral-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-600">Pemasukan</span>
            <span className="text-[11px] text-neutral-400 tabular-nums">{stats.pemasukanCount}</span>
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-neutral-900 tabular-nums">
            {formatRupiah(stats.totalPemasukan)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("pengeluaran")}
          className="px-4 py-4 text-left transition-colors hover:bg-neutral-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-600">Pengeluaran</span>
            <span className="text-[11px] text-neutral-400 tabular-nums">{stats.pengeluaranCount}</span>
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-neutral-900 tabular-nums">
            {formatRupiah(stats.totalPengeluaran)}
          </p>
        </button>

        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-700">Laba Kotor</span>
            <span className="text-[11px] font-medium text-neutral-400 tabular-nums">
              {stats.marginPersen}%
            </span>
          </div>
          <p
            className={`mt-2 text-lg font-bold tracking-tight tabular-nums ${
              isLabaPositif ? "text-neutral-900" : "text-[#ed1e2c]"
            }`}
          >
            {formatRupiah(stats.labaKotor)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab("sambungan")}
          className="px-4 py-4 text-left transition-colors hover:bg-neutral-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-600">Sambungan</span>
            <span className="text-[11px] text-neutral-400 tabular-nums">
              {formatNumber(stats.totalSambunganJumlah)}
            </span>
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-neutral-900 tabular-nums">
            {formatRupiah(stats.totalSambunganNilai)}
          </p>
          <p className="mt-1 text-[11px] font-medium text-neutral-500 tabular-nums">
            {SAMBUNGAN_PERSEN}%: {formatRupiah(stats.totalSambungan70)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("print-warna")}
          className="px-4 py-4 text-left transition-colors hover:bg-neutral-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-600">Print Warna</span>
            <span className="text-[11px] text-neutral-400 tabular-nums">
              {formatNumber(stats.totalPrintWarna)} lembar
            </span>
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-neutral-900 tabular-nums">
            {formatRupiah(stats.totalPrintWarnaNilai)}
          </p>
        </button>
      </div>

      {/* Breakdown & Table */}
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6 lg:border-r lg:border-neutral-300/70 lg:pr-10">
          <SectionPanel title="Perbandingan">
            <div className="space-y-4 rounded-[3px] border border-neutral-200 bg-white p-5">
              {[
                {
                  label: "Pemasukan",
                  value: stats.totalPemasukan,
                  display: formatRupiah(stats.totalPemasukan),
                  color: "bg-neutral-900",
                },
                {
                  label: "Pengeluaran",
                  value: stats.totalPengeluaran,
                  display: formatRupiah(stats.totalPengeluaran),
                  color: "bg-neutral-500",
                },
                {
                  label: "Laba Kotor",
                  value: Math.max(0, stats.labaKotor),
                  display: formatRupiah(stats.labaKotor),
                  color: isLabaPositif ? "bg-neutral-700" : "bg-neutral-400",
                },
                {
                  label: "Sambungan",
                  value: stats.totalSambunganNilai,
                  display: formatRupiah(stats.totalSambunganNilai),
                  color: "bg-neutral-400",
                },
                {
                  label: `Sambungan (${SAMBUNGAN_PERSEN}%)`,
                  value: stats.totalSambungan70,
                  display: formatRupiah(stats.totalSambungan70),
                  color: "bg-neutral-300",
                },
                {
                  label: "Print Warna",
                  value: stats.totalPrintWarnaNilai,
                  display: formatRupiah(stats.totalPrintWarnaNilai),
                  color: "bg-neutral-300",
                },
              ].map((bar) => {
                const widthPct = Math.min(100, Math.round((bar.value / maxBarValue) * 100));
                return (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-neutral-600">{bar.label}</span>
                      <span className="font-semibold text-neutral-900 tabular-nums">{bar.display}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionPanel>
        </div>

        <div className="lg:col-span-6">
          <SectionPanel title="Detail">
            <div className="overflow-x-auto rounded-[3px] border border-neutral-200 bg-white">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    <th className="px-4 py-2.5 text-left">Pos</th>
                    <th className="py-2.5 text-right">Volume</th>
                    <th className="py-2.5 pr-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  <tr>
                    <td className="px-4 py-3 font-medium text-neutral-800">Pemasukan</td>
                    <td className="py-3 text-right text-xs text-neutral-500 tabular-nums">
                      {stats.pemasukanCount}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-neutral-900 tabular-nums">
                      {formatRupiah(stats.totalPemasukan)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-neutral-800">Pengeluaran</td>
                    <td className="py-3 text-right text-xs text-neutral-500 tabular-nums">
                      {stats.pengeluaranCount}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-neutral-700 tabular-nums">
                      {formatRupiah(stats.totalPengeluaran)}
                    </td>
                  </tr>
                  <tr className="bg-neutral-50">
                    <td className="px-4 py-3 font-semibold text-neutral-900">Laba Kotor</td>
                    <td className="py-3 text-right text-xs text-neutral-500 tabular-nums">
                      {stats.marginPersen}%
                    </td>
                    <td
                      className={`py-3 pr-4 text-right font-bold tabular-nums ${
                        isLabaPositif ? "text-neutral-900" : "text-[#ed1e2c]"
                      }`}
                    >
                      {formatRupiah(stats.labaKotor)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-neutral-800">Sambungan</td>
                    <td className="py-3 text-right text-xs text-neutral-500 tabular-nums">
                      {formatNumber(stats.totalSambunganJumlah)}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-neutral-800 tabular-nums">
                      {formatRupiah(stats.totalSambunganNilai)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-neutral-600">
                      Sambungan ({SAMBUNGAN_PERSEN}%)
                    </td>
                    <td className="py-3 text-right text-xs text-neutral-400 tabular-nums">
                      {SAMBUNGAN_PERSEN}% dari total
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-neutral-800 tabular-nums">
                      {formatRupiah(stats.totalSambungan70)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-neutral-800">Print Warna</td>
                    <td className="py-3 text-right text-xs text-neutral-500 tabular-nums">
                      {formatNumber(stats.totalPrintWarna)} lembar
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-neutral-800 tabular-nums">
                      {formatRupiah(stats.totalPrintWarnaNilai)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-neutral-500">Hitung Tagihan</td>
                    <td className="py-3 text-right text-xs text-neutral-400 tabular-nums">
                      {stats.tagihanCount}
                    </td>
                    <td className="py-3 pr-4 text-right font-medium text-neutral-700 tabular-nums">
                      {formatRupiah(stats.totalTagihan)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </SectionPanel>
        </div>
      </div>

      {/* Bottom Corner Export Action */}
      <div className="flex justify-end border-t border-neutral-300/70 pt-4">
        <button
          type="button"
          onClick={onExportCsv}
          disabled={!hasAnyData}
          className={`${BUTTON_PRIMARY_CLASS} inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium`}
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4"
            />
          </svg>
          Ekspor CSV
        </button>
      </div>
    </div>
  );
}

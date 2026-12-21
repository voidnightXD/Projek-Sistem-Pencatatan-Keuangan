"use client";

import { useMemo, useState } from "react";
import {
  BUTTON_PRIMARY_CLASS,
  BUTTON_SECONDARY_CLASS,
  DateFilterBar,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  RowActions,
  SearchInput,
  SectionPanel,
} from "@/components/ui/DashboardPrimitives";
import {
  formatDateID,
  formatNumber,
  formatRupiah,
  getTodayISO,
  parsePositiveNumber,
  PRINT_WARNA_PRICE,
} from "@/lib/format";
import type { PrintWarnaItem } from "@/lib/types";

interface PrintWarnaTabProps {
  items: PrintWarnaItem[];
  onAdd: (payload: Omit<PrintWarnaItem, "id" | "createdAt">) => void;
  onUpdate: (id: string, payload: Omit<PrintWarnaItem, "id" | "createdAt">) => void;
  onDelete: (id: string) => void;
}

export function PrintWarnaTab({ items, onAdd, onUpdate, onDelete }: PrintWarnaTabProps) {
  const [jumlahRaw, setJumlahRaw] = useState("");
  const [tanggal, setTanggal] = useState(getTodayISO);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(getTodayISO);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const jumlah = parsePositiveNumber(jumlahRaw);
  const liveSubtotal = jumlah * PRINT_WARNA_PRICE;

  const dateItems = useMemo(() => {
    if (!selectedDate) return items;
    return items.filter((item) => item.tanggal === selectedDate);
  }, [items, selectedDate]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? dateItems.filter(
          (item) =>
            item.tanggal.includes(q) ||
            formatDateID(item.tanggal).toLowerCase().includes(q) ||
            String(item.jumlahPrintWarna).includes(q),
        )
      : dateItems;
    return [...list].sort(
      (a, b) =>
        a.tanggal.localeCompare(b.tanggal) ||
        a.createdAt.localeCompare(b.createdAt),
    );
  }, [dateItems, search]);

  const totalByDate = useMemo(() => {
    const totalJumlah = dateItems.reduce((sum, item) => sum + item.jumlahPrintWarna, 0);
    return {
      jumlah: totalJumlah,
      nilai: totalJumlah * PRINT_WARNA_PRICE,
    };
  }, [dateItems]);

  function resetForm() {
    setJumlahRaw("");
    setTanggal(getTodayISO());
    setEditingId(null);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const jumlahPrintWarna = parsePositiveNumber(jumlahRaw);
    if (jumlahPrintWarna <= 0) {
      setError("Jumlah Print Warna harus lebih dari 0.");
      return;
    }

    const payload: Omit<PrintWarnaItem, "id" | "createdAt"> = {
      jumlahPrintWarna,
      tanggal: tanggal || getTodayISO(),
    };

    if (editingId) {
      onUpdate(editingId, payload);
    } else {
      onAdd(payload);
    }
    if (selectedDate && selectedDate !== payload.tanggal) {
      setSelectedDate(payload.tanggal);
    }
    resetForm();
  }

  function startEdit(item: PrintWarnaItem) {
    setEditingId(item.id);
    setJumlahRaw(String(item.jumlahPrintWarna));
    setTanggal(item.tanggal);
    setError(null);
  }

  return (
    <div className="grid gap-8 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
      <div className="lg:col-span-4 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-neutral-300/70 lg:pr-8">
        <SectionPanel title={editingId ? "Edit Print Warna" : "Input Print Warna"}>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={LABEL_CLASS}>Jumlah Print Warna</label>
              <input
                type="number"
                min="0"
                step="any"
                value={jumlahRaw}
                onChange={(e) => setJumlahRaw(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Tanggal</label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex items-center justify-between rounded-[3px] border border-neutral-200 bg-white px-3.5 py-2.5">
              <span className="text-xs font-medium text-neutral-600">
                Subtotal ({formatRupiah(PRINT_WARNA_PRICE)})
              </span>
              <span className="text-sm font-bold text-neutral-900 tabular-nums">
                {formatRupiah(liveSubtotal)}
              </span>
            </div>

            {error ? (
              <p className="rounded-[3px] border border-[#ed1e2c]/30 bg-white px-3 py-2 text-xs font-medium text-[#ed1e2c]">
                {error}
              </p>
            ) : null}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className={`${BUTTON_PRIMARY_CLASS} flex-1 px-4 py-2 text-sm font-medium`}
              >
                {editingId ? "Simpan" : "Tambah Print Warna"}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className={`${BUTTON_SECONDARY_CLASS} px-3.5 py-2 text-sm font-medium`}
                >
                  Batal
                </button>
              ) : null}
            </div>
          </form>

          <div className="mt-6 rounded-[3px] border border-neutral-200 bg-white px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-neutral-500">Total Print Warna</p>
              <span className="text-[11px] font-medium text-neutral-400">
                {selectedDate ? formatDateID(selectedDate) : "Semua Tanggal"}
              </span>
            </div>
            <p className="mt-1 text-xl font-bold tracking-tight text-neutral-900 tabular-nums">
              {formatRupiah(totalByDate.nilai)}
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 tabular-nums">
              {formatNumber(totalByDate.jumlah)} lembar
            </p>
          </div>
        </SectionPanel>
      </div>

      <div className="lg:col-span-8 lg:flex lg:min-h-0 lg:flex-col">
        <SectionPanel
          title="Riwayat Print Warna"
          className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"
          bodyClassName="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"
          badge={
            <span className="rounded-[3px] border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-neutral-700 tabular-nums">
              {filteredItems.length}
            </span>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <DateFilterBar
                selectedDate={selectedDate}
                onChange={setSelectedDate}
                ariaLabel="Filter tanggal print warna"
              />
              <SearchInput value={search} onChange={setSearch} ariaLabel="Cari print warna" />
            </div>
          }
        >
          <div className="table-scroll max-h-[460px] overflow-auto rounded-[3px] border border-neutral-200 bg-white lg:max-h-full">
            <table className="w-full min-w-[440px] border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-neutral-50">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-12 border-b border-neutral-200 bg-neutral-50 px-4 py-2.5 text-center">No</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 pr-3">Tanggal</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 px-3 text-center">Jumlah</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 pr-3 text-right">Total</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 pr-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-2">
                      <EmptyState
                        title={
                          search
                            ? "Tidak ditemukan"
                            : selectedDate
                              ? `Belum ada data pada ${formatDateID(selectedDate)}`
                              : "Belum ada data"
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item, idx) => (
                    <tr key={item.id} className="transition-colors hover:bg-neutral-50">
                      <td className="px-4 py-3 text-center text-xs text-neutral-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 pr-3 text-xs text-neutral-500 whitespace-nowrap">
                        {formatDateID(item.tanggal)}
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-neutral-800 tabular-nums">
                        {formatNumber(item.jumlahPrintWarna)}
                      </td>
                      <td className="py-3 pr-3 text-right font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(item.jumlahPrintWarna * PRINT_WARNA_PRICE)}
                      </td>
                      <td className="py-3 pr-4 text-right whitespace-nowrap">
                        <RowActions
                          label={`Print Warna ${formatDateID(item.tanggal)}`}
                          onEdit={() => startEdit(item)}
                          onDelete={() => {
                            if (editingId === item.id) resetForm();
                            onDelete(item.id);
                          }}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SectionPanel>
      </div>
    </div>
  );
}

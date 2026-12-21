"use client";

import { useMemo, useState } from "react";
import {
  BUTTON_PRIMARY_CLASS,
  BUTTON_SECONDARY_CLASS,
  CurrencyInput,
  DateFilterBar,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  RowActions,
  SearchInput,
  SectionPanel,
  SmartNameInput,
} from "@/components/ui/DashboardPrimitives";
import {
  calculateSambunganPersen,
  formatCommaDigits,
  formatDateID,
  formatNumber,
  formatRupiah,
  getTodayISO,
  parseCurrencyInput,
  parsePositiveNumber,
  SAMBUNGAN_PERSEN,
} from "@/lib/format";
import type { SambunganItem } from "@/lib/types";

interface SambunganTabProps {
  items: SambunganItem[];
  onAdd: (payload: Omit<SambunganItem, "id" | "createdAt">) => void;
  onUpdate: (id: string, payload: Omit<SambunganItem, "id" | "createdAt">) => void;
  onDelete: (id: string) => void;
}

type SambunganCode = "1" | "2" | "C";

const SAMBUNGAN_PRESETS: Record<"1" | "2", number> = {
  "1": 4000,
  "2": 5000,
};

const CODE_OPTIONS: { code: SambunganCode; label: string; hint: string }[] = [
  { code: "1", label: "1", hint: "Rp 4.000" },
  { code: "2", label: "2", hint: "Rp 5.000" },
  { code: "C", label: "C", hint: "Custom" },
];

export function SambunganTab({ items, onAdd, onUpdate, onDelete }: SambunganTabProps) {
  const [konsumen, setKonsumen] = useState("");
  const [kodeSambungan, setKodeSambungan] = useState<SambunganCode>("1");
  const [jumlahRaw, setJumlahRaw] = useState("");
  const [hargaRaw, setHargaRaw] = useState(() => formatCommaDigits(SAMBUNGAN_PRESETS["1"]));
  const [tanggal, setTanggal] = useState(getTodayISO);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(getTodayISO);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const jumlah = parsePositiveNumber(jumlahRaw);
  const harga = parseCurrencyInput(hargaRaw);
  const liveSubtotal = jumlah * harga;

  const dateItems = useMemo(() => {
    if (!selectedDate) return items;
    return items.filter((item) => item.tanggal === selectedDate);
  }, [items, selectedDate]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? dateItems.filter(
          (item) =>
            item.konsumen.toLowerCase().includes(q) ||
            item.kodeSambungan.toLowerCase().includes(q),
        )
      : dateItems;
    return [...list].sort(
      (a, b) =>
        a.tanggal.localeCompare(b.tanggal) ||
        a.createdAt.localeCompare(b.createdAt),
    );
  }, [dateItems, search]);

  const totalNilaiByDate = useMemo(
    () => dateItems.reduce((sum, item) => sum + item.jumlah * item.harga, 0),
    [dateItems],
  );
  const totalNilai70ByDate = useMemo(
    () => calculateSambunganPersen(totalNilaiByDate),
    [totalNilaiByDate],
  );

  const konsumenSuggestions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      const cleaned = item.konsumen.trim();
      const key = cleaned.toLowerCase();
      if (cleaned && !map.has(key)) {
        map.set(key, cleaned);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "id"));
  }, [items]);

  function handleSelectCode(code: SambunganCode) {
    setKodeSambungan(code);
    if (code === "1" || code === "2") {
      setHargaRaw(formatCommaDigits(SAMBUNGAN_PRESETS[code]));
    } else if (kodeSambungan !== "C") {
      setHargaRaw("");
    }
    setError(null);
  }

  function resetForm() {
    setKonsumen("");
    setKodeSambungan("1");
    setJumlahRaw("");
    setHargaRaw(formatCommaDigits(SAMBUNGAN_PRESETS["1"]));
    setTanggal(getTodayISO());
    setEditingId(null);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!konsumen.trim()) {
      setError("Nama konsumen wajib diisi.");
      return;
    }
    if (jumlah <= 0) {
      setError("Jumlah harus lebih dari 0.");
      return;
    }
    if (harga <= 0) {
      setError("Harga harus lebih dari 0.");
      return;
    }

    const payload: Omit<SambunganItem, "id" | "createdAt"> = {
      konsumen: konsumen.trim(),
      kodeSambungan,
      jumlah,
      harga,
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

  function startEdit(item: SambunganItem) {
    const normalized = item.kodeSambungan.trim().toUpperCase();
    const resolvedCode: SambunganCode =
      normalized === "1" || normalized === "2" ? normalized : "C";

    setEditingId(item.id);
    setKonsumen(item.konsumen);
    setKodeSambungan(resolvedCode);
    setJumlahRaw(String(item.jumlah));
    setHargaRaw(
      resolvedCode === "C"
        ? formatCommaDigits(item.harga)
        : formatCommaDigits(SAMBUNGAN_PRESETS[resolvedCode]),
    );
    setTanggal(item.tanggal);
    setError(null);
  }

  return (
    <div className="grid gap-8 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
      <div className="lg:col-span-4 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-neutral-300/70 lg:pr-8">
        <SectionPanel title={editingId ? "Edit Sambungan" : "Input Sambungan"}>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={LABEL_CLASS}>Konsumen</label>
              <SmartNameInput
                value={konsumen}
                onChange={setKonsumen}
                suggestions={konsumenSuggestions}
                ariaLabel="Konsumen"
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Kode Sambungan</label>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Kode Sambungan">
                {CODE_OPTIONS.map((opt) => {
                  const active = kodeSambungan === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => handleSelectCode(opt.code)}
                      aria-pressed={active}
                      className={`flex flex-col items-center justify-center rounded-[3px] border px-2 py-2 text-center transition ${
                        active
                          ? "border-[#ed1e2c] bg-[#ed1e2c] text-white"
                          : "border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50"
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold">{opt.label}</span>
                      <span
                        className={`mt-0.5 text-[10px] ${
                          active ? "text-white/80" : "text-neutral-400"
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Jumlah</label>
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
                <label className={LABEL_CLASS}>
                  Harga (Rp){kodeSambungan !== "C" ? " · Auto" : ""}
                </label>
                <CurrencyInput
                  value={hargaRaw}
                  onChange={setHargaRaw}
                  readOnly={kodeSambungan !== "C"}
                  ariaLabel="Harga (Rp)"
                />
              </div>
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
              <span className="text-xs font-medium text-neutral-600">Subtotal</span>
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
                {editingId ? "Simpan" : "Tambah Sambungan"}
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
              <p className="text-xs font-medium text-neutral-500">Total Sambungan</p>
              <span className="text-[11px] font-medium text-neutral-400">
                {selectedDate ? formatDateID(selectedDate) : "Semua Tanggal"}
              </span>
            </div>
            <p className="mt-1 text-xl font-bold tracking-tight text-neutral-900 tabular-nums">
              {formatRupiah(totalNilaiByDate)}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5">
              <p className="text-xs font-medium text-neutral-500">
                Sambungan ({SAMBUNGAN_PERSEN}%)
              </p>
              <p className="text-base font-bold tracking-tight text-neutral-900 tabular-nums">
                {formatRupiah(totalNilai70ByDate)}
              </p>
            </div>
          </div>
        </SectionPanel>
      </div>

      <div className="lg:col-span-8 lg:flex lg:min-h-0 lg:flex-col">
        <SectionPanel
          title="Daftar Sambungan"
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
                ariaLabel="Filter tanggal sambungan"
              />
              <SearchInput value={search} onChange={setSearch} ariaLabel="Cari sambungan" />
            </div>
          }
        >
          <div className="table-scroll max-h-[460px] overflow-auto rounded-[3px] border border-neutral-200 bg-white lg:max-h-full">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-neutral-50">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="border-b border-neutral-200 bg-neutral-50 px-4 py-2.5">Tanggal</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 pr-3">Konsumen</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 px-3 text-center">Kode Sambungan</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 px-3 text-center">Jumlah</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 pr-3 text-right">Harga</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 pr-3 text-right">Total</th>
                  <th className="border-b border-neutral-200 bg-neutral-50 py-2.5 pr-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-2">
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
                  filteredItems.map((item) => (
                    <tr key={item.id} className="transition-colors hover:bg-neutral-50">
                      <td className="px-4 py-3 text-xs text-neutral-500 whitespace-nowrap">
                        {formatDateID(item.tanggal)}
                      </td>
                      <td className="py-3 pr-3 font-medium text-neutral-900">{item.konsumen}</td>
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex min-w-[24px] items-center justify-center rounded-[3px] bg-neutral-100 px-1.5 py-0.5 font-mono text-xs font-medium text-neutral-700">
                          {item.kodeSambungan}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-neutral-800 tabular-nums">
                        {formatNumber(item.jumlah)}
                      </td>
                      <td className="py-3 pr-3 text-right text-neutral-600 tabular-nums whitespace-nowrap">
                        {formatRupiah(item.harga)}
                      </td>
                      <td className="py-3 pr-3 text-right font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(item.jumlah * item.harga)}
                      </td>
                      <td className="py-3 pr-4 text-right whitespace-nowrap">
                        <RowActions
                          label={item.kodeSambungan}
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

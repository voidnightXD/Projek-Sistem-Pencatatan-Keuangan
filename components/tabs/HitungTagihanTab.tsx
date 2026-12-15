"use client";

import { useMemo, useState } from "react";
import {
  CurrencyInput,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  RowActions,
  SearchInput,
  SectionPanel,
} from "@/components/ui/DashboardPrimitives";
import {
  createId,
  formatCommaDigits,
  formatDateID,
  formatNumber,
  formatRupiah,
  getTodayISO,
  getWeekRangeISO,
  parseCurrencyInput,
  parsePositiveNumber,
  shiftISODate,
} from "@/lib/format";
import type { TagihanItem } from "@/lib/types";

interface HitungTagihanTabProps {
  items: TagihanItem[];
  onAddMany: (payloads: Omit<TagihanItem, "id" | "createdAt">[]) => void;
  onUpdate: (id: string, payload: Omit<TagihanItem, "id" | "createdAt">) => void;
  onDelete: (id: string) => void;
  onRecordToPemasukan: (konsumen: string, total: number) => void;
}

type TagihanCode = "P" | "PL" | "S1" | "S2" | "SC" | "W";

interface TagihanCodePreset {
  code: TagihanCode;
  namaBarang: string;
  harga: number | null;
  satuan: string;
}

const TAGIHAN_PRESETS: Record<TagihanCode, TagihanCodePreset> = {
  P: { code: "P", namaBarang: "Plot", harga: 15000, satuan: "lembar" },
  PL: { code: "PL", namaBarang: "Plumpung", harga: 5000, satuan: "lembar" },
  S1: { code: "S1", namaBarang: "Sambung 1", harga: 4000, satuan: "unit" },
  S2: { code: "S2", namaBarang: "Sambung 2", harga: 5000, satuan: "unit" },
  SC: { code: "SC", namaBarang: "S Custom", harga: null, satuan: "unit" },
  W: { code: "W", namaBarang: "Warna", harga: 3000, satuan: "lembar" },
};

const CODE_LIST: TagihanCodePreset[] = [
  TAGIHAN_PRESETS.P,
  TAGIHAN_PRESETS.PL,
  TAGIHAN_PRESETS.S1,
  TAGIHAN_PRESETS.S2,
  TAGIHAN_PRESETS.SC,
  TAGIHAN_PRESETS.W,
];

interface DraftTagihanItem {
  localId: string;
  kode: TagihanCode;
  namaBarang: string;
  harga: number;
  satuan: string;
  jumlah: number;
  total: number;
}

interface KonsumenGroup {
  key: string;
  konsumen: string;
  items: TagihanItem[];
  total: number;
}

export function HitungTagihanTab({
  items,
  onAddMany,
  onUpdate,
  onDelete,
  onRecordToPemasukan,
}: HitungTagihanTabProps) {
  const [konsumen, setKonsumen] = useState("");
  const [kode, setKode] = useState<TagihanCode>("P");
  const [namaBarang, setNamaBarang] = useState(TAGIHAN_PRESETS.P.namaBarang);
  const [hargaRaw, setHargaRaw] = useState(() =>
    formatCommaDigits(TAGIHAN_PRESETS.P.harga ?? 0),
  );
  const [jumlahRaw, setJumlahRaw] = useState("");
  const [tanggal, setTanggal] = useState(getTodayISO);
  const [draftItems, setDraftItems] = useState<DraftTagihanItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [weekAnchorDate, setWeekAnchorDate] = useState(getTodayISO);
  const [search, setSearch] = useState("");
  const [selectedKonsumen, setSelectedKonsumen] = useState<string>("ALL");
  const [error, setError] = useState<string | null>(null);

  const harga = parseCurrencyInput(hargaRaw);
  const jumlah = parsePositiveNumber(jumlahRaw);
  const liveTotal = harga * jumlah;

  const weekRange = useMemo(() => getWeekRangeISO(weekAnchorDate), [weekAnchorDate]);
  const currentWeekRange = useMemo(() => getWeekRangeISO(getTodayISO()), []);
  const isCurrentWeek =
    weekRange.start === currentWeekRange.start && weekRange.end === currentWeekRange.end;

  const weekItems = useMemo(
    () =>
      items.filter(
        (item) => item.tanggal >= weekRange.start && item.tanggal <= weekRange.end,
      ),
    [items, weekRange],
  );

  const totalWeekTagihan = useMemo(
    () => weekItems.reduce((sum, item) => sum + item.total, 0),
    [weekItems],
  );

  const allKonsumenList = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      const key = item.konsumen.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, item.konsumen.trim());
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "id"));
  }, [items]);

  const weekKonsumenList = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of weekItems) {
      const key = item.konsumen.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, item.konsumen.trim());
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "id"));
  }, [weekItems]);

  const consumerGroups = useMemo<KonsumenGroup[]>(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<string, KonsumenGroup>();

    for (const item of weekItems) {
      const key = item.konsumen.trim().toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
        existing.total += item.total;
      } else {
        map.set(key, {
          key,
          konsumen: item.konsumen.trim(),
          items: [item],
          total: item.total,
        });
      }
    }

    const groups = Array.from(map.values()).map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    }));

    return groups
      .filter((group) => {
        if (
          selectedKonsumen !== "ALL" &&
          group.key !== selectedKonsumen.trim().toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        if (group.konsumen.toLowerCase().includes(q)) return true;
        return group.items.some(
          (item) =>
            item.kode.toLowerCase().includes(q) ||
            item.namaBarang.toLowerCase().includes(q),
        );
      })
      .map((group) => {
        if (!q || group.konsumen.toLowerCase().includes(q)) return group;
        const matchedItems = group.items.filter(
          (item) =>
            item.kode.toLowerCase().includes(q) ||
            item.namaBarang.toLowerCase().includes(q),
        );
        return {
          ...group,
          items: matchedItems,
          total: matchedItems.reduce((sum, i) => sum + i.total, 0),
        };
      });
  }, [weekItems, search, selectedKonsumen]);

  const totalItemsCount = useMemo(
    () => consumerGroups.reduce((sum, group) => sum + group.items.length, 0),
    [consumerGroups],
  );

  const draftTotal = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.total, 0),
    [draftItems],
  );

  function handleSelectCode(nextCode: TagihanCode) {
    const preset = TAGIHAN_PRESETS[nextCode];
    setKode(nextCode);
    setNamaBarang(preset.namaBarang);
    if (preset.harga !== null) {
      setHargaRaw(formatCommaDigits(preset.harga));
    } else if (kode !== "SC") {
      setHargaRaw("");
    }
    setError(null);
  }

  function resetItemFields() {
    setKode("P");
    setNamaBarang(TAGIHAN_PRESETS.P.namaBarang);
    setHargaRaw(formatCommaDigits(TAGIHAN_PRESETS.P.harga ?? 0));
    setJumlahRaw("");
  }

  function resetForm(keepKonsumen = false) {
    if (!keepKonsumen) setKonsumen("");
    resetItemFields();
    setTanggal(getTodayISO());
    setDraftItems([]);
    setEditingId(null);
    setError(null);
  }

  function handleAddToDraft() {
    if (!namaBarang.trim()) {
      setError("Nama barang wajib diisi.");
      return;
    }
    if (harga <= 0) {
      setError("Harga harus lebih dari 0.");
      return;
    }
    if (jumlah <= 0) {
      setError("Jumlah harus lebih dari 0.");
      return;
    }

    setDraftItems((prev) => [
      ...prev,
      {
        localId: createId("draft"),
        kode,
        namaBarang: namaBarang.trim(),
        harga,
        satuan: TAGIHAN_PRESETS[kode].satuan,
        jumlah,
        total: harga * jumlah,
      },
    ]);
    resetItemFields();
    setError(null);
  }

  function handleRemoveDraft(localId: string) {
    setDraftItems((prev) => prev.filter((item) => item.localId !== localId));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedKonsumen = konsumen.trim();
    if (!trimmedKonsumen) {
      setError("Nama konsumen wajib diisi.");
      return;
    }

    const targetTanggal = tanggal || getTodayISO();

    if (editingId) {
      if (!namaBarang.trim()) {
        setError("Nama barang wajib diisi.");
        return;
      }
      if (harga <= 0) {
        setError("Harga harus lebih dari 0.");
        return;
      }
      if (jumlah <= 0) {
        setError("Jumlah harus lebih dari 0.");
        return;
      }

      onUpdate(editingId, {
        konsumen: trimmedKonsumen,
        kode,
        namaBarang: namaBarang.trim(),
        harga,
        satuan: TAGIHAN_PRESETS[kode].satuan,
        jumlah,
        total: harga * jumlah,
        tanggal: targetTanggal,
      });
      if (targetTanggal < weekRange.start || targetTanggal > weekRange.end) {
        setWeekAnchorDate(targetTanggal);
      }
      resetForm(false);
      return;
    }

    const itemsToSave: Omit<TagihanItem, "id" | "createdAt">[] = draftItems.map(
      (item) => ({
        konsumen: trimmedKonsumen,
        kode: item.kode,
        namaBarang: item.namaBarang,
        harga: item.harga,
        satuan: item.satuan,
        jumlah: item.jumlah,
        total: item.total,
        tanggal: targetTanggal,
      }),
    );

    const hasPendingCurrentItem = jumlahRaw.trim() !== "" || draftItems.length === 0;
    if (hasPendingCurrentItem) {
      if (!namaBarang.trim()) {
        setError("Nama barang wajib diisi.");
        return;
      }
      if (harga <= 0) {
        setError("Harga harus lebih dari 0.");
        return;
      }
      if (jumlah <= 0) {
        setError("Jumlah harus lebih dari 0.");
        return;
      }
      itemsToSave.push({
        konsumen: trimmedKonsumen,
        kode,
        namaBarang: namaBarang.trim(),
        harga,
        satuan: TAGIHAN_PRESETS[kode].satuan,
        jumlah,
        total: harga * jumlah,
        tanggal: targetTanggal,
      });
    }

    onAddMany(itemsToSave);
    if (targetTanggal < weekRange.start || targetTanggal > weekRange.end) {
      setWeekAnchorDate(targetTanggal);
    }
    resetForm(false);
  }

  function startEdit(item: TagihanItem) {
    const normalized = item.kode.trim().toUpperCase();
    const resolvedCode: TagihanCode =
      normalized === "P" ||
      normalized === "PL" ||
      normalized === "S1" ||
      normalized === "S2" ||
      normalized === "SC" ||
      normalized === "W"
        ? normalized
        : "SC";
    const presetPrice = TAGIHAN_PRESETS[resolvedCode].harga;

    setEditingId(item.id);
    setDraftItems([]);
    setKonsumen(item.konsumen);
    setKode(resolvedCode);
    setNamaBarang(item.namaBarang);
    setHargaRaw(formatCommaDigits(presetPrice ?? item.harga));
    setJumlahRaw(String(item.jumlah));
    setTanggal(item.tanggal);
    setError(null);
  }

  function selectConsumerForInput(consumerName: string) {
    setEditingId(null);
    setKonsumen(consumerName);
    setError(null);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4 lg:border-r lg:border-neutral-200 lg:pr-8">
        <SectionPanel title={editingId ? "Edit Item Tagihan" : "Hitung Tagihan"}>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Konsumen</label>
                <input
                  type="text"
                  list="konsumen-suggestions"
                  value={konsumen}
                  onChange={(e) => setKonsumen(e.target.value)}
                  className={INPUT_CLASS}
                />
                <datalist id="konsumen-suggestions">
                  {allKonsumenList.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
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
            </div>

            <div>
              <label className={LABEL_CLASS}>Kode</label>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Kode Tagihan">
                {CODE_LIST.map((preset) => {
                  const active = kode === preset.code;
                  return (
                    <button
                      key={preset.code}
                      type="button"
                      onClick={() => handleSelectCode(preset.code)}
                      aria-pressed={active}
                      className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition ${
                        active
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50"
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold">{preset.code}</span>
                      <span
                        className={`mt-0.5 truncate max-w-full text-[10px] leading-tight ${
                          active ? "text-neutral-300" : "text-neutral-400"
                        }`}
                      >
                        {preset.namaBarang}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Nama Barang</label>
              <input
                type="text"
                value={namaBarang}
                onChange={(e) => setNamaBarang(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className={LABEL_CLASS}>
                  Harga{kode !== "SC" ? " · Auto" : ""}
                </label>
                <CurrencyInput
                  value={hargaRaw}
                  onChange={setHargaRaw}
                  readOnly={kode !== "SC"}
                  ariaLabel="Harga (Rp)"
                />
              </div>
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
                <label className={LABEL_CLASS}>Subtotal</label>
                <div className="flex h-[38px] items-center justify-end rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 text-xs font-bold text-neutral-900 tabular-nums">
                  {formatRupiah(liveTotal)}
                </div>
              </div>
            </div>

            {!editingId ? (
              <button
                type="button"
                onClick={handleAddToDraft}
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-50"
              >
                + Tambah Item ke Daftar
              </button>
            ) : null}

            {!editingId && draftItems.length > 0 ? (
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    Daftar Input ({draftItems.length} item)
                  </span>
                  <span className="text-xs font-bold text-neutral-900 tabular-nums">
                    {formatRupiah(draftTotal)}
                  </span>
                </div>
                <ul className="divide-y divide-neutral-200/70">
                  {draftItems.map((item) => (
                    <li
                      key={item.localId}
                      className="flex items-center justify-between gap-2 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="mr-1.5 rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-neutral-700 border border-neutral-200">
                          {item.kode}
                        </span>
                        <span className="font-medium text-neutral-800">
                          {item.namaBarang}
                        </span>{" "}
                        <span className="text-neutral-500 tabular-nums">
                          × {formatNumber(item.jumlah)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-neutral-900 tabular-nums">
                          {formatRupiah(item.total)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDraft(item.localId)}
                          aria-label={`Hapus ${item.namaBarang}`}
                          className="rounded px-1.5 py-0.5 text-[11px] text-neutral-400 hover:bg-neutral-200 hover:text-neutral-900"
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {error ? (
              <p className="rounded-lg border border-neutral-300 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-900">
                {error}
              </p>
            ) : null}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
              >
                {editingId
                  ? "Simpan"
                  : draftItems.length > 0
                    ? "Simpan Tagihan"
                    : "Tambahkan"}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={() => resetForm(false)}
                  className="rounded-lg bg-neutral-100 px-3.5 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-200"
                >
                  Batal
                </button>
              ) : null}
            </div>
          </form>

          <div className="mt-6 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-neutral-500">Total Tagihan</p>
              <span className="text-[11px] font-medium text-neutral-400">
                {formatDateID(weekRange.start)} – {formatDateID(weekRange.end)}
              </span>
            </div>
            <p className="mt-1 text-xl font-bold tracking-tight text-neutral-900 tabular-nums">
              {formatRupiah(totalWeekTagihan)}
            </p>
          </div>
        </SectionPanel>
      </div>

      <div className="lg:col-span-8">
        <SectionPanel
          title="Tagihan Per Konsumen"
          badge={
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-700 tabular-nums">
              {consumerGroups.length} konsumen · {totalItemsCount} item
            </span>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setWeekAnchorDate(shiftISODate(weekAnchorDate, -7))}
                  aria-label="Minggu sebelumnya"
                  className="rounded-md px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
                >
                  ‹
                </button>
                <span className="px-1.5 text-xs font-medium text-neutral-800 tabular-nums whitespace-nowrap">
                  {formatDateID(weekRange.start)} – {formatDateID(weekRange.end)}
                </span>
                <button
                  type="button"
                  onClick={() => setWeekAnchorDate(shiftISODate(weekAnchorDate, 7))}
                  aria-label="Minggu berikutnya"
                  className="rounded-md px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
                >
                  ›
                </button>
              </div>
              {!isCurrentWeek ? (
                <button
                  type="button"
                  onClick={() => setWeekAnchorDate(getTodayISO())}
                  className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50"
                >
                  Minggu Ini
                </button>
              ) : null}
              <select
                value={selectedKonsumen}
                onChange={(e) => setSelectedKonsumen(e.target.value)}
                aria-label="Filter Konsumen"
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 focus:border-neutral-900 focus:outline-none"
              >
                <option value="ALL">Semua Konsumen</option>
                {weekKonsumenList.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <SearchInput value={search} onChange={setSearch} ariaLabel="Cari tagihan" />
            </div>
          }
        >
          {consumerGroups.length === 0 ? (
            <EmptyState
              title={
                search || selectedKonsumen !== "ALL"
                  ? "Tidak ditemukan"
                  : `Belum ada tagihan pada minggu ${formatDateID(weekRange.start)} – ${formatDateID(weekRange.end)}`
              }
            />
          ) : (
            <div className="space-y-4">
              {consumerGroups.map((group) => (
                <div
                  key={group.key}
                  className="overflow-hidden rounded-lg border border-neutral-200 bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        {group.konsumen}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {group.items.length} item
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mr-1 text-sm font-bold text-neutral-900 tabular-nums">
                        {formatRupiah(group.total)}
                      </span>
                      <button
                        type="button"
                        onClick={() => selectConsumerForInput(group.konsumen)}
                        className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        + Item
                      </button>
                      <button
                        type="button"
                        onClick={() => onRecordToPemasukan(group.konsumen, group.total)}
                        className="rounded-md bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-neutral-800"
                      >
                        + Pemasukan
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-neutral-100 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          <th className="px-4 py-2">Kode</th>
                          <th className="py-2 pr-3">Nama Barang</th>
                          <th className="py-2 pr-3">Tanggal</th>
                          <th className="py-2 pr-3 text-right">Harga</th>
                          <th className="py-2 pr-3 text-right">Jumlah</th>
                          <th className="py-2 pr-3 text-right">Total</th>
                          <th className="py-2 pr-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {group.items.map((item) => (
                          <tr key={item.id} className="transition-colors hover:bg-neutral-50">
                            <td className="px-4 py-2.5">
                              <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs font-medium text-neutral-700">
                                {item.kode}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 text-neutral-800">{item.namaBarang}</td>
                            <td className="py-2.5 pr-3 text-xs text-neutral-500 whitespace-nowrap">
                              {formatDateID(item.tanggal)}
                            </td>
                            <td className="py-2.5 pr-3 text-right text-neutral-600 tabular-nums whitespace-nowrap">
                              {formatRupiah(item.harga)}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-medium text-neutral-800 tabular-nums whitespace-nowrap">
                              {formatNumber(item.jumlah)}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                              {formatRupiah(item.total)}
                            </td>
                            <td className="py-2.5 pr-4 text-right whitespace-nowrap">
                              <RowActions
                                label={`${group.konsumen} ${item.namaBarang}`}
                                onEdit={() => startEdit(item)}
                                onDelete={() => {
                                  if (editingId === item.id) resetForm(false);
                                  onDelete(item.id);
                                }}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>
      </div>
    </div>
  );
}

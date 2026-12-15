import { PRINT_WARNA_PRICE } from "@/lib/format";
import { createSampleDashboardData } from "@/lib/storage";
import { getSupabaseClient } from "@/lib/supabase";
import type {
  DashboardData,
  PemasukanItem,
  PengeluaranItem,
  PrintWarnaItem,
  SambunganItem,
  TagihanItem,
} from "@/lib/types";

interface PemasukanRow {
  id: string;
  konsumen: string;
  jumlah: number | string;
  tanggal: string;
  created_at: string;
}

interface PengeluaranRow {
  id: string;
  nama_pengeluaran: string;
  jumlah: number | string;
  tanggal: string;
  created_at: string;
}

interface TagihanRow {
  id: string;
  batch_id: string;
  konsumen: string;
  kode: string;
  nama_barang: string;
  harga: number | string;
  jumlah: number | string;
  total: number | string;
  tanggal: string;
  created_at: string;
}

interface SambunganRow {
  id: string;
  konsumen: string;
  kode_sambungan: string;
  jumlah: number | string;
  harga: number | string;
  tanggal: string;
  created_at: string;
}

interface PrintWarnaRow {
  id: string;
  jumlah_print_warna: number | string;
  tanggal: string;
  created_at: string;
}

function requireClient() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Konfigurasi Supabase belum diatur.");
  }
  return supabase;
}

function mapPemasukan(row: PemasukanRow): PemasukanItem {
  return {
    id: row.id,
    konsumen: row.konsumen,
    jumlah: Number(row.jumlah),
    tanggal: row.tanggal,
    createdAt: row.created_at,
  };
}

function mapPengeluaran(row: PengeluaranRow): PengeluaranItem {
  return {
    id: row.id,
    namaPengeluaran: row.nama_pengeluaran,
    jumlah: Number(row.jumlah),
    tanggal: row.tanggal,
    createdAt: row.created_at,
  };
}

function mapTagihan(row: TagihanRow): TagihanItem {
  return {
    id: row.id,
    konsumen: row.konsumen,
    kode: row.kode,
    namaBarang: row.nama_barang,
    harga: Number(row.harga),
    satuan: "",
    jumlah: Number(row.jumlah),
    total: Number(row.total),
    tanggal: row.tanggal,
    createdAt: row.created_at,
  };
}

function mapSambungan(row: SambunganRow): SambunganItem {
  return {
    id: row.id,
    konsumen: row.konsumen,
    kodeSambungan: row.kode_sambungan,
    jumlah: Number(row.jumlah),
    harga: Number(row.harga),
    tanggal: row.tanggal,
    createdAt: row.created_at,
  };
}

function mapPrintWarna(row: PrintWarnaRow): PrintWarnaItem {
  return {
    id: row.id,
    jumlahPrintWarna: Number(row.jumlah_print_warna),
    tanggal: row.tanggal,
    createdAt: row.created_at,
  };
}

export async function fetchAllDashboardData(): Promise<DashboardData> {
  const supabase = requireClient();

  const [pmRes, pgRes, tgRes, sbRes, pwRes] = await Promise.all([
    supabase
      .from("pemasukan")
      .select("id, konsumen, jumlah, tanggal, created_at")
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("pengeluaran")
      .select("id, nama_pengeluaran, jumlah, tanggal, created_at")
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("tagihan")
      .select("id, batch_id, konsumen, kode, nama_barang, harga, jumlah, total, tanggal, created_at")
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("sambungan")
      .select("id, konsumen, kode_sambungan, jumlah, harga, tanggal, created_at")
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("print_warna")
      .select("id, jumlah_print_warna, tanggal, created_at")
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const firstError =
    pmRes.error || pgRes.error || tgRes.error || sbRes.error || pwRes.error;
  if (firstError) {
    throw new Error(firstError.message);
  }

  return {
    pemasukan: ((pmRes.data ?? []) as PemasukanRow[]).map(mapPemasukan),
    pengeluaran: ((pgRes.data ?? []) as PengeluaranRow[]).map(mapPengeluaran),
    tagihan: ((tgRes.data ?? []) as TagihanRow[]).map(mapTagihan),
    sambungan: ((sbRes.data ?? []) as SambunganRow[]).map(mapSambungan),
    printWarna: ((pwRes.data ?? []) as PrintWarnaRow[]).map(mapPrintWarna),
  };
}

export async function insertPemasukan(
  payload: Omit<PemasukanItem, "id" | "createdAt">,
): Promise<PemasukanItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("pemasukan")
    .insert({
      konsumen: payload.konsumen,
      jumlah: payload.jumlah,
      tanggal: payload.tanggal,
    })
    .select("id, konsumen, jumlah, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapPemasukan(data as PemasukanRow);
}

export async function updatePemasukan(
  id: string,
  payload: Omit<PemasukanItem, "id" | "createdAt">,
): Promise<PemasukanItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("pemasukan")
    .update({
      konsumen: payload.konsumen,
      jumlah: payload.jumlah,
      tanggal: payload.tanggal,
    })
    .eq("id", id)
    .select("id, konsumen, jumlah, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapPemasukan(data as PemasukanRow);
}

export async function deletePemasukan(id: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("pemasukan").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function insertPengeluaran(
  payload: Omit<PengeluaranItem, "id" | "createdAt">,
): Promise<PengeluaranItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("pengeluaran")
    .insert({
      nama_pengeluaran: payload.namaPengeluaran,
      jumlah: payload.jumlah,
      tanggal: payload.tanggal,
    })
    .select("id, nama_pengeluaran, jumlah, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapPengeluaran(data as PengeluaranRow);
}

export async function updatePengeluaran(
  id: string,
  payload: Omit<PengeluaranItem, "id" | "createdAt">,
): Promise<PengeluaranItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("pengeluaran")
    .update({
      nama_pengeluaran: payload.namaPengeluaran,
      jumlah: payload.jumlah,
      tanggal: payload.tanggal,
    })
    .eq("id", id)
    .select("id, nama_pengeluaran, jumlah, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapPengeluaran(data as PengeluaranRow);
}

export async function deletePengeluaran(id: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("pengeluaran").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function insertTagihanMany(
  payloads: Omit<TagihanItem, "id" | "createdAt">[],
): Promise<TagihanItem[]> {
  if (payloads.length === 0) return [];
  const supabase = requireClient();
  const batchId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : undefined;

  const rowsToInsert = payloads.map((p) => ({
    ...(batchId ? { batch_id: batchId } : {}),
    konsumen: p.konsumen,
    kode: p.kode,
    nama_barang: p.namaBarang,
    harga: p.harga,
    jumlah: p.jumlah,
    tanggal: p.tanggal,
  }));

  const { data, error } = await supabase
    .from("tagihan")
    .insert(rowsToInsert)
    .select("id, batch_id, konsumen, kode, nama_barang, harga, jumlah, total, tanggal, created_at");
  if (error) throw new Error(error.message);
  return ((data ?? []) as TagihanRow[]).map(mapTagihan);
}

export async function updateTagihan(
  id: string,
  payload: Omit<TagihanItem, "id" | "createdAt">,
): Promise<TagihanItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("tagihan")
    .update({
      konsumen: payload.konsumen,
      kode: payload.kode,
      nama_barang: payload.namaBarang,
      harga: payload.harga,
      jumlah: payload.jumlah,
      tanggal: payload.tanggal,
    })
    .eq("id", id)
    .select("id, batch_id, konsumen, kode, nama_barang, harga, jumlah, total, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapTagihan(data as TagihanRow);
}

export async function deleteTagihan(id: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("tagihan").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function insertSambungan(
  payload: Omit<SambunganItem, "id" | "createdAt">,
): Promise<SambunganItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("sambungan")
    .insert({
      konsumen: payload.konsumen,
      kode_sambungan: payload.kodeSambungan,
      jumlah: payload.jumlah,
      harga: payload.harga,
      tanggal: payload.tanggal,
    })
    .select("id, konsumen, kode_sambungan, jumlah, harga, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapSambungan(data as SambunganRow);
}

export async function updateSambungan(
  id: string,
  payload: Omit<SambunganItem, "id" | "createdAt">,
): Promise<SambunganItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("sambungan")
    .update({
      konsumen: payload.konsumen,
      kode_sambungan: payload.kodeSambungan,
      jumlah: payload.jumlah,
      harga: payload.harga,
      tanggal: payload.tanggal,
    })
    .eq("id", id)
    .select("id, konsumen, kode_sambungan, jumlah, harga, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapSambungan(data as SambunganRow);
}

export async function deleteSambungan(id: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("sambungan").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function insertPrintWarna(
  payload: Omit<PrintWarnaItem, "id" | "createdAt">,
): Promise<PrintWarnaItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("print_warna")
    .insert({
      jumlah_print_warna: payload.jumlahPrintWarna,
      harga_satuan: PRINT_WARNA_PRICE,
      tanggal: payload.tanggal,
    })
    .select("id, jumlah_print_warna, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapPrintWarna(data as PrintWarnaRow);
}

export async function updatePrintWarna(
  id: string,
  payload: Omit<PrintWarnaItem, "id" | "createdAt">,
): Promise<PrintWarnaItem> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("print_warna")
    .update({
      jumlah_print_warna: payload.jumlahPrintWarna,
      tanggal: payload.tanggal,
    })
    .eq("id", id)
    .select("id, jumlah_print_warna, tanggal, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapPrintWarna(data as PrintWarnaRow);
}

export async function deletePrintWarna(id: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("print_warna").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function seedSampleDashboardData(): Promise<DashboardData> {
  const supabase = requireClient();
  const sample = createSampleDashboardData();

  const [pmRes, pgRes, tgRes, sbRes, pwRes] = await Promise.all([
    supabase
      .from("pemasukan")
      .insert(
        sample.pemasukan.map((i) => ({
          konsumen: i.konsumen,
          jumlah: i.jumlah,
          tanggal: i.tanggal,
        })),
      )
      .select("id, konsumen, jumlah, tanggal, created_at"),
    supabase
      .from("pengeluaran")
      .insert(
        sample.pengeluaran.map((i) => ({
          nama_pengeluaran: i.namaPengeluaran,
          jumlah: i.jumlah,
          tanggal: i.tanggal,
        })),
      )
      .select("id, nama_pengeluaran, jumlah, tanggal, created_at"),
    supabase
      .from("tagihan")
      .insert(
        sample.tagihan.map((i) => ({
          konsumen: i.konsumen,
          kode: i.kode,
          nama_barang: i.namaBarang,
          harga: i.harga,
          jumlah: i.jumlah,
          tanggal: i.tanggal,
        })),
      )
      .select("id, batch_id, konsumen, kode, nama_barang, harga, jumlah, total, tanggal, created_at"),
    supabase
      .from("sambungan")
      .insert(
        sample.sambungan.map((i) => ({
          konsumen: i.konsumen,
          kode_sambungan: i.kodeSambungan,
          jumlah: i.jumlah,
          harga: i.harga,
          tanggal: i.tanggal,
        })),
      )
      .select("id, konsumen, kode_sambungan, jumlah, harga, tanggal, created_at"),
    supabase
      .from("print_warna")
      .insert(
        sample.printWarna.map((i) => ({
          jumlah_print_warna: i.jumlahPrintWarna,
          harga_satuan: PRINT_WARNA_PRICE,
          tanggal: i.tanggal,
        })),
      )
      .select("id, jumlah_print_warna, tanggal, created_at"),
  ]);

  const firstError =
    pmRes.error || pgRes.error || tgRes.error || sbRes.error || pwRes.error;
  if (firstError) throw new Error(firstError.message);

  return {
    pemasukan: ((pmRes.data ?? []) as PemasukanRow[]).map(mapPemasukan),
    pengeluaran: ((pgRes.data ?? []) as PengeluaranRow[]).map(mapPengeluaran),
    tagihan: ((tgRes.data ?? []) as TagihanRow[]).map(mapTagihan),
    sambungan: ((sbRes.data ?? []) as SambunganRow[]).map(mapSambungan),
    printWarna: ((pwRes.data ?? []) as PrintWarnaRow[]).map(mapPrintWarna),
  };
}

export async function resetAllDashboardData(): Promise<void> {
  const supabase = requireClient();
  const nilUuid = "00000000-0000-0000-0000-000000000000";

  const results = await Promise.all([
    supabase.from("pemasukan").delete().neq("id", nilUuid),
    supabase.from("pengeluaran").delete().neq("id", nilUuid),
    supabase.from("tagihan").delete().neq("id", nilUuid),
    supabase.from("sambungan").delete().neq("id", nilUuid),
    supabase.from("print_warna").delete().neq("id", nilUuid),
  ]);

  const firstError = results.find((r) => r.error)?.error;
  if (firstError) throw new Error(firstError.message);
}

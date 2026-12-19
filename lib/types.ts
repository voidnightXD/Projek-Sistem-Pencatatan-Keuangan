export type TabKey =
  | "pemasukan"
  | "pengeluaran"
  | "hitung-tagihan"
  | "sambungan"
  | "print-warna"
  | "rekap";

export interface PemasukanItem {
  id: string;
  konsumen: string;
  jumlah: number;
  tanggal: string;
  createdAt: string;
}

export interface PengeluaranItem {
  id: string;
  namaPengeluaran: string;
  jumlah: number;
  tanggal: string;
  createdAt: string;
}

export interface TagihanItem {
  id: string;
  konsumen: string;
  kode: string;
  namaBarang: string;
  harga: number;
  satuan: string;
  jumlah: number;
  total: number;
  tanggal: string;
  createdAt: string;
}

export interface SambunganItem {
  id: string;
  konsumen: string;
  kodeSambungan: string;
  jumlah: number;
  harga: number;
  tanggal: string;
  createdAt: string;
}

export interface PrintWarnaItem {
  id: string;
  jumlahPrintWarna: number;
  tanggal: string;
  createdAt: string;
}

export interface DashboardData {
  pemasukan: PemasukanItem[];
  pengeluaran: PengeluaranItem[];
  tagihan: TagihanItem[];
  sambungan: SambunganItem[];
  printWarna: PrintWarnaItem[];
}

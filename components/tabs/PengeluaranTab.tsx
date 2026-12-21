"use client";

import { useMemo } from "react";
import { SimpleLedgerTab, type LedgerEntry } from "@/components/tabs/SimpleLedgerTab";
import type { PengeluaranItem } from "@/lib/types";

interface PengeluaranTabProps {
  items: PengeluaranItem[];
  onAdd: (payload: {
    namaPengeluaran: string;
    jumlah: number;
    tanggal: string;
  }) => void;
  onUpdate: (
    id: string,
    payload: {
      namaPengeluaran: string;
      jumlah: number;
      tanggal: string;
    },
  ) => void;
  onDelete: (id: string) => void;
}

export function PengeluaranTab({ items, onAdd, onUpdate, onDelete }: PengeluaranTabProps) {
  const entries = useMemo<LedgerEntry[]>(
    () =>
      items.map((item) => ({
        id: item.id,
        label: item.namaPengeluaran,
        jumlah: item.jumlah,
        tanggal: item.tanggal,
        createdAt: item.createdAt,
      })),
    [items],
  );

  return (
    <SimpleLedgerTab
      title="Pengeluaran"
      primaryFieldLabel="Nama Pengeluaran"
      amountLabel="Jumlah"
      items={entries}
      onAdd={(entry) =>
        onAdd({
          namaPengeluaran: entry.label,
          jumlah: entry.jumlah,
          tanggal: entry.tanggal,
        })
      }
      onUpdate={(id, entry) =>
        onUpdate(id, {
          namaPengeluaran: entry.label,
          jumlah: entry.jumlah,
          tanggal: entry.tanggal,
        })
      }
      onDelete={onDelete}
    />
  );
}

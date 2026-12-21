"use client";

import { useMemo } from "react";
import { SimpleLedgerTab, type LedgerEntry } from "@/components/tabs/SimpleLedgerTab";
import type { PemasukanItem } from "@/lib/types";

interface PemasukanTabProps {
  items: PemasukanItem[];
  onAdd: (payload: { konsumen: string; jumlah: number; tanggal: string }) => void;
  onUpdate: (
    id: string,
    payload: { konsumen: string; jumlah: number; tanggal: string },
  ) => void;
  onDelete: (id: string) => void;
}

export function PemasukanTab({ items, onAdd, onUpdate, onDelete }: PemasukanTabProps) {
  const entries = useMemo<LedgerEntry[]>(
    () =>
      items.map((item) => ({
        id: item.id,
        label: item.konsumen,
        jumlah: item.jumlah,
        tanggal: item.tanggal,
        createdAt: item.createdAt,
      })),
    [items],
  );

  return (
    <SimpleLedgerTab
      title="Pemasukan"
      primaryFieldLabel="Konsumen"
      amountLabel="Jumlah"
      items={entries}
      onAdd={(entry) =>
        onAdd({
          konsumen: entry.label,
          jumlah: entry.jumlah,
          tanggal: entry.tanggal,
        })
      }
      onUpdate={(id, entry) =>
        onUpdate(id, {
          konsumen: entry.label,
          jumlah: entry.jumlah,
          tanggal: entry.tanggal,
        })
      }
      onDelete={onDelete}
    />
  );
}

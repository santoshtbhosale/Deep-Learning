"use client";

import { useState } from "react";

type Item = { college_id: string; branch_id: string; college_name: string; branch_name: string; simple_reason?: string };

export default function SortableList({
  items,
  onChange,
}: {
  items: Item[];
  onChange: (next: Item[]) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  function move(i: number, dir: number) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  function onDrop(i: number) {
    if (dragIndex === null || dragIndex === i) return;
    const next = [...items];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(i, 0, moved);
    onChange(next);
    setDragIndex(null);
  }

  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div
          key={`${it.college_id}-${it.branch_id}`}
          className="card p-4 touch-manipulation"
          draggable
          onDragStart={() => setDragIndex(i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => onDrop(i)}
        >
          <div className="flex items-start gap-3">
            <div className="text-xl font-semibold w-8">{i + 1}</div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold leading-snug">{it.college_name}</div>
              <div className="text-cap-800">{it.branch_name}</div>
              {it.simple_reason ? <p className="text-sm text-cap-700 mt-1">{it.simple_reason}</p> : null}
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => move(i, -1)} aria-label="वर">
                ↑
              </button>
              <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => move(i, 1)} aria-label="खाली">
                ↓
              </button>
            </div>
          </div>
          <p className="text-xs text-cap-600 mt-2">↑ ↓ क्रम बदला · कार्ड धरून हलवा</p>
        </div>
      ))}
    </div>
  );
}

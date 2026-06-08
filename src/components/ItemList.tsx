/**
 * Item list with delete action.
 * Location: src/components/ItemList.tsx
 */

import type { ItemRecord } from "@/lib/api/items-api";

interface ItemListProps {
  items: ItemRecord[];
  readOnly?: boolean;
  onDelete?: (id: string) => Promise<void>;
}

export function ItemList({ items, readOnly, onDelete }: ItemListProps) {
  if (items.length === 0) {
    return (
      <p className="text-sm opacity-70">Noch keine Items in diesem Projekt.</p>
    );
  }

  return (
    <ul className="menu bg-base-100 rounded-box border border-base-300">
      {items.map((item) => (
        <li key={item.id} className="border-b border-base-200 last:border-0">
          <div className="flex w-full items-start justify-between gap-2 py-2">
            <div>
              <p className="font-medium">{item.title}</p>
              {item.body ? (
                <p className="text-sm opacity-70">{item.body}</p>
              ) : null}
            </div>
            {!readOnly && onDelete ? (
              <button
                type="button"
                className="btn btn-ghost btn-xs text-error"
                onClick={() => void onDelete(item.id)}
                aria-label={`Item ${item.title} löschen`}
              >
                Löschen
              </button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

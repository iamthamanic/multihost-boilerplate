/**
 * Create/edit item form — DaisyUI inputs.
 * Location: src/components/ItemForm.tsx
 */

import { useState, type FormEvent } from "react";

interface ItemFormProps {
  disabled?: boolean;
  onSubmit: (input: { title: string; body: string }) => Promise<void>;
}

export function ItemForm({ disabled, onSubmit }: ItemFormProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || disabled) return;
    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), body: body.trim() });
      setTitle("");
      setBody("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card bg-base-200 shadow-sm">
      <div className="card-body gap-3">
        <h3 className="card-title text-base">Neues Item</h3>
        <input
          className="input input-bordered w-full"
          placeholder="Titel"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={disabled || busy}
          aria-label="Item-Titel"
        />
        <textarea
          className="textarea textarea-bordered w-full"
          placeholder="Beschreibung"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={disabled || busy}
          aria-label="Item-Beschreibung"
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={disabled || busy || !title.trim()}
        >
          {busy ? "Speichern…" : "Hinzufügen"}
        </button>
      </div>
    </form>
  );
}

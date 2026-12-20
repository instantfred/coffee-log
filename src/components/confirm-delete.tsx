"use client";

import { Trash2 } from "lucide-react";
import { useId, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function ConfirmButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" className="w-full" disabled={pending}>
      {pending ? "Eliminando…" : label}
    </Button>
  );
}

/**
 * Accessible destructive-action trigger backed by a native `<dialog>` modal
 * (`showModal()`), preserving focus trapping, Escape dismissal, and backdrop click.
 */
export function ConfirmDelete({
  action,
  id,
  triggerLabel,
  title,
  description,
  confirmLabel = "Eliminar",
  compact = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel?: string;
  compact?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  function openModal() {
    const el = dialogRef.current;
    if (el && !el.open) {
      el.showModal();
    }
  }

  function closeModal() {
    dialogRef.current?.close();
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={compact ? "sm" : "md"}
        className={cn(
          "text-bad hover:bg-bad/10 hover:text-bad",
          compact ? "h-8 px-3 text-xs" : "w-full",
        )}
        onClick={openModal}
      >
        <Trash2 className="h-3.5 w-3.5" /> {triggerLabel}
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="confirm-dialog"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-soft)]">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-bad/15 bg-bad/10 text-bad">
            <Trash2 className="h-5 w-5" />
          </div>
          <h2 id={titleId} className="text-lg font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p id={descId} className="mt-1.5 text-sm leading-relaxed text-muted">
            {description}
          </p>
          <div className="mt-6 flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={closeModal}
            >
              Cancelar
            </Button>
            <form action={action} className="flex-1">
              <input type="hidden" name="id" value={id} />
              <ConfirmButton label={confirmLabel} />
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}

"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { DOC_TYPES } from "@/lib/documents/types";
import { updateDocument, type EditState } from "@/app/(app)/documents/actions";

export type EditableDoc = {
  id: string;
  title: string;
  doc_type: string;
  description: string | null;
  issued_at: string | null;
  expires_at: string | null;
  tags: string[];
  reminder_days: number | null;
};

export function DocumentEditForm({ doc }: { doc: EditableDoc }) {
  const [state, action, pending] = useActionState<EditState, FormData>(updateDocument, undefined);

  return (
    <form action={action} className="flex max-w-xl flex-col gap-4">
      <input type="hidden" name="id" value={doc.id} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título</Label>
        <Input id="title" name="title" defaultValue={doc.title} required maxLength={200} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="docType">Tipo</Label>
        <NativeSelect id="docType" name="docType" defaultValue={doc.doc_type}>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="issuedAt">Emisión</Label>
          <Input id="issuedAt" name="issuedAt" type="date" defaultValue={doc.issued_at ?? ""} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="expiresAt">Expiración (vacío = sin vencimiento)</Label>
          <Input id="expiresAt" name="expiresAt" type="date" defaultValue={doc.expires_at ?? ""} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="reminderDays">Días de aviso antes de vencer (vacío = 30)</Label>
        <Input id="reminderDays" name="reminderDays" type="number" min={0} max={365} defaultValue={doc.reminder_days ?? ""} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Descripción</Label>
        <Input id="description" name="description" defaultValue={doc.description ?? ""} maxLength={2000} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="tags">Etiquetas (separadas por coma)</Label>
        <Input id="tags" name="tags" defaultValue={doc.tags.join(", ")} />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state?.message && (
        <p role="status" className="text-sm text-green-700 dark:text-green-400">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar cambios"}
      </Button>
    </form>
  );
}

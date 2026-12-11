"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { retryDocumentEmail, sendDocumentByEmail, type EmailState } from "@/app/(app)/documents/[id]/email-actions";

export type EmailLogRow = { id: string; recipient: string; status: string; error: string | null; created_at: string };

export function EmailForm({ docId, logs }: { docId: string; logs: EmailLogRow[] }) {
  const [state, action, pending] = useActionState<EmailState, FormData>(sendDocumentByEmail, undefined);

  return (
    <div className="flex max-w-lg flex-col gap-4">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="docId" value={docId} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="recipients">Destinatarios (hasta 5, separados por coma)</Label>
          <Input id="recipients" name="recipients" required placeholder="ana@correo.com, beto@correo.com" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="message">Mensaje (opcional)</Label>
          <Input id="message" name="message" maxLength={500} />
        </div>
        <div className="flex items-end gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email-days">Vigencia del enlace (días)</Label>
            <Input id="email-days" name="days" type="number" min={1} max={30} defaultValue={3} className="w-28" required />
          </div>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" name="allowDownload" /> Permitir descarga
          </label>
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
        {state?.failed?.map((f) => (
          <div key={f.email} className="rounded-md border p-2 text-xs">
            <p className="mb-1 font-medium">Enlace para {f.email} (cópialo ahora):</p>
            <input readOnly value={f.url} className="w-full rounded border bg-transparent px-2 py-1 font-mono" onFocus={(e) => e.currentTarget.select()} />
          </div>
        ))}
        <Button type="submit" disabled={pending}>
          {pending ? "Enviando…" : "Enviar por correo"}
        </Button>
      </form>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Historial de envíos</h3>
        {logs.length === 0 && <p className="text-sm text-neutral-600 dark:text-neutral-400">Aún no hay envíos.</p>}
        {logs.map((l) => (
          <div key={l.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
            <span>{l.recipient}</span>
            <span className={l.status === "sent" ? "text-green-700 dark:text-green-400" : "text-red-600"}>
              {l.status === "sent" ? "Enviado" : "Fallido"} · {new Date(l.created_at).toLocaleString("es-CL")}
            </span>
            {l.status === "failed" && (
              <form action={retryDocumentEmail}>
                <input type="hidden" name="docId" value={docId} />
                <input type="hidden" name="recipient" value={l.recipient} />
                <Button type="submit" variant="outline" size="sm">
                  Reintentar
                </Button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

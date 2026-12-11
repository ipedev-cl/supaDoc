"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ALLOWED_MIME_TYPES, DOC_TYPES, MAX_FILE_BYTES } from "@/lib/documents/types";
import { cancelUpload, finalizeUpload, prepareUpload } from "@/app/(app)/documents/actions";

export function UploadForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    const form = new FormData(e.currentTarget);
    const file = form.get("file") as File | null;
    if (!file || file.size === 0) return setError("Selecciona un archivo");
    if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
      return setError("Solo se permiten PDF, JPG, PNG o WEBP");
    }
    if (file.size > MAX_FILE_BYTES) return setError("El archivo supera los 50 MB");

    setBusy(true);
    const str = (k: string) => (form.get(k)?.toString() ?? "") || undefined;
    const prepared = await prepareUpload({
      title: form.get("title")?.toString() ?? "",
      docType: form.get("docType") as (typeof DOC_TYPES)[number]["value"],
      description: str("description"),
      issuedAt: str("issuedAt"),
      expiresAt: str("expiresAt"),
      tags: str("tags"),
      reminderDays: str("reminderDays") ? Number(str("reminderDays")) : undefined,
      fileName: file.name,
      mimeType: file.type as (typeof ALLOWED_MIME_TYPES)[number],
      sizeBytes: file.size,
    });
    if ("error" in prepared) {
      setBusy(false);
      return setError(prepared.error);
    }

    try {
      const body = new FormData();
      body.append("cacheControl", "3600");
      body.append("", file);
      const res = await fetch(prepared.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
      if (!res.ok) throw new Error("upload failed");
    } catch {
      await cancelUpload(prepared.docId);
      setBusy(false);
      return setError("No se pudo subir el archivo. Inténtalo de nuevo.");
    }

    const done = await finalizeUpload(prepared.docId);
    if (done.error) {
      setBusy(false);
      return setError(done.error);
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex max-w-lg flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título</Label>
        <Input id="title" name="title" required maxLength={200} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="docType">Tipo de documento</Label>
        <select
          id="docType"
          name="docType"
          defaultValue="otro"
          className="h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="issuedAt">Fecha de emisión (opcional)</Label>
          <Input id="issuedAt" name="issuedAt" type="date" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="expiresAt">Fecha de expiración (opcional)</Label>
          <Input id="expiresAt" name="expiresAt" type="date" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="reminderDays">Días de aviso antes de vencer (opcional, por defecto 30)</Label>
        <Input id="reminderDays" name="reminderDays" type="number" min={0} max={365} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Descripción (opcional)</Label>
        <Input id="description" name="description" maxLength={2000} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="tags">Etiquetas (opcional, separadas por coma)</Label>
        <Input id="tags" name="tags" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="file">Archivo (PDF, JPG, PNG o WEBP, máx. 50 MB)</Label>
        <Input id="file" name="file" type="file" accept=".pdf,image/jpeg,image/png,image/webp" required />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? "Subiendo…" : "Subir documento"}
      </Button>
    </form>
  );
}

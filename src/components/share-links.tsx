"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createShareLink, revokeShareLink, type LinkState } from "@/app/(app)/documents/[id]/link-actions";

export type LinkRow = {
  id: string;
  expires_at: string;
  revoked_at: string | null;
  max_views: number | null;
  view_count: number;
  allow_download: boolean;
  created_at: string;
};

function linkStatus(l: LinkRow, now: number) {
  if (l.revoked_at) return "Revocado";
  if (new Date(l.expires_at).getTime() <= now) return "Vencido";
  if (l.max_views !== null && l.view_count >= l.max_views) return "Agotado";
  return "Activo";
}

export function ShareLinks({ docId, links, now }: { docId: string; links: LinkRow[]; now: number }) {
  const [state, action, pending] = useActionState<LinkState, FormData>(createShareLink, undefined);

  return (
    <div className="flex max-w-lg flex-col gap-4">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="docId" value={docId} />
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="days">Vigencia (días, máx. 30)</Label>
            <Input id="days" name="days" type="number" min={1} max={30} defaultValue={7} required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="maxViews">Máx. accesos (opcional)</Label>
            <Input id="maxViews" name="maxViews" type="number" min={1} max={1000} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="allowDownload" /> Permitir descarga
        </label>
        {state?.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Creando…" : "Crear enlace público"}
        </Button>
      </form>

      {state?.url && (
        <div className="rounded-md border border-green-600 p-3 text-sm">
          <p className="mb-1 font-medium">Copia el enlace ahora: no se volverá a mostrar.</p>
          <input readOnly value={state.url} className="w-full rounded border bg-transparent px-2 py-1 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Enlaces creados</h3>
        {links.length === 0 && <p className="text-sm text-neutral-600 dark:text-neutral-400">Aún no hay enlaces.</p>}
        {links.map((l) => {
          const status = linkStatus(l, now);
          return (
            <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-md border p-2 text-sm">
              <div className="flex-1">
                <p className="font-medium">{status}</p>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Vence {new Date(l.expires_at).toLocaleDateString("es-CL")} · {l.view_count}
                  {l.max_views ? `/${l.max_views}` : ""} accesos · {l.allow_download ? "con descarga" : "solo ver"}
                </p>
              </div>
              {status === "Activo" && (
                <form action={revokeShareLink}>
                  <input type="hidden" name="docId" value={docId} />
                  <input type="hidden" name="linkId" value={l.id} />
                  <Button type="submit" variant="outline" size="sm">
                    Revocar
                  </Button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

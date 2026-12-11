"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PERMISSION_LABELS, type Permission } from "@/lib/documents/permissions";
import {
  changeShare,
  revokeShare,
  shareDocument,
  type ShareState,
} from "@/app/(app)/documents/[id]/share-actions";

export type ShareRow = {
  share_id: string;
  grantee_kind: string;
  grantee_name: string | null;
  grantee_email: string | null;
  permission: Permission;
};

const selectClass = "h-9 rounded-md border bg-transparent px-3 text-sm";

export function ShareDialog({
  docId,
  shares,
  groups,
  grantable,
}: {
  docId: string;
  shares: ShareRow[];
  groups: { id: string; name: string }[];
  grantable: Permission[];
}) {
  const [state, action, pending] = useActionState<ShareState, FormData>(shareDocument, undefined);
  const [kind, setKind] = useState<"user" | "group">("user");

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Compartir</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Compartir documento</DialogTitle>
        </DialogHeader>

        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="docId" value={docId} />
          <div className="flex gap-2">
            <select
              name="kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as "user" | "group")}
              className={selectClass}
              aria-label="Compartir con"
            >
              <option value="user">Usuario</option>
              <option value="group">Grupo</option>
            </select>
            <select name="permission" defaultValue="view" className={selectClass} aria-label="Permiso">
              {grantable.map((p) => (
                <option key={p} value={p}>
                  {PERMISSION_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          {kind === "user" ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="share-email">Correo del usuario</Label>
              <Input id="share-email" name="email" type="email" required />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Label htmlFor="share-group">Grupo</Label>
              <select id="share-group" name="groupId" required className={selectClass}>
                {groups.length === 0 && <option value="">No perteneces a ningún grupo</option>}
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}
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
            {pending ? "Compartiendo…" : "Compartir"}
          </Button>
        </form>

        <div className="mt-2 flex flex-col gap-2">
          <h3 className="text-sm font-medium">Con acceso</h3>
          {shares.length === 0 && <p className="text-sm text-neutral-600 dark:text-neutral-400">Aún no está compartido.</p>}
          {shares.map((s) => (
            <div key={s.share_id} className="flex flex-wrap items-center gap-2 rounded-md border p-2 text-sm">
              <div className="flex-1">
                <p className="font-medium">
                  {s.grantee_name ?? s.grantee_email} {s.grantee_kind === "group" && "(grupo)"}
                </p>
                {s.grantee_email && s.grantee_name && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">{s.grantee_email}</p>
                )}
              </div>
              <form action={changeShare} className="flex items-center gap-1">
                <input type="hidden" name="docId" value={docId} />
                <input type="hidden" name="shareId" value={s.share_id} />
                <select name="permission" defaultValue={s.permission} className={selectClass} aria-label="Cambiar permiso">
                  {grantable.map((p) => (
                    <option key={p} value={p}>
                      {PERMISSION_LABELS[p]}
                    </option>
                  ))}
                </select>
                <Button type="submit" variant="outline" size="sm">
                  Guardar
                </Button>
              </form>
              <form action={revokeShare}>
                <input type="hidden" name="docId" value={docId} />
                <input type="hidden" name="shareId" value={s.share_id} />
                <Button type="submit" variant="outline" size="sm">
                  Revocar
                </Button>
              </form>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

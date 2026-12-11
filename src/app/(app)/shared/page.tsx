import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import { docTypeLabel } from "@/lib/documents/types";
import { getExpiryStatus, todayIso } from "@/lib/documents/status";
import { PERMISSION_LABELS, type Permission } from "@/lib/documents/permissions";

type SharedRow = {
  document_id: string;
  title: string;
  doc_type: string;
  expires_at: string | null;
  reminder_days: number | null;
  permission: string;
  owner_name: string;
};

export const metadata = { title: "Compartidos conmigo · SupaDoc" };

export default async function SharedPage() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("shared_with_me");
  const today = todayIso();
  const rows = (data ?? []) as SharedRow[];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Compartidos conmigo</h1>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">Nadie ha compartido documentos contigo todavía.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>De</TableHead>
              <TableHead>Mi permiso</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.document_id}>
                <TableCell>
                  <Link href={`/documents/${r.document_id}`} className="font-medium underline">
                    {r.title}
                  </Link>
                </TableCell>
                <TableCell>{docTypeLabel(r.doc_type)}</TableCell>
                <TableCell>
                  <StatusBadge status={getExpiryStatus(r.expires_at, r.reminder_days, today)} />
                </TableCell>
                <TableCell>{r.owner_name}</TableCell>
                <TableCell>{PERMISSION_LABELS[r.permission as Permission]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { Share2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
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
      <PageHeader title="Compartidos conmigo" description="Documentos que otras personas te han compartido." />
      {rows.length === 0 ? (
        <EmptyState
          icon={<Share2 className="size-5" />}
          title="Nadie ha compartido documentos contigo todavía"
          description="Cuando alguien te comparta uno, aparecerá aquí."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="pl-4">Título</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>De</TableHead>
              <TableHead>Mi permiso</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.document_id}>
                <TableCell className="pl-4">
                  <Link href={`/documents/${r.document_id}`} className="font-medium hover:text-primary hover:underline">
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
        </div>
      )}
    </div>
  );
}

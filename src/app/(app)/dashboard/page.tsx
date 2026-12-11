import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import { DOC_TYPES, docTypeLabel } from "@/lib/documents/types";
import { EXPIRY_LABELS, getExpiryStatus, todayIso, type ExpiryStatus } from "@/lib/documents/status";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Mis documentos · SupaDoc" };

const STATUS_FILTERS = Object.keys(EXPIRY_LABELS) as ExpiryStatus[];

/** Quita caracteres con significado en filtros PostgREST (`,`, `(`, `)`, `*`, `%`, `\`). */
const sanitizeSearch = (s: string) => s.replace(/[,()*%"\\]/g, " ").trim().slice(0, 100);

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; status?: string }>;
}) {
  const { q = "", type = "", status = "" } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let query = supabase
    .from("documents")
    .select("id, title, doc_type, expires_at, reminder_days, tags, owner_id, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const term = sanitizeSearch(q);
  if (term) query = query.or(`title.ilike.%${term}%,tags.cs.{\"${term.toLowerCase()}\"}`);
  if (DOC_TYPES.some((t) => t.value === type)) query = query.eq("doc_type", type);

  const { data } = await query;
  const today = todayIso();
  const docs = (data ?? [])
    .map((d) => ({ ...d, status: getExpiryStatus(d.expires_at, d.reminder_days, today) }))
    .filter((d) => !status || d.status === status);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Mis documentos</h1>
        <Link href="/documents/new" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
          Subir documento
        </Link>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <Input name="q" defaultValue={q} placeholder="Buscar por título o etiqueta" className="w-64" />
        <select name="type" defaultValue={type} className="h-9 rounded-md border bg-transparent px-3 text-sm">
          <option value="">Todos los tipos</option>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status} className="h-9 rounded-md border bg-transparent px-3 text-sm">
          <option value="">Toda vigencia</option>
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              {EXPIRY_LABELS[s]}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline">
          Filtrar
        </Button>
        {(q || type || status) && (
          <Link href="/dashboard" className="text-sm underline">
            Limpiar
          </Link>
        )}
      </form>

      {docs.length === 0 ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {q || type || status ? "Ningún documento coincide con los filtros." : "Aún no tienes documentos."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Vence</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Origen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {docs.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <Link href={`/documents/${d.id}`} className="font-medium underline">
                    {d.title}
                  </Link>
                </TableCell>
                <TableCell>{docTypeLabel(d.doc_type)}</TableCell>
                <TableCell>{d.expires_at ?? "—"}</TableCell>
                <TableCell>
                  <StatusBadge status={d.status} />
                </TableCell>
                <TableCell>{d.owner_id === user!.id ? "Mío" : "Compartido"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

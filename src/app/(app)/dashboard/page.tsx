import Link from "next/link";
import { FileSearch, FileText, Plus, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";
import { DOC_TYPES, docTypeLabel } from "@/lib/documents/types";
import { EXPIRY_LABELS, getExpiryStatus, todayIso, type ExpiryStatus } from "@/lib/documents/status";

export const metadata = { title: "Documentos · SupaDoc" };

const STATUS_FILTERS = Object.keys(EXPIRY_LABELS) as ExpiryStatus[];

/** Quita caracteres con significado en filtros PostgREST (`,`, `(`, `)`, `*`, `%`, `"`, `\`). */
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
  if (term) query = query.or(`title.ilike.%${term}%,tags.cs.{"${term.toLowerCase()}"}`);
  if (DOC_TYPES.some((t) => t.value === type)) query = query.eq("doc_type", type);

  const { data } = await query;
  const today = todayIso();
  const docs = (data ?? [])
    .map((d) => ({ ...d, status: getExpiryStatus(d.expires_at, d.reminder_days, today) }))
    .filter((d) => !status || d.status === status);

  const filtering = Boolean(q || type || status);
  const uploadButton = (
    <Link href="/documents/new" className={buttonVariants()}>
      <Plus /> Subir documento
    </Link>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Documentos"
        description="Tus documentos y los que otros han compartido contigo."
        actions={uploadButton}
      />

      <form method="get" className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-xs">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Buscar por título o etiqueta" className="pl-8" />
        </div>
        <NativeSelect name="type" defaultValue={type} className="w-48" aria-label="Tipo de documento">
          <option value="">Todos los tipos</option>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect name="status" defaultValue={status} className="w-44" aria-label="Vigencia">
          <option value="">Toda vigencia</option>
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              {EXPIRY_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="secondary">
          Filtrar
        </Button>
        {filtering && (
          <Link href="/dashboard" className={buttonVariants({ variant: "ghost" })}>
            Limpiar
          </Link>
        )}
      </form>

      {docs.length === 0 ? (
        filtering ? (
          <EmptyState
            icon={<FileSearch className="size-5" />}
            title="Sin resultados"
            description="Ningún documento coincide con los filtros. Prueba con otros criterios."
          />
        ) : (
          <EmptyState
            icon={<FileText className="size-5" />}
            title="Aún no tienes documentos"
            description="Sube tu primer certificado, licencia o receta para empezar."
            action={uploadButton}
          />
        )
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">Título</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="hidden sm:table-cell">Vence</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden pr-4 md:table-cell">Origen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="pl-4">
                    <Link href={`/documents/${d.id}`} className="font-medium hover:text-primary hover:underline">
                      {d.title}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{docTypeLabel(d.doc_type)}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{d.expires_at ?? "—"}</TableCell>
                  <TableCell>
                    <StatusBadge status={d.status} />
                  </TableCell>
                  <TableCell className="hidden pr-4 text-muted-foreground md:table-cell">
                    {d.owner_id === user!.id ? "Mío" : "Compartido"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

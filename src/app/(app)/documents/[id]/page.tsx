import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { SectionCard } from "@/components/section-card";
import { DocumentEditForm } from "@/components/document-edit-form";
import { StatusBadge } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";
import { docTypeLabel } from "@/lib/documents/types";
import { getExpiryStatus, nowMs, todayIso } from "@/lib/documents/status";
import { atLeast, grantablePermissions } from "@/lib/documents/permissions";
import { ShareDialog, type ShareRow } from "@/components/share-dialog";
import { ShareLinks, type LinkRow } from "@/components/share-links";
import { EmailForm, type EmailLogRow } from "@/components/email-form";
import { deleteDocument } from "../actions";

export const metadata = { title: "Documento · SupaDoc" };

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: doc } = await supabase
    .from("documents")
    .select("id, title, doc_type, description, issued_at, expires_at, tags, reminder_days, storage_path, mime_type, size_bytes")
    .eq("id", id)
    .maybeSingle();
  if (!doc) notFound();

  const { data: perm } = await supabase.rpc("effective_permission", { doc_id: id, uid: user!.id });
  const canDownload = atLeast(perm, "download");
  const canEdit = atLeast(perm, "edit");
  const canDelete = atLeast(perm, "admin");
  const canShare = atLeast(perm, "share");

  let shares: ShareRow[] = [];
  let groups: { id: string; name: string }[] = [];
  let links: LinkRow[] = [];
  let emailLogs: EmailLogRow[] = [];
  if (canShare) {
    shares = ((await supabase.rpc("list_document_shares", { p_doc: id })).data ?? []) as ShareRow[];
    groups = (await supabase.from("groups").select("id, name").order("name")).data ?? [];
    emailLogs = ((await supabase
      .from("email_logs")
      .select("id, recipient, status, error, created_at")
      .eq("document_id", id)
      .eq("kind", "document")
      .order("created_at", { ascending: false })
      .limit(10)).data ?? []) as EmailLogRow[];
    links = ((await supabase
      .from("share_links")
      .select("id, expires_at, revoked_at, max_views, view_count, allow_download, created_at")
      .eq("document_id", id)
      .order("created_at", { ascending: false })).data ?? []) as LinkRow[];
  }

  const preview = doc.storage_path
    ? (await supabase.storage.from("documents").createSignedUrl(doc.storage_path, 300)).data?.signedUrl
    : undefined;
  const status = getExpiryStatus(doc.expires_at, doc.reminder_days, todayIso());

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-3">
        <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Documentos
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{doc.title}</h1>
              <StatusBadge status={status} />
            </div>
            <p className="text-sm text-muted-foreground">
              {docTypeLabel(doc.doc_type)}
              {doc.expires_at ? ` · vence el ${doc.expires_at}` : ""}
              {doc.tags.length > 0 ? ` · ${doc.tags.join(", ")}` : ""}
            </p>
            {doc.description && <p className="max-w-prose text-sm">{doc.description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canDownload && (
              <a href={`/documents/${doc.id}/file`} className={buttonVariants()}>
                <Download /> Descargar
              </a>
            )}
            {canShare && <ShareDialog docId={doc.id} shares={shares} groups={groups} grantable={grantablePermissions(perm)} />}
            {canDelete && (
              <form action={deleteDocument}>
                <input type="hidden" name="id" value={doc.id} />
                <Button type="submit" variant="destructive">
                  <Trash2 /> Eliminar
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>

      {preview && (doc.mime_type === "application/pdf" || doc.mime_type?.startsWith("image/")) && (
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
          {doc.mime_type === "application/pdf" ? (
            <iframe src={preview} title={doc.title} className="h-[70vh] w-full" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={doc.title} className="mx-auto max-h-[70vh] max-w-full object-contain" />
          )}
        </div>
      )}

      {canShare && (
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard title="Enlace público temporal" description="Para quien no tiene cuenta. Vence y se puede revocar.">
            <ShareLinks docId={doc.id} links={links} now={nowMs()} />
          </SectionCard>
          <SectionCard title="Enviar por correo" description="Crea un enlace temporal por destinatario.">
            <EmailForm docId={doc.id} logs={emailLogs} />
          </SectionCard>
        </div>
      )}

      {canEdit && (
        <SectionCard title="Editar documento">
          <DocumentEditForm doc={doc} />
        </SectionCard>
      )}
    </div>
  );
}

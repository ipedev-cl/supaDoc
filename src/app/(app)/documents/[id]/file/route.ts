import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/documents/permissions";

/** Descarga: exige permiso "download" y entrega una URL firmada de 60 s con Content-Disposition. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("No autorizado", { status: 401 });

  const { data: doc } = await supabase
    .from("documents")
    .select("id, title, storage_path")
    .eq("id", id)
    .maybeSingle();
  if (!doc?.storage_path) return new NextResponse("No encontrado", { status: 404 });

  const { data: perm } = await supabase.rpc("effective_permission", { doc_id: id, uid: user.id });
  if (!atLeast(perm, "download")) return new NextResponse("Sin permiso de descarga", { status: 403 });

  const fileName = doc.storage_path.split("/").pop() ?? "documento";
  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.storage_path, 60, { download: fileName });
  if (error || !data) return new NextResponse("No se pudo generar la descarga", { status: 500 });

  return NextResponse.redirect(data.signedUrl);
}

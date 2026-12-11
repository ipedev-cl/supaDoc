import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  clientKey,
  hashToken,
  isWellFormedToken,
  RATE_LIMIT_FAILURES,
  RATE_LIMIT_WINDOW_SECONDS,
} from "./token";

export type ResolvedLink = {
  link_id: string;
  document_id: string;
  title: string;
  storage_path: string;
  mime_type: string | null;
  allow_download: boolean;
};

export type ResolveResult =
  | { ok: true; link: ResolvedLink; signedUrl: string }
  | { ok: false; reason: "unavailable" | "rate_limited" | "error" };

/**
 * Valida un enlace público. `consume` cuenta el acceso (vista de la página); la descarga usa peek.
 * Los fallos se limitan por origen y la respuesta no distingue entre vencido, revocado o inexistente.
 */
export async function resolveShareLink(
  token: string,
  opts: { consume: boolean; forwardedFor: string | null; realIp: string | null; download?: boolean },
): Promise<ResolveResult> {
  try {
    const admin = createAdminClient();
    const key = clientKey(opts.forwardedFor, opts.realIp);

    const limited = await admin.rpc("is_rate_limited", {
      p_key: key,
      p_limit: RATE_LIMIT_FAILURES,
      p_window_seconds: RATE_LIMIT_WINDOW_SECONDS,
    });
    if (limited.data === true) return { ok: false, reason: "rate_limited" };

    const fail = async (): Promise<ResolveResult> => {
      await admin.rpc("record_rate_limit_failure", { p_key: key, p_window_seconds: RATE_LIMIT_WINDOW_SECONDS });
      return { ok: false, reason: "unavailable" };
    };

    if (!isWellFormedToken(token)) return fail();

    const { data, error } = await admin.rpc(opts.consume ? "consume_share_link" : "peek_share_link", {
      p_hash: hashToken(token),
    });
    if (error) throw error;
    const link = (data as ResolvedLink[] | null)?.[0];
    if (!link) return fail();

    const fileName = link.storage_path.split("/").pop() ?? "documento";
    const signed = await admin.storage
      .from("documents")
      .createSignedUrl(link.storage_path, opts.download ? 60 : 300, opts.download ? { download: fileName } : undefined);
    if (signed.error || !signed.data) throw signed.error ?? new Error("sin URL firmada");

    return { ok: true, link, signedUrl: signed.data.signedUrl };
  } catch (error) {
    console.error("resolveShareLink falló", error);
    return { ok: false, reason: "error" };
  }
}

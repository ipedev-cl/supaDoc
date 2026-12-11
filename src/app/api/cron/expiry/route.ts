import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send";
import { expiryEmail } from "@/lib/email/templates";
import { isAuthorizedCron } from "@/lib/expiry/cron-auth";
import { runExpiryNotifications, type ClaimedNotification } from "@/lib/expiry/notify";
import { todayIso } from "@/lib/documents/status";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch (error) {
    console.error("cron expiry: configuración incompleta", error);
    return NextResponse.json({ error: "Configuración incompleta" }, { status: 500 });
  }

  const appUrl = process.env.APP_URL ?? `https://${request.headers.get("host")}`;

  const result = await runExpiryNotifications(
    {
      claim: async (today) => {
        const { data, error } = await admin.rpc("claim_expiry_notifications", { p_today: today });
        if (error) throw error;
        return (data ?? []) as ClaimedNotification[];
      },
      release: async (id) => {
        await admin.rpc("release_expiry_notification", { p_id: id });
      },
      send: async (n) => {
        const { subject, html } = expiryEmail({
          kind: n.kind,
          title: n.title,
          expiresAt: n.expires_at,
          name: n.owner_name,
          link: `${appUrl}/documents/${n.document_id}`,
        });
        await sendEmail({ to: n.owner_email, subject, html });
      },
    },
    todayIso(),
  );

  return NextResponse.json(result);
}

export type ClaimedNotification = {
  notification_id: string;
  document_id: string;
  title: string;
  expires_at: string;
  kind: "upcoming" | "expired";
  owner_email: string;
  owner_name: string;
};

export type NotifyDeps = {
  claim: (today: string) => Promise<ClaimedNotification[]>;
  release: (notificationId: string) => Promise<void>;
  send: (n: ClaimedNotification) => Promise<void>;
};

/** Envía los avisos pendientes. Si un envío falla, libera su reclamo para reintentarlo en la próxima ejecución. */
export async function runExpiryNotifications(deps: NotifyDeps, today: string) {
  const claimed = await deps.claim(today);
  let sent = 0;
  let failed = 0;

  for (const n of claimed) {
    try {
      await deps.send(n);
      sent++;
    } catch (error) {
      failed++;
      console.error("Aviso de vencimiento falló", n.document_id, error);
      await deps.release(n.notification_id);
    }
  }
  return { claimed: claimed.length, sent, failed };
}

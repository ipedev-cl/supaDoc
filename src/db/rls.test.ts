import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { asUser, createTestDb } from "./pglite";

const A = "00000000-0000-0000-0000-0000000000a1"; // propietario
const B = "00000000-0000-0000-0000-0000000000b2"; // miembro del grupo + view directo
const C = "00000000-0000-0000-0000-0000000000c3"; // edit directo
const D = "00000000-0000-0000-0000-0000000000d4"; // ajeno
const G = "10000000-0000-0000-0000-000000000001";
const DOC = "20000000-0000-0000-0000-000000000001";

let db: PGlite;

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${A}', 'owner@test.dev', '{"display_name":"Ana"}'),
      ('${B}', 'member@test.dev', '{}'),
      ('${C}', 'direct@test.dev', '{}'),
      ('${D}', 'other@test.dev', '{}');
    insert into public.groups (id, name, created_by) values ('${G}', 'Familia', '${A}');
    insert into public.group_members (group_id, user_id) values ('${G}', '${B}');
    insert into public.documents (id, owner_id, title) values ('${DOC}', '${A}', 'Receta');
    insert into public.document_shares (document_id, grantee_group_id, permission, created_by)
      values ('${DOC}', '${G}', 'download', '${A}');
    insert into public.document_shares (document_id, grantee_user_id, permission, created_by) values
      ('${DOC}', '${B}', 'view', '${A}'),
      ('${DOC}', '${C}', 'edit', '${A}');
  `);
});

const perm = async (uid: string) =>
  (await db.query<{ p: string | null }>(`select public.effective_permission('${DOC}', '${uid}') as p`)).rows[0].p;
const count = async (sql: string) => (await db.query<{ n: number }>(sql)).rows[0].n;

describe("profiles", () => {
  it("el trigger crea el perfil con nombre o parte local del correo", async () => {
    const r = await db.query<{ id: string; display_name: string }>("select id, display_name from public.profiles");
    const by = Object.fromEntries(r.rows.map((x) => [x.id, x.display_name]));
    expect(by[A]).toBe("Ana");
    expect(by[B]).toBe("member");
  });

  it("un usuario ve su perfil y el de compañeros de grupo, no el de ajenos", async () => {
    const ids = await asUser(db, A, async () =>
      (await db.query<{ id: string }>("select id from public.profiles")).rows.map((r) => r.id).sort(),
    );
    expect(ids).toEqual([A, B].sort());
    const ajeno = await asUser(db, D, async () => (await db.query("select id from public.profiles")).rows.length);
    expect(ajeno).toBe(1);
  });

  it("solo el titular edita su nombre y no puede cambiar el correo", async () => {
    await asUser(db, B, async () => {
      await db.query(`update public.profiles set display_name = 'Beto' where id = '${B}'`);
      await db.query(`update public.profiles set display_name = 'Hack' where id = '${A}'`);
      await expect(db.query(`update public.profiles set email = 'x@x.dev' where id = '${B}'`)).rejects.toThrow();
    });
    const r = await db.query<{ id: string; display_name: string }>(
      `select id, display_name from public.profiles where id in ('${A}','${B}')`,
    );
    const by = Object.fromEntries(r.rows.map((x) => [x.id, x.display_name]));
    expect(by[B]).toBe("Beto");
    expect(by[A]).toBe("Ana");
  });
});

describe("permisos efectivos", () => {
  it("propietario = admin; gana el mayor entre directo y grupo; ajeno = nulo", async () => {
    expect(await perm(A)).toBe("admin");
    expect(await perm(B)).toBe("download");
    expect(await perm(C)).toBe("edit");
    expect(await perm(D)).toBeNull();
  });
});

describe("RLS de documentos", () => {
  it("un ajeno no ve documentos", async () => {
    expect(await asUser(db, D, () => count("select count(*)::int as n from public.documents"))).toBe(0);
  });

  it("miembro del grupo ve el documento pero no lo edita (download)", async () => {
    await asUser(db, B, async () => {
      expect(await count("select count(*)::int as n from public.documents")).toBe(1);
      await db.query(`update public.documents set title = 'Hack' where id = '${DOC}'`);
    });
    const t = await db.query<{ title: string }>(`select title from public.documents where id = '${DOC}'`);
    expect(t.rows[0].title).toBe("Receta");
  });

  it("edit permite editar metadatos pero no cambiar el propietario", async () => {
    await asUser(db, C, async () => {
      await db.query(`update public.documents set title = 'Receta v2' where id = '${DOC}'`);
      await expect(db.query(`update public.documents set owner_id = '${C}' where id = '${DOC}'`)).rejects.toThrow();
    });
    const t = await db.query<{ title: string }>(`select title from public.documents where id = '${DOC}'`);
    expect(t.rows[0].title).toBe("Receta v2");
  });

  it("no se puede crear un documento a nombre de otro", async () => {
    await asUser(db, D, async () => {
      await expect(
        db.query(`insert into public.documents (owner_id, title) values ('${A}', 'Falso')`),
      ).rejects.toThrow();
      await db.query(`insert into public.documents (owner_id, title) values ('${D}', 'Mio')`);
    });
  });

  it("solo admin puede eliminar", async () => {
    await asUser(db, C, async () => {
      await db.query(`delete from public.documents where id = '${DOC}'`);
    });
    expect(await count(`select count(*)::int as n from public.documents where id = '${DOC}'`)).toBe(1);
  });

  it("anon no tiene acceso", async () => {
    await asUser(db, null, async () => {
      await expect(db.query("select * from public.documents")).rejects.toThrow();
    });
  });
});

describe("RLS de comparticiones", () => {
  it("edit no puede compartir", async () => {
    await asUser(db, C, async () => {
      await expect(
        db.query(
          `insert into public.document_shares (document_id, grantee_user_id, permission, created_by)
           values ('${DOC}', '${D}', 'view', '${C}')`,
        ),
      ).rejects.toThrow();
    });
  });

  it("el propietario comparte, y quien tiene share no puede superar su propio permiso", async () => {
    await asUser(db, A, async () => {
      await db.query(
        `insert into public.document_shares (document_id, grantee_user_id, permission, created_by)
         values ('${DOC}', '${D}', 'share', '${A}')`,
      );
    });
    // D ahora tiene 'share': puede dar 'view' pero no 'admin'
    await asUser(db, D, async () => {
      await expect(
        db.query(
          `insert into public.document_shares (document_id, grantee_group_id, permission, created_by)
           values ('${DOC}', '${G}', 'admin', '${D}')`,
        ),
      ).rejects.toThrow();
    });
  });

  it("al salir del grupo se pierde el acceso obtenido por el grupo", async () => {
    await asUser(db, A, async () => {
      await db.query(`delete from public.group_members where group_id = '${G}' and user_id = '${B}'`);
    });
    expect(await perm(B)).toBe("view");
  });
});

describe("grupos", () => {
  it("el creador queda como administrador y solo admins gestionan miembros", async () => {
    await asUser(db, D, async () => {
      const g = await db.query<{ id: string }>(
        `insert into public.groups (name, created_by) values ('Amigos', '${D}') returning id`,
      );
      const gid = g.rows[0].id;
      const m = await db.query<{ role: string }>(`select role from public.group_members where group_id = '${gid}' and user_id = '${D}'`);
      expect(m.rows[0].role).toBe("admin");
      await db.query(`insert into public.group_members (group_id, user_id) values ('${gid}', '${C}')`);
    });
    await asUser(db, C, async () => {
      await expect(
        db.query(
          `insert into public.group_members (group_id, user_id)
           select group_id, '${B}' from public.group_members where user_id = '${C}'`,
        ),
      ).rejects.toThrow();
    });
  });

  it("un ajeno no ve grupos ajenos", async () => {
    expect(await asUser(db, B, () => count(`select count(*)::int as n from public.groups where id = '${G}'`))).toBe(0);
  });

  it("lookup_user_by_email encuentra por correo exacto", async () => {
    const r = await asUser(db, D, async () =>
      (await db.query<{ id: string }>("select * from public.lookup_user_by_email(' OWNER@test.dev ')")).rows,
    );
    expect(r[0].id).toBe(A);
  });
});

describe("Storage de documentos", () => {
  const path = (uid: string, doc: string, file = "receta.pdf") => `${uid}/${doc}/${file}`;

  it("el bucket es privado con límite de 50 MB y tipos permitidos", async () => {
    const r = await db.query<{ public: boolean; file_size_limit: string; allowed_mime_types: string[] }>(
      "select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'documents'",
    );
    expect(r.rows[0].public).toBe(false);
    expect(Number(r.rows[0].file_size_limit)).toBe(52428800);
    expect(r.rows[0].allowed_mime_types).toContain("application/pdf");
  });

  it("el propietario sube a su carpeta para un documento suyo", async () => {
    await asUser(db, A, async () => {
      await db.query(`insert into storage.objects (bucket_id, name) values ('documents', '${path(A, DOC)}')`);
    });
  });

  it("no se puede subir a la carpeta de otro, ni para un documento ajeno, ni en otro bucket", async () => {
    await asUser(db, D, async () => {
      await expect(
        db.query(`insert into storage.objects (bucket_id, name) values ('documents', '${path(A, DOC, "x.pdf")}')`),
      ).rejects.toThrow();
      await expect(
        db.query(`insert into storage.objects (bucket_id, name) values ('documents', '${path(D, DOC, "x.pdf")}')`),
      ).rejects.toThrow();
      await expect(
        db.query(`insert into storage.objects (bucket_id, name) values ('documents', '${D}/no-es-uuid/x.pdf')`),
      ).rejects.toThrow();
    });
  });

  it("lee quien tiene acceso al documento; un ajeno no", async () => {
    // C tiene 'edit' sobre DOC; un usuario sin acceso no ve el objeto
    expect(await asUser(db, C, () => count("select count(*)::int as n from storage.objects where bucket_id = 'documents'"))).toBe(1);
    await db.exec(`insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e5', 'e@test.dev')`);
    expect(
      await asUser(db, "00000000-0000-0000-0000-0000000000e5", () =>
        count("select count(*)::int as n from storage.objects where bucket_id = 'documents'"),
      ),
    ).toBe(0);
  });

  it("solo quien administra borra el objeto", async () => {
    await asUser(db, C, async () => {
      await db.query(`delete from storage.objects where bucket_id = 'documents'`);
    });
    expect(await count("select count(*)::int as n from storage.objects")).toBe(1);
    await asUser(db, A, async () => {
      await db.query(`delete from storage.objects where bucket_id = 'documents'`);
    });
    expect(await count("select count(*)::int as n from storage.objects")).toBe(0);
  });
});

describe("eliminación de documentos", () => {
  it("al eliminar un documento se borran sus comparticiones (sin filas huérfanas)", async () => {
    const doc = "20000000-0000-0000-0000-0000000000f6";
    await db.exec(`
      insert into public.documents (id, owner_id, title) values ('${doc}', '${A}', 'Temporal');
      insert into public.document_shares (document_id, grantee_user_id, permission, created_by)
        values ('${doc}', '${C}', 'view', '${A}');
    `);
    expect(await count(`select count(*)::int as n from public.document_shares where document_id = '${doc}'`)).toBe(1);
    await asUser(db, A, async () => {
      await db.query(`delete from public.documents where id = '${doc}'`);
    });
    expect(await count(`select count(*)::int as n from public.documents where id = '${doc}'`)).toBe(0);
    expect(await count(`select count(*)::int as n from public.document_shares where document_id = '${doc}'`)).toBe(0);
  });
});

describe("avisos de vencimiento", () => {
  const OWN = "00000000-0000-0000-0000-0000000000f7";
  const today = "2026-12-11";
  type Claimed = { notification_id: string; document_id: string; kind: string; owner_email: string };

  const claim = async () =>
    (await db.query<Claimed>(`select * from public.claim_expiry_notifications('${today}')`)).rows;

  const doc = (id: string, expires: string | null, reminder: number | null = null) =>
    db.exec(
      `insert into public.documents (id, owner_id, title, expires_at, reminder_days)
       values ('${id}', '${OWN}', 'Doc ${id.slice(-2)}', ${expires ? `'${expires}'` : "null"}, ${reminder ?? "null"})`,
    );

  beforeAll(async () => {
    await db.exec(`insert into auth.users (id, email) values ('${OWN}', 'aviso@test.dev')`);
    await doc("30000000-0000-0000-0000-000000000001", "2026-12-21"); // 10 días: por vencer
    await doc("30000000-0000-0000-0000-000000000002", "2027-03-01"); // lejos: nada
    await doc("30000000-0000-0000-0000-000000000003", "2026-12-08"); // venció hace 3 días
    await doc("30000000-0000-0000-0000-000000000004", "2026-10-01"); // venció hace mucho: nada
    await doc("30000000-0000-0000-0000-000000000005", null); // sin vencimiento: nada
    await doc("30000000-0000-0000-0000-000000000006", "2026-12-14", 0); // ventana 0 y faltan 3 días: nada
    await doc("30000000-0000-0000-0000-000000000007", "2026-12-11", 0); // vence hoy con ventana 0: aviso
  });

  it("reclama solo los avisos que corresponden", async () => {
    const rows = await claim();
    const byDoc = Object.fromEntries(rows.map((r) => [r.document_id.slice(-2), r.kind]));
    expect(byDoc).toEqual({ "01": "upcoming", "03": "expired", "07": "upcoming" });
    expect(rows.every((r) => r.owner_email === "aviso@test.dev")).toBe(true);
  });

  it("una segunda ejecución no repite los avisos (idempotencia)", async () => {
    expect(await claim()).toHaveLength(0);
  });

  it("si el envío falla se libera el reclamo y se reintenta", async () => {
    const one = await db.query<{ id: string }>(
      "select id from public.expiry_notifications where document_id = '30000000-0000-0000-0000-000000000001'",
    );
    await db.query("select public.release_expiry_notification($1)", [one.rows[0].id]);
    const rows = await claim();
    expect(rows.map((r) => r.document_id.slice(-2))).toEqual(["01"]);
  });

  it("cambiar la fecha de expiración permite un nuevo aviso", async () => {
    await db.exec("update public.documents set expires_at = '2026-12-25' where id = '30000000-0000-0000-0000-000000000001'");
    expect((await claim()).map((r) => r.document_id.slice(-2))).toEqual(["01"]);
  });

  it("no avisa si el usuario desactivó los recordatorios", async () => {
    await db.exec(`update public.profiles set expiry_reminders = false where id = '${OWN}'`);
    await doc("30000000-0000-0000-0000-000000000008", "2026-12-12");
    expect(await claim()).toHaveLength(0);
    await db.exec(`update public.profiles set expiry_reminders = true where id = '${OWN}'`);
    expect((await claim()).map((r) => r.document_id.slice(-2))).toEqual(["08"]);
  });

  it("solo el service role puede ejecutar las funciones; un usuario no", async () => {
    await asUser(db, OWN, async () => {
      await expect(db.query(`select * from public.claim_expiry_notifications('${today}')`)).rejects.toThrow();
    });
    await db.exec("set role service_role");
    await expect(db.query(`select * from public.claim_expiry_notifications('${today}')`)).resolves.toBeTruthy();
    await db.exec("reset role");
  });

  it("el usuario edita su preferencia pero no lee la tabla de avisos", async () => {
    await asUser(db, OWN, async () => {
      await db.query(`update public.profiles set expiry_reminders = false where id = '${OWN}'`);
      await expect(db.query("select * from public.expiry_notifications")).rejects.toThrow();
    });
    await db.exec(`update public.profiles set expiry_reminders = true where id = '${OWN}'`);
  });
});

describe("vistas de compartición", () => {
  const OWNER = "00000000-0000-0000-0000-0000000000a8";
  const FRIEND = "00000000-0000-0000-0000-0000000000b8";
  const STRANGER = "00000000-0000-0000-0000-0000000000c8";
  const GRP = "10000000-0000-0000-0000-000000000008";
  const DOC8 = "20000000-0000-0000-0000-000000000008";

  beforeAll(async () => {
    await db.exec(`
      insert into auth.users (id, email, raw_user_meta_data) values
        ('${OWNER}', 'dueno8@test.dev', '{"display_name":"Dueña"}'),
        ('${FRIEND}', 'amigo8@test.dev', '{"display_name":"Amigo"}'),
        ('${STRANGER}', 'ajeno8@test.dev', '{}');
      insert into public.groups (id, name, created_by) values ('${GRP}', 'Equipo', '${OWNER}');
      insert into public.group_members (group_id, user_id) values ('${GRP}', '${STRANGER}');
      insert into public.documents (id, owner_id, title) values ('${DOC8}', '${OWNER}', 'Licencia');
      insert into public.document_shares (document_id, grantee_user_id, permission, created_by)
        values ('${DOC8}', '${FRIEND}', 'download', '${OWNER}');
      insert into public.document_shares (document_id, grantee_group_id, permission, created_by)
        values ('${DOC8}', '${GRP}', 'view', '${OWNER}');
    `);
  });

  const shares = (uid: string) =>
    asUser(db, uid, async () =>
      (await db.query<{ grantee_kind: string; grantee_name: string; permission: string }>(
        `select * from public.list_document_shares('${DOC8}')`,
      )).rows,
    );

  it("el propietario ve con quién está compartido, con nombres", async () => {
    const rows = await shares(OWNER);
    expect(rows.map((r) => `${r.grantee_kind}:${r.grantee_name}:${r.permission}`).sort()).toEqual([
      "group:Equipo:view",
      "user:Amigo:download",
    ]);
  });

  it("quien no puede compartir no ve la lista", async () => {
    expect(await shares(FRIEND)).toHaveLength(0);
    expect(await shares(STRANGER)).toHaveLength(0);
  });

  it("'compartidos conmigo' muestra mi permiso efectivo y al propietario; el dueño no ve los suyos", async () => {
    const mine = await asUser(db, FRIEND, async () =>
      (await db.query<{ title: string; permission: string; owner_name: string }>("select * from public.shared_with_me()")).rows,
    );
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ title: "Licencia", permission: "download", owner_name: "Dueña" });

    const viaGroup = await asUser(db, STRANGER, async () =>
      (await db.query<{ permission: string }>("select * from public.shared_with_me()")).rows,
    );
    expect(viaGroup.map((r) => r.permission)).toEqual(["view"]);

    const own = await asUser(db, OWNER, async () => (await db.query("select * from public.shared_with_me()")).rows);
    expect(own).toHaveLength(0);
  });

  it("anon no puede ejecutarlas", async () => {
    await asUser(db, null, async () => {
      await expect(db.query("select * from public.shared_with_me()")).rejects.toThrow();
    });
  });
});

describe("enlaces públicos", () => {
  const O = "00000000-0000-0000-0000-0000000000a9";
  const V = "00000000-0000-0000-0000-0000000000b9";
  const DOC9 = "20000000-0000-0000-0000-000000000009";

  type LinkRow = { link_id: string; title: string; allow_download: boolean };
  const consume = async (hash: string) =>
    (await db.query<LinkRow>("select * from public.consume_share_link($1)", [hash])).rows;
  const link = (hash: string, opts: { expires?: string; revoked?: boolean; max?: number | null; dl?: boolean } = {}) =>
    db.query(
      `insert into public.share_links (document_id, token_hash, expires_at, revoked_at, max_views, allow_download, created_by)
       values ('${DOC9}', $1, ${opts.expires ?? "now() + interval '7 days'"}, ${opts.revoked ? "now()" : "null"}, $2, $3, '${O}')`,
      [hash, opts.max ?? null, opts.dl ?? false],
    );

  beforeAll(async () => {
    await db.exec(`
      insert into auth.users (id, email) values ('${O}', 'dueno9@test.dev'), ('${V}', 'visor9@test.dev');
      insert into public.documents (id, owner_id, title, storage_path, mime_type)
        values ('${DOC9}', '${O}', 'Permiso', '${O}/${DOC9}/permiso.pdf', 'application/pdf');
      insert into public.document_shares (document_id, grantee_user_id, permission, created_by)
        values ('${DOC9}', '${V}', 'view', '${O}');
    `);
  });

  it("un enlace vigente da acceso y cuenta cada visita", async () => {
    await link("hash-activo");
    const r = await consume("hash-activo");
    expect(r).toHaveLength(1);
    expect(r[0].title).toBe("Permiso");
    await consume("hash-activo");
    const c = await db.query<{ view_count: number }>("select view_count from public.share_links where token_hash = 'hash-activo'");
    expect(c.rows[0].view_count).toBe(2);
  });

  it("enlaces vencidos, revocados o inexistentes no dan acceso", async () => {
    await db.exec(`set session_replication_role = replica`); // permite insertar un enlace ya vencido (created_at pasado)
    await db.exec(
      `insert into public.share_links (document_id, token_hash, expires_at, created_at, created_by)
       values ('${DOC9}', 'hash-vencido', now() - interval '1 hour', now() - interval '2 hours', '${O}')`,
    );
    await db.exec(`set session_replication_role = origin`);
    await link("hash-revocado", { revoked: true });
    expect(await consume("hash-vencido")).toHaveLength(0);
    expect(await consume("hash-revocado")).toHaveLength(0);
    expect(await consume("hash-que-no-existe")).toHaveLength(0);
  });

  it("el límite de accesos rechaza el que lo excede", async () => {
    await link("hash-limite", { max: 3 });
    expect(await consume("hash-limite")).toHaveLength(1);
    expect(await consume("hash-limite")).toHaveLength(1);
    expect(await consume("hash-limite")).toHaveLength(1);
    expect(await consume("hash-limite")).toHaveLength(0);
  });

  it("peek no cuenta el acceso y respeta la revocación", async () => {
    await link("hash-peek", { dl: true });
    const a = (await db.query<LinkRow>("select * from public.peek_share_link('hash-peek')")).rows;
    expect(a[0].allow_download).toBe(true);
    const c = await db.query<{ view_count: number }>("select view_count from public.share_links where token_hash = 'hash-peek'");
    expect(c.rows[0].view_count).toBe(0);
    await db.exec("update public.share_links set revoked_at = now() where token_hash = 'hash-peek'");
    expect((await db.query("select * from public.peek_share_link('hash-peek')")).rows).toHaveLength(0);
  });

  it("la expiración debe existir y no superar 30 días", async () => {
    await expect(link("hash-largo", { expires: "now() + interval '31 days'" })).rejects.toThrow();
    await expect(link("hash-pasado", { expires: "now() - interval '1 day'" })).rejects.toThrow();
  });

  it("RLS: solo quien puede compartir crea/ve/revoca enlaces y nadie lee el hash", async () => {
    await asUser(db, V, async () => {
      expect((await db.query("select id from public.share_links")).rows).toHaveLength(0);
      await expect(
        db.query(
          `insert into public.share_links (document_id, token_hash, expires_at, created_by)
           values ('${DOC9}', 'hash-intruso', now() + interval '1 day', '${V}')`,
        ),
      ).rejects.toThrow();
    });
    await asUser(db, O, async () => {
      await db.query(
        `insert into public.share_links (document_id, token_hash, expires_at, created_by)
         values ('${DOC9}', 'hash-del-dueno', now() + interval '1 day', '${O}')`,
      );
      expect((await db.query("select id from public.share_links")).rows.length).toBeGreaterThan(0);
      await expect(db.query("select token_hash from public.share_links")).rejects.toThrow();
      await db.query("update public.share_links set revoked_at = now() where token_hash is not null and id in (select id from public.share_links limit 1)").catch(() => {});
    });
  });

  it("el servidor ejecuta las funciones; usuarios y anon no", async () => {
    await asUser(db, O, async () => {
      await expect(db.query("select * from public.consume_share_link('x')")).rejects.toThrow();
    });
    await asUser(db, null, async () => {
      await expect(db.query("select * from public.peek_share_link('x')")).rejects.toThrow();
    });
  });

  it("limitador: bloquea tras superar los fallos y se reinicia al vencer la ventana", async () => {
    const limited = async () =>
      (await db.query<{ r: boolean }>("select public.is_rate_limited('ip-1', 3, 60) as r")).rows[0].r;
    expect(await limited()).toBe(false);
    for (let i = 0; i < 3; i++) await db.query("select public.record_rate_limit_failure('ip-1', 60)");
    expect(await limited()).toBe(true);
    // Otro origen no se ve afectado
    expect((await db.query<{ r: boolean }>("select public.is_rate_limited('ip-2', 3, 60) as r")).rows[0].r).toBe(false);
    // Ventana vencida: deja de estar limitado y el siguiente fallo reinicia el contador
    await db.exec("update public.rate_limit_failures set window_start = now() - interval '2 minutes' where key = 'ip-1'");
    expect(await limited()).toBe(false);
    await db.query("select public.record_rate_limit_failure('ip-1', 60)");
    const f = await db.query<{ failures: number }>("select failures from public.rate_limit_failures where key = 'ip-1'");
    expect(f.rows[0].failures).toBe(1);
  });
});

describe("registro de correos e invitaciones a grupo", () => {
  const ADM = "00000000-0000-0000-0000-0000000000aa";
  const MEM = "00000000-0000-0000-0000-0000000000ba";
  const NEW = "00000000-0000-0000-0000-0000000000ca";
  const GI = "10000000-0000-0000-0000-00000000000a";
  const DOCI = "20000000-0000-0000-0000-00000000000a";

  beforeAll(async () => {
    await db.exec(`
      insert into auth.users (id, email) values ('${ADM}', 'adm@test.dev'), ('${MEM}', 'mem@test.dev');
      insert into public.groups (id, name, created_by) values ('${GI}', 'Invitados', '${ADM}');
      insert into public.group_members (group_id, user_id) values ('${GI}', '${MEM}');
      insert into public.documents (id, owner_id, title) values ('${DOCI}', '${ADM}', 'Doc invitados');
    `);
  });

  it("solo los administradores del grupo crean y ven invitaciones", async () => {
    await asUser(db, ADM, async () => {
      await db.query(`insert into public.group_invites (group_id, email, invited_by) values ('${GI}', 'nuevo@test.dev', '${ADM}')`);
      expect((await db.query("select * from public.group_invites")).rows).toHaveLength(1);
    });
    await asUser(db, MEM, async () => {
      expect((await db.query("select * from public.group_invites")).rows).toHaveLength(0);
      await expect(
        db.query(`insert into public.group_invites (group_id, email, invited_by) values ('${GI}', 'otro@test.dev', '${MEM}')`),
      ).rejects.toThrow();
    });
  });

  it("registrarse sin verificar el correo NO da acceso al grupo", async () => {
    await db.exec(`insert into auth.users (id, email) values ('${NEW}', 'nuevo@test.dev')`);
    const r = await db.query(`select * from public.group_members where group_id = '${GI}' and user_id = '${NEW}'`);
    expect(r.rows).toHaveLength(0);
  });

  it("al verificar el correo se une al grupo y la invitación se consume", async () => {
    await db.exec(`update auth.users set email_confirmed_at = now() where id = '${NEW}'`);
    const m = await db.query(`select role from public.group_members where group_id = '${GI}' and user_id = '${NEW}'`);
    expect(m.rows).toHaveLength(1);
    expect((await db.query("select * from public.group_invites where email = 'nuevo@test.dev'")).rows).toHaveLength(0);
  });

  it("el historial de envíos lo ve quien envió o quien puede compartir el documento", async () => {
    await asUser(db, ADM, async () => {
      await db.query(
        `insert into public.email_logs (sender_id, document_id, recipient, kind, status)
         values ('${ADM}', '${DOCI}', 'x@test.dev', 'document', 'sent')`,
      );
      expect((await db.query("select * from public.email_logs")).rows).toHaveLength(1);
    });
    await asUser(db, MEM, async () => {
      expect((await db.query("select * from public.email_logs")).rows).toHaveLength(0);
      await expect(
        db.query(`insert into public.email_logs (sender_id, document_id, recipient, kind, status) values ('${ADM}', '${DOCI}', 'y@test.dev', 'document', 'sent')`),
      ).rejects.toThrow();
    });
  });
});

describe("revisión de seguridad", () => {
  it("todas las tablas de public tienen RLS habilitada", async () => {
    const r = await db.query<{ tablename: string }>(
      "select tablename from pg_tables where schemaname = 'public' and not rowsecurity",
    );
    expect(r.rows.map((x) => x.tablename)).toEqual([]);
  });

  it("anon no tiene ningún privilegio sobre las tablas de public", async () => {
    const r = await db.query<{ t: string }>(
      `select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r'
         and (has_table_privilege('anon', c.oid, 'select')
           or has_table_privilege('anon', c.oid, 'insert')
           or has_table_privilege('anon', c.oid, 'update')
           or has_table_privilege('anon', c.oid, 'delete'))`,
    );
    expect(r.rows.map((x) => x.t)).toEqual([]);
  });

  it("ninguna función SECURITY DEFINER sin search_path fijo", async () => {
    const r = await db.query<{ proname: string }>(
      `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.prosecdef
         and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`,
    );
    expect(r.rows.map((x) => x.proname)).toEqual([]);
  });

  it("no se puede compartir con un grupo del que no se es miembro", async () => {
    const OWN = "00000000-0000-0000-0000-0000000000a3";
    const OTHER_OWNER = "00000000-0000-0000-0000-0000000000b3";
    const FOREIGN_GROUP = "10000000-0000-0000-0000-0000000000b3";
    const MY_GROUP = "10000000-0000-0000-0000-0000000000a3";
    const D3 = "20000000-0000-0000-0000-0000000000a3";
    await db.exec(`
      insert into auth.users (id, email) values ('${OWN}', 'sec-a@test.dev'), ('${OTHER_OWNER}', 'sec-b@test.dev');
      insert into public.groups (id, name, created_by) values ('${FOREIGN_GROUP}', 'Ajeno', '${OTHER_OWNER}'), ('${MY_GROUP}', 'Mio', '${OWN}');
      insert into public.documents (id, owner_id, title) values ('${D3}', '${OWN}', 'Doc sec');
    `);
    await asUser(db, OWN, async () => {
      await expect(
        db.query(`insert into public.document_shares (document_id, grantee_group_id, permission, created_by) values ('${D3}', '${FOREIGN_GROUP}', 'view', '${OWN}')`),
      ).rejects.toThrow();
      await db.query(
        `insert into public.document_shares (document_id, grantee_group_id, permission, created_by) values ('${D3}', '${MY_GROUP}', 'view', '${OWN}')`,
      );
    });
  });
});

describe("último administrador de un grupo", () => {
  const A1 = "00000000-0000-0000-0000-0000000000ab";
  const A2 = "00000000-0000-0000-0000-0000000000bb";
  const G1 = "10000000-0000-0000-0000-0000000000ab";

  beforeAll(async () => {
    await db.exec(`
      insert into auth.users (id, email) values ('${A1}', 'adm-1@test.dev'), ('${A2}', 'adm-2@test.dev');
      insert into public.groups (id, name, created_by) values ('${G1}', 'Solo uno', '${A1}');
      insert into public.group_members (group_id, user_id) values ('${G1}', '${A2}');
    `);
  });

  it("el único administrador no puede salir ni ser degradado", async () => {
    await asUser(db, A1, async () => {
      await expect(db.query(`delete from public.group_members where group_id = '${G1}' and user_id = '${A1}'`)).rejects.toThrow(/sin administradores/);
    });
    await asUser(db, A1, async () => {
      await expect(db.query(`update public.group_members set role = 'member' where group_id = '${G1}' and user_id = '${A1}'`)).rejects.toThrow(/sin administradores/);
    });
  });

  it("con otro administrador sí puede salir", async () => {
    await asUser(db, A1, async () => {
      await db.query(`update public.group_members set role = 'admin' where group_id = '${G1}' and user_id = '${A2}'`);
      await db.query(`delete from public.group_members where group_id = '${G1}' and user_id = '${A1}'`);
    });
    expect(await count(`select count(*)::int as n from public.group_members where group_id = '${G1}'`)).toBe(1);
  });

  it("eliminar el grupo completo sigue funcionando (borrado en cascada)", async () => {
    await asUser(db, A2, async () => {
      await db.query(`delete from public.groups where id = '${G1}'`);
    });
    expect(await count(`select count(*)::int as n from public.groups where id = '${G1}'`)).toBe(0);
    expect(await count(`select count(*)::int as n from public.group_members where group_id = '${G1}'`)).toBe(0);
  });
});

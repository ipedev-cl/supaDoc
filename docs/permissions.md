# Modelo de permisos

Los permisos se aplican en Postgres (RLS), no solo en la interfaz. Migración: `supabase/migrations/20260102000000_groups_documents_permissions.sql`. Tests: `src/db/rls.test.ts` (se ejecutan con `npm test`).

## Niveles (acumulativos)

`view` < `download` < `edit` < `share` < `admin`

| Nivel | Puede |
| --- | --- |
| `view` | Ver el documento y su vista previa |
| `download` | Lo anterior + descargar el archivo |
| `edit` | Lo anterior + editar metadatos (título, tipo, descripción, fechas, etiquetas) |
| `share` | Lo anterior + compartir con usuarios/grupos y crear enlaces, hasta su propio nivel |
| `admin` | Lo anterior + eliminar el documento |

El **propietario** siempre tiene `admin`. Nadie puede cambiar el propietario (`owner_id` no es editable).

## Permiso efectivo

`effective_permission(documento, usuario)` = el **mayor** entre el permiso directo y los de los grupos a los que pertenece. Quien no tiene ninguno no ve el documento.

## Reglas de comparticiones

- Solo con permiso `share` o superior se otorgan accesos.
- El permiso otorgado no puede superar el propio (sin escalada). Ídem al modificar o revocar.
- Un acceso es a un usuario **o** a un grupo, nunca a ambos.
- Al salir o ser removido de un grupo se pierde el acceso obtenido por él; los accesos directos se conservan.

## Grupos

- Quien crea un grupo queda como `admin` (trigger).
- Solo los administradores del grupo añaden, cambian de rol o quitan miembros; cualquiera puede salir del grupo.
- Los miembros de un grupo ven los perfiles (nombre y correo) de sus compañeros.
- Buscar usuarios por correo se hace con `lookup_user_by_email` (correo exacto, solo autenticados).

## Qué cubre cada test (`src/db/rls.test.ts`)

| Regla | Describe |
| --- | --- |
| Perfiles propios y de compañeros de grupo; no editar correo ni perfiles ajenos | `profiles` |
| Propietario = admin; mayor entre directo y grupo; ajeno nulo | `permisos efectivos` |
| Ajeno no ve; `download` no edita; `edit` no cambia propietario; no crear a nombre de otro; solo `admin` elimina; `anon` denegado | `RLS de documentos` |
| `edit` no comparte; sin escalada; salir del grupo retira acceso | `RLS de comparticiones` |
| Creador = admin; solo admins gestionan miembros; grupos ajenos ocultos; búsqueda por correo | `grupos` |

## Limitación conocida: `view` frente a `download`

La base de datos y Storage solo distinguen "puede leer el archivo". Para mostrar la vista previa de un PDF o imagen hay que entregar sus bytes, así que un usuario con `view` técnicamente recibe el contenido. La diferencia se aplica en la aplicación:

- La ruta `/documents/[id]/file` (descarga con `Content-Disposition`) exige `download` o superior.
- La interfaz solo muestra el botón "Descargar" a quien tiene `download` o más.

Si en el futuro se necesita impedir que un usuario `view` guarde el archivo, habría que servir la vista previa como imágenes renderizadas (sin el original) o con marca de agua.

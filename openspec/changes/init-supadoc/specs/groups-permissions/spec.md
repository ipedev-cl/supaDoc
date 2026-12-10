# Spec Delta

## Purpose

Define grupos de usuarios y permisos granulares que determinan qué puede hacer cada persona con cada documento.

## ADDED Requirements

### Requirement: Gestión de grupos
El sistema SHALL permitir a un usuario crear grupos, y a los administradores del grupo añadir o quitar miembros y asignarles el rol de administrador o miembro.

#### Scenario: Crear grupo
- **WHEN** un usuario crea el grupo "Familia"
- **THEN** queda como administrador del grupo

#### Scenario: Añadir miembro
- **WHEN** un administrador añade a un usuario registrado por su correo
- **THEN** el usuario pasa a ser miembro del grupo

### Requirement: Niveles de permiso sobre documentos
El sistema SHALL soportar los permisos acumulativos ver, descargar, editar, compartir y administrar; el propietario SHALL tener siempre todos.

#### Scenario: Solo ver
- **WHEN** un usuario tiene permiso "ver" sobre un documento
- **THEN** puede previsualizarlo pero no descargarlo, editarlo ni compartirlo

### Requirement: Resolución de permisos efectivos
El sistema SHALL calcular el permiso efectivo de un usuario como el mayor entre sus asignaciones directas y las de sus grupos.

#### Scenario: Permiso por grupo y directo
- **WHEN** un usuario tiene "ver" directo y "editar" vía grupo
- **THEN** su permiso efectivo es "editar"

### Requirement: Aplicación en la base de datos
El sistema SHALL aplicar los permisos mediante políticas a nivel de base de datos, de modo que ninguna consulta ni acceso a Storage los eluda.

#### Scenario: Consulta directa a la API
- **WHEN** un usuario consulta documentos directamente por la API de datos
- **THEN** solo recibe aquellos para los que tiene al menos permiso "ver"

### Requirement: Salida de grupo
El sistema SHALL retirar los accesos obtenidos vía un grupo cuando el usuario sale o es removido de él.

#### Scenario: Remoción de miembro
- **WHEN** un miembro es removido de un grupo
- **THEN** pierde de inmediato el acceso a documentos compartidos con ese grupo

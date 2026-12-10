# Spec Delta

## Purpose

Permite cargar, catalogar, encontrar y consultar documentos digitalizados de forma privada, siendo cada documento propiedad de un usuario.

## ADDED Requirements

### Requirement: Carga de documentos
El sistema SHALL permitir subir archivos PDF, JPG, PNG o WEBP de hasta 50 MB y SHALL rechazar otros tipos o tamaños.

#### Scenario: Carga válida
- **WHEN** el usuario sube un PDF de 2 MB con título y tipo
- **THEN** el documento queda guardado, el usuario es su propietario y aparece en su listado

#### Scenario: Archivo no permitido
- **WHEN** sube un archivo ejecutable o mayor a 50 MB
- **THEN** la carga se rechaza con un mensaje claro y no se almacena nada

### Requirement: Tipos de documento
El sistema SHALL clasificar cada documento en un tipo: certificado médico, licencia médica, receta, certificado educacional, licencia de conducir, permiso de circulación u otro.

#### Scenario: Filtrar por tipo
- **WHEN** el usuario filtra por "receta"
- **THEN** solo ve los documentos accesibles de ese tipo

### Requirement: Metadatos de documento
El sistema SHALL almacenar título, tipo, descripción opcional, fecha de emisión opcional y etiquetas opcionales, editables por quien tenga permiso de edición.

#### Scenario: Edición de metadatos
- **WHEN** un usuario con permiso de edición cambia el título
- **THEN** el cambio se guarda y se refleja en el listado

### Requirement: Búsqueda y listado
El sistema SHALL listar solo documentos a los que el usuario tiene acceso y permitir buscar por título y etiqueta, y filtrar por tipo y estado de vigencia.

#### Scenario: Búsqueda por título
- **WHEN** el usuario busca "licencia"
- **THEN** obtiene únicamente documentos accesibles cuyo título o etiquetas coinciden

### Requirement: Almacenamiento privado y acceso a archivos
El sistema SHALL almacenar los archivos de forma privada y entregarlos solo mediante URLs firmadas de corta duración a usuarios autorizados.

#### Scenario: Acceso no autorizado
- **WHEN** un usuario sin permiso solicita ver o descargar un documento
- **THEN** el sistema deniega el acceso y no entrega el archivo

#### Scenario: Vista previa y descarga
- **WHEN** un usuario con permiso de ver o descargar abre el documento
- **THEN** puede previsualizarlo (PDF/imagen) o descargarlo según su permiso

### Requirement: Eliminación de documentos
El sistema SHALL permitir eliminar un documento solo a su propietario o a quien tenga permiso de administración, borrando también el archivo y sus comparticiones y enlaces.

#### Scenario: Eliminación
- **WHEN** el propietario elimina un documento
- **THEN** el archivo, sus comparticiones y sus enlaces públicos dejan de existir y de funcionar

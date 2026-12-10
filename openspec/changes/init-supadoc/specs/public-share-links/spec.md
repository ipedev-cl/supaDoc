# Spec Delta

## Purpose

Permite entregar un documento a personas sin cuenta mediante un enlace temporal que expira y puede revocarse en cualquier momento.

## ADDED Requirements

### Requirement: Creación de enlace público
El sistema SHALL permitir a quien tenga permiso "compartir" generar un enlace con token aleatorio no predecible y una expiración obligatoria (máximo 30 días).

#### Scenario: Crear enlace
- **WHEN** el usuario crea un enlace con vigencia de 7 días
- **THEN** se genera una URL única que da acceso de solo lectura al documento hasta esa fecha

#### Scenario: Sin expiración
- **WHEN** intenta crear un enlace sin expiración o superior al máximo
- **THEN** el sistema lo rechaza

### Requirement: Acceso anónimo al enlace
El sistema SHALL permitir ver (y descargar si el enlace lo habilita) el documento sin cuenta mientras el enlace esté activo.

#### Scenario: Enlace activo
- **WHEN** un visitante abre un enlace vigente
- **THEN** ve el documento sin iniciar sesión

#### Scenario: Enlace expirado o revocado
- **WHEN** abre un enlace vencido, revocado o inexistente
- **THEN** recibe un mensaje genérico de no disponible, sin revelar si el documento existe

### Requirement: Revocación de enlaces
El sistema SHALL permitir revocar un enlace en cualquier momento con efecto inmediato para nuevos accesos.

#### Scenario: Revocar
- **WHEN** el propietario revoca un enlace
- **THEN** los siguientes accesos son rechazados

### Requirement: Opciones y control del enlace
El sistema SHALL permitir limitar el número de accesos y definir si permite descarga, y SHALL registrar la cantidad y el último acceso.

#### Scenario: Límite de accesos
- **WHEN** un enlace con límite de 3 accesos recibe el cuarto
- **THEN** se rechaza como no disponible

### Requirement: Protección del token
El sistema SHALL almacenar solo un hash del token y SHALL limitar la tasa de intentos de acceso por origen.

#### Scenario: Fuerza bruta
- **WHEN** un origen excede el límite de intentos fallidos
- **THEN** se bloquean temporalmente sus solicitudes

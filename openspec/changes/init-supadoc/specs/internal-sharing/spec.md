# Spec Delta

## Purpose

Permite compartir documentos con otros usuarios y grupos de la plataforma con un nivel de permiso definido, y retirar ese acceso.

## ADDED Requirements

### Requirement: Compartir con usuarios y grupos
El sistema SHALL permitir a quien tenga permiso "compartir" otorgar a un usuario o grupo un permiso igual o inferior al propio.

#### Scenario: Compartir con grupo
- **WHEN** el propietario comparte un documento con el grupo "Familia" con permiso "descargar"
- **THEN** todos los miembros pueden ver y descargar el documento

#### Scenario: Escalada de permiso
- **WHEN** alguien con "compartir" intenta otorgar un permiso superior al suyo
- **THEN** el sistema lo rechaza

### Requirement: Modificar y revocar accesos
El sistema SHALL permitir cambiar o revocar un acceso compartido, con efecto inmediato.

#### Scenario: Revocación
- **WHEN** se revoca el acceso de un usuario
- **THEN** el documento desaparece de su listado y las URLs ya emitidas dejan de ser utilizables al expirar su corta vigencia

### Requirement: Vista de compartidos
El sistema SHALL mostrar "Compartidos conmigo" y, a quienes gestionan, con quién está compartido cada documento.

#### Scenario: Ver compartidos conmigo
- **WHEN** un usuario abre "Compartidos conmigo"
- **THEN** ve los documentos recibidos, quién los compartió y su permiso

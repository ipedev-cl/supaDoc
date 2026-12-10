# Spec Delta

## Purpose

Permite enviar documentos o enlaces por correo y emitir avisos del sistema, dejando trazabilidad de lo enviado.

## ADDED Requirements

### Requirement: Envío de documento por correo
El sistema SHALL permitir a quien tenga permiso "compartir" enviar a una o más direcciones un correo con un enlace público temporal al documento y un mensaje opcional, sin adjuntar el archivo.

#### Scenario: Envío exitoso
- **WHEN** el usuario envía el documento a un correo con vigencia de 3 días
- **THEN** se crea el enlace temporal y el destinatario recibe el correo con ese enlace y la fecha de expiración

#### Scenario: Correo inválido
- **WHEN** alguna dirección es inválida
- **THEN** no se envía nada y se indica cuál es inválida

### Requirement: Correos del sistema
El sistema SHALL enviar por correo la verificación de cuenta, el restablecimiento de contraseña, las invitaciones a grupos y los avisos de vencimiento.

#### Scenario: Invitación a grupo
- **WHEN** se añade a un grupo a alguien aún no registrado
- **THEN** recibe un correo de invitación para registrarse

### Requirement: Registro de envíos
El sistema SHALL registrar cada envío (remitente, destinatario, documento, fecha y resultado), visible para quien lo originó.

#### Scenario: Consultar historial
- **WHEN** el usuario abre el historial de un documento
- **THEN** ve los envíos realizados y su estado

### Requirement: Límites y fallos de envío
El sistema SHALL limitar la cantidad de envíos por usuario y SHALL informar y registrar los fallos del proveedor sin perder el enlace creado.

#### Scenario: Fallo del proveedor
- **WHEN** el proveedor de correo rechaza el envío
- **THEN** el usuario ve el error, el envío queda como fallido y puede reintentarlo

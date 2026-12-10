# Spec Delta

## Purpose

Permite registrar una fecha de vencimiento opcional en los documentos y avisar con antelación para que no caduquen sin atención.

## ADDED Requirements

### Requirement: Fecha de expiración opcional
El sistema SHALL permitir asignar, cambiar o quitar una fecha de expiración en cualquier documento; los documentos sin fecha SHALL considerarse sin vencimiento.

#### Scenario: Documento sin vencimiento
- **WHEN** se guarda un documento sin fecha de expiración
- **THEN** se guarda correctamente y su estado es "sin vencimiento"

#### Scenario: Fecha en el pasado
- **WHEN** se asigna una fecha ya transcurrida
- **THEN** el documento queda en estado "vencido"

### Requirement: Estado de vigencia
El sistema SHALL derivar el estado "vigente", "por vencer" (dentro de la ventana de aviso, 30 días por defecto), "vencido" o "sin vencimiento", calculado respecto a la fecha actual.

#### Scenario: Por vencer
- **WHEN** faltan 10 días para la expiración
- **THEN** el estado es "por vencer" y se destaca en el listado

### Requirement: Recordatorios de vencimiento
El sistema SHALL enviar por correo al propietario un aviso cuando un documento entre en la ventana de aviso y otro cuando venza, sin duplicar avisos ya enviados.

#### Scenario: Aviso único
- **WHEN** la tarea diaria detecta un documento que entró en la ventana de aviso
- **THEN** se envía un solo correo y se registra para no repetirlo

### Requirement: Ventana de aviso configurable
El sistema SHALL permitir al usuario elegir los días de antelación del aviso o desactivarlo.

#### Scenario: Aviso desactivado
- **WHEN** el usuario desactiva los avisos
- **THEN** no recibe correos de vencimiento pero el estado sigue mostrándose

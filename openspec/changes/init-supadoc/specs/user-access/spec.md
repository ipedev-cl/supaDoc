# Spec Delta

## Purpose

Permite a las personas crear una cuenta y acceder de forma segura a SupaDoc, de modo que cada documento pertenezca a una identidad verificada.

## ADDED Requirements

### Requirement: Registro de usuarios
El sistema SHALL permitir registrarse con correo y contraseña y SHALL exigir verificación del correo antes de dar acceso a la aplicación.

#### Scenario: Registro exitoso
- **WHEN** una persona envía un correo válido y una contraseña que cumple la política
- **THEN** se crea la cuenta, se envía un correo de verificación y se crea su perfil

#### Scenario: Correo ya registrado
- **WHEN** se intenta registrar un correo existente
- **THEN** el sistema rechaza el registro sin revelar datos de la cuenta existente

### Requirement: Inicio y cierre de sesión
El sistema SHALL autenticar usuarios verificados y mantener su sesión hasta que cierren sesión o ésta expire.

#### Scenario: Credenciales válidas
- **WHEN** un usuario verificado ingresa credenciales correctas
- **THEN** accede a su panel de documentos

#### Scenario: Credenciales inválidas
- **WHEN** ingresa credenciales incorrectas
- **THEN** se muestra un error genérico y no se crea sesión

### Requirement: Rutas protegidas
El sistema SHALL impedir que usuarios no autenticados accedan a páginas y APIs privadas.

#### Scenario: Acceso sin sesión
- **WHEN** un visitante anónimo abre una ruta privada
- **THEN** es redirigido al inicio de sesión

### Requirement: Recuperación de contraseña
El sistema SHALL permitir restablecer la contraseña mediante un enlace enviado al correo registrado.

#### Scenario: Solicitud de restablecimiento
- **WHEN** un usuario solicita restablecer su contraseña
- **THEN** recibe un enlace de un solo uso con vigencia limitada, exista o no la cuenta (misma respuesta visible)

### Requirement: Perfil de usuario
El sistema SHALL mantener un perfil con nombre visible y correo, editable solo por su titular.

#### Scenario: Edición de nombre
- **WHEN** el usuario cambia su nombre visible
- **THEN** el nuevo nombre se muestra en grupos y comparticiones

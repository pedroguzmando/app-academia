# Correos de Guzmán Academy (Supabase Auth), en español e inglés

Cada plantilla trae los dos idiomas. Sale en inglés si la cuenta tiene `idioma: en`; si no, en español.
La app guarda ese idioma al registrarse: toma el selector de idioma del sitio (cookie `pg_idioma`) o,
si no hay, el idioma del navegador de la persona.

## Dónde se pegan
Supabase › Authentication › Emails › Templates. En cada plantilla:
- **Subject**: el contenido completo del archivo `.asunto.txt` (es una sola línea larga, pégala entera).
- **Body** (Message, en modo Source/HTML): el contenido completo del `.html`.

| Plantilla en Supabase | Asunto | Cuerpo |
|---|---|---|
| Confirm sign up | `confirmar-registro.asunto.txt` | `confirmar-registro.html` |
| Magic link | `enlace-para-entrar.asunto.txt` | `enlace-para-entrar.html` |
| Reset password | `recuperar-contrasena.asunto.txt` | `recuperar-contrasena.html` |
| Change email address | `cambiar-correo.asunto.txt` | `cambiar-correo.html` |
| Invite user | `invitacion.asunto.txt` | `invitacion.html` |
| Reauthentication | `reautenticacion.asunto.txt` | `reautenticacion.html` |

Las plantillas se probaron con el mismo motor de plantillas de Go que usa Supabase: sin idioma, con `es` y con `en`.
Si algún día el asunto llegara con las llaves `{{ }}` a la vista, usa un asunto fijo en los dos idiomas,
por ejemplo: `Confirma tu cuenta · Confirm your account`.

El logo se carga desde `https://app.pedroguzman.do/img/logo_icon.png`.

## Enviar desde un correo de pedroguzman.do (SMTP propio)
El correo que trae Supabase solo sirve para pruebas: manda muy pocos por hora y solo a los miembros del proyecto.
Para producción: Authentication › Emails › SMTP Settings con un proveedor (por ejemplo Resend).
- Remitente: `no-reply@pedroguzman.do`, nombre `Guzmán Academy`.
- En el proveedor se verifica el dominio pedroguzman.do agregando los registros DNS que te da (DKIM y SPF).
  No tocan el correo que ya usa el dominio.

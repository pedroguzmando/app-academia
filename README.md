# app.pedroguzman.do · Guzmán Academy (Millstone Core)

Dashboard de la plataforma: panel del equipo de Pedro, app del estudiante y portal del profesor.
Next.js 16 + Supabase. Aquí vive la base de datos (carpeta `supabase/`); el sitio
(`pedroguzman.do`) usa el mismo proyecto de Supabase.

| Proyecto | Carpeta | Dominio |
|---|---|---|
| Dashboard (este) | `app.pedroguzman.do` | app.pedroguzman.do |
| Sitio | `pedroguzman.do` | demo.pedroguzman.do, luego pedroguzman.do |
| Demo de la propuesta | `pedroguzman.do\public\demo` (dentro del sitio) | demo.pedroguzman.do/demo |

## Arrancar en tu computadora
```bash
pnpm install
cp .env.example .env.local   # llena las variables de Supabase
pnpm dev                     # http://localhost:9000
```

## Qué hay
- **Panel (equipo)**: Resumen del día, Agenda, Leads, Comprobantes, Programas y cohortes, Estudiantes, Contabilidad, Comunicados, Marketing (Enlaces + Instagram), Usuarios y roles. Cada rol ve lo suyo; Dirección ve todo.
- **Ver como (solo Dirección)**: menú lateral › *Ver como…*. Puedes ver la plataforma como un rol del equipo (Ventas, Contabilidad, Coordinación académica, Soporte), como un estudiante concreto o como un profesor. Aparece una franja amarilla arriba y es **solo lectura**: cualquier cambio se bloquea hasta que tocas «Volver a mi vista».
- **Cuenta**: el acceso vive en la página de Guzmán Academy del sitio (`pedroguzman.do/guzman-academy`): entrar con contraseña o con enlace por correo, crear cuenta y recuperar la contraseña. Esos formularios llegan a `app/auth/entrar`, `auth/registro`, `auth/recuperar` y `auth/enlace`, que solo aceptan envíos desde el sitio de Pedro. `/login`, `/registro` y `/recuperar` de la app solo redirigen allí. El correo de recuperación lleva a `/nueva-clave` en la app.
- **Estudiante**: registro, inscripción, comprobante de pago (sube directo a Storage privado), lecciones con avance, clases, comunicados y certificados.
- **Profesor**: sus cohortes, estudiantes y próximas clases.

## Conectar Supabase (una sola vez)
1. Crea el proyecto en supabase.com.
2. SQL Editor, en este orden: `supabase/migrations/0001_esquema.sql`, `0002_seguridad.sql`, `supabase/seed.sql`.
3. Authentication › URL Configuration: Site URL `https://app.pedroguzman.do`; Redirect URLs `https://app.pedroguzman.do/**` y `http://localhost:9000/**`
   (con `/**` al final, porque los enlaces de los correos llevan a dónde volver, por ejemplo `/auth/callback?next=/nueva-clave`).
   Correos en español: Authentication › Emails › Templates, con los archivos de `supabase/correos` (ver su LEEME.md).
4. Copia la URL y la *publishable key* a `.env.local` (y a Vercel). Pon las mismas dos en el proyecto del sitio.
5. Crea tu cuenta en la página de Guzmán Academy del sitio (o en Supabase › Authentication) y hazte Dirección:
   ```sql
   update public.perfiles set rol = 'direccion' where email = 'TU-CORREO';
   ```

## Vercel
Proyecto nuevo desde este repositorio, framework Next.js, dominio `app.pedroguzman.do`, variables de `.env.example`.

## Comprobar la base de datos
`pnpm db:check` corre las migraciones en un Postgres local (PGlite) y prueba los permisos.

## Pendiente
Datos bancarios y pasarela de tarjeta, correos automáticos, videos de las lecciones, publicación automática en Instagram (Meta), versión en inglés, Graphify.

-- Guzmán Academy sobre Millstone Core · esquema base
-- Ejecuta este archivo en Supabase (SQL Editor o `supabase db push`). Después corre 0002_seguridad.sql y seed.sql.

-- gen_random_uuid() viene incluido en Postgres 13+ (Supabase usa 15+).

-- ---------- Tipos ----------
create type public.rol_app as enum ('direccion','ventas','contabilidad','academica','soporte','profesor','estudiante');
create type public.tipo_programa as enum ('mentoria','curso','inhouse','evento','libro');
create type public.estado_inscripcion as enum ('pendiente_pago','activa','completada','cancelada');
create type public.estado_pago as enum ('pendiente','aprobado','rechazado');
create type public.metodo_pago as enum ('transferencia','tarjeta','efectivo','paypal');
create type public.estado_lead as enum ('nuevo','contactado','agendado','inscrito','perdido');
create type public.tipo_sesion as enum ('clase','diagnostico','mentoria','evento');
create type public.estado_ig as enum ('por_publicar','programado','publicado','descartado');

-- ---------- Personas ----------
create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nombre text not null default '',
  telefono text,
  empresa text,
  rol public.rol_app not null default 'estudiante',
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Crea el perfil cuando alguien se registra. Siempre entra como estudiante;
-- Dirección cambia el rol desde el panel (Usuarios).
create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, email, nombre, telefono)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)),
          new.raw_user_meta_data->>'telefono');
  return new;
end $$;

create trigger al_registrarse after insert on auth.users
  for each row execute function public.crear_perfil();

-- ---------- Oferta académica ----------
create table public.programas (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  nombre text not null,
  tipo public.tipo_programa not null,
  etiqueta text,                 -- «Mentoría · 6 sesiones en vivo»
  tagline text,
  descripcion text,
  imagen text,                   -- ruta en /public/img o URL
  precio_usd numeric(10,2),      -- null = cotización
  precio_ejemplo boolean not null default false,
  sesiones int,
  publicado boolean not null default true,
  acepta_tarjeta boolean not null default false,
  formas_pago text[] not null default '{Pago único}',
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create table public.cohortes (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid not null references public.programas(id) on delete cascade,
  nombre text not null,          -- «Cohorte A»
  inicio date,
  fin date,
  profesor_id uuid references public.perfiles(id) on delete set null,
  cupo int,
  abierta boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.modulos (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid not null references public.programas(id) on delete cascade,
  titulo text not null,
  orden int not null default 0
);

create table public.lecciones (
  id uuid primary key default gen_random_uuid(),
  modulo_id uuid not null references public.modulos(id) on delete cascade,
  titulo text not null,
  duracion text,                 -- «14 min», «PDF»
  video_url text,
  recurso_url text,
  orden int not null default 0
);

-- ---------- Estudiantes ----------
create table public.inscripciones (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.perfiles(id) on delete cascade,
  programa_id uuid not null references public.programas(id) on delete restrict,
  cohorte_id uuid references public.cohortes(id) on delete set null,
  estado public.estado_inscripcion not null default 'pendiente_pago',
  forma_pago text,
  created_at timestamptz not null default now(),
  unique (estudiante_id, programa_id)
);

create table public.progreso (
  estudiante_id uuid not null references public.perfiles(id) on delete cascade,
  leccion_id uuid not null references public.lecciones(id) on delete cascade,
  completada_at timestamptz not null default now(),
  primary key (estudiante_id, leccion_id)
);

create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  inscripcion_id uuid references public.inscripciones(id) on delete set null,
  estudiante_id uuid not null references public.perfiles(id) on delete cascade,
  monto numeric(12,2) not null check (monto > 0),
  moneda text not null default 'USD' check (moneda in ('USD','DOP')),
  metodo public.metodo_pago not null default 'transferencia',
  comprobante_path text,         -- ruta en el bucket privado «comprobantes»
  estado public.estado_pago not null default 'pendiente',
  nota text,
  revisado_por uuid references public.perfiles(id),
  revisado_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.certificados (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.perfiles(id) on delete cascade,
  programa_id uuid not null references public.programas(id) on delete cascade,
  codigo text unique not null default upper(substr(md5(gen_random_uuid()::text),1,10)),
  emitido_at timestamptz not null default now(),
  unique (estudiante_id, programa_id)
);

create table public.encuestas (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid references public.programas(id) on delete cascade,
  estudiante_id uuid references public.perfiles(id) on delete set null,
  nps int check (nps between 0 and 10),
  comentario text,
  created_at timestamptz not null default now()
);

-- ---------- Ventas ----------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text,
  telefono text,
  empresa text,
  programa_slug text,
  modo text not null default 'diagnostico' check (modo in ('diagnostico','inscripcion','empresa','contacto')),
  mensaje text,
  fecha_preferida date,
  hora_preferida text,
  origen text not null default 'sitio',
  estado public.estado_lead not null default 'nuevo',
  asignado_a uuid references public.perfiles(id) on delete set null,
  notas text,
  created_at timestamptz not null default now()
);

-- ---------- Agenda ----------
create table public.sesiones (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  tipo public.tipo_sesion not null default 'clase',
  cohorte_id uuid references public.cohortes(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  profesor_id uuid references public.perfiles(id) on delete set null,
  inicio timestamptz not null,
  fin timestamptz,
  enlace text,                   -- Zoom o Meet
  notas text,
  created_at timestamptz not null default now()
);

create table public.asistencias (
  sesion_id uuid not null references public.sesiones(id) on delete cascade,
  estudiante_id uuid not null references public.perfiles(id) on delete cascade,
  presente boolean not null default true,
  primary key (sesion_id, estudiante_id)
);

-- ---------- Comunidad ----------
create table public.comunicados (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  cuerpo text not null,
  programa_id uuid references public.programas(id) on delete cascade,  -- null = para todos
  autor_id uuid references public.perfiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Marketing: página de enlaces (/bio) ----------
create table public.bio_perfil (
  id int primary key default 1 check (id = 1),
  titulo text not null default 'Pedro Guzmán',
  bio text not null default '' check (char_length(bio) <= 160),
  foto text not null default 'pedro' check (foto in ('pedro','logo')),
  tema text not null default 'oscuro' check (tema in ('oscuro','claro')),
  vistas bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table public.bio_enlaces (
  id uuid primary key default gen_random_uuid(),
  texto text not null,
  url text not null,
  icono text not null default 'link',
  visible boolean not null default true,
  destacado boolean not null default false,
  orden int not null default 0,
  clics bigint not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Marketing: Instagram ----------
create table public.ig_posts (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  pilar text not null default 'tip' check (pilar in ('frase','tip','reel','podcast','testimonio','academia')),
  formato text not null default 'post' check (formato in ('post','carrusel','reel','historia')),
  caption text,
  fuente text,                   -- Blog, Podcast, Testimonios
  estado public.estado_ig not null default 'por_publicar',
  programado_para timestamptz,
  publicado_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Ajustes ----------
create table public.ajustes (
  clave text primary key,
  valor jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- Índices ----------
create index on public.inscripciones (programa_id);
create index on public.pagos (estado, created_at desc);
create index on public.leads (estado, created_at desc);
create index on public.sesiones (inicio);
create index on public.lecciones (modulo_id, orden);
create index on public.modulos (programa_id, orden);
create index on public.bio_enlaces (orden);
create index on public.ig_posts (estado, programado_para);

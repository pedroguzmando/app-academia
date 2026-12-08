-- Guzmán Academy · permisos (Row Level Security) y funciones públicas
-- Regla general: el estudiante solo ve lo suyo; cada rol del equipo ve lo de su área; Dirección ve todo.

-- ---------- Funciones de apoyo ----------
create or replace function public.mi_rol()
returns public.rol_app language sql stable security definer set search_path = public as $$
  select rol from public.perfiles where id = auth.uid()
$$;

create or replace function public.tiene_rol(roles public.rol_app[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and (rol = 'direccion' or rol = any(roles)))
$$;

create or replace function public.es_equipo()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol in ('direccion','ventas','contabilidad','academica','soporte'))
$$;

create or replace function public.inscrito_activo(p_programa uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.inscripciones
                 where estudiante_id = auth.uid() and programa_id = p_programa and estado in ('activa','completada'))
$$;

create or replace function public.da_clase_en(p_programa uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.cohortes where programa_id = p_programa and profesor_id = auth.uid())
$$;

-- Nadie puede cambiarse el rol a sí mismo: solo Dirección (desde el panel) cambia roles.
create or replace function public.proteger_rol()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() es null en el SQL Editor y con la service key: así se nombra a la primera Dirección.
  if new.rol is distinct from old.rol and auth.uid() is not null and not public.tiene_rol('{}') then
    raise exception 'Solo Dirección puede cambiar roles';
  end if;
  return new;
end $$;
create trigger proteger_rol before update on public.perfiles
  for each row execute function public.proteger_rol();

-- Al aprobar un pago, la inscripción queda activa.
create or replace function public.al_aprobar_pago()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.estado = 'aprobado' and old.estado is distinct from 'aprobado' and new.inscripcion_id is not null then
    update public.inscripciones set estado = 'activa' where id = new.inscripcion_id and estado = 'pendiente_pago';
  end if;
  return new;
end $$;
create trigger al_aprobar_pago after update on public.pagos
  for each row execute function public.al_aprobar_pago();

-- Página /bio: contar visitas y clics sin abrir la tabla al público.
create or replace function public.bio_registrar(p_tipo text, p_enlace uuid default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_url text;
begin
  if p_tipo = 'vista' then
    update public.bio_perfil set vistas = vistas + 1 where id = 1;
    return null;
  elsif p_tipo = 'clic' then
    update public.bio_enlaces set clics = clics + 1 where id = p_enlace and visible returning url into v_url;
    return v_url;
  end if;
  return null;
end $$;

-- Verificación pública de certificados por código.
create or replace function public.verificar_certificado(p_codigo text)
returns table (estudiante text, programa text, emitido_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.nombre, g.nombre, c.emitido_at
  from public.certificados c
  join public.perfiles p on p.id = c.estudiante_id
  join public.programas g on g.id = c.programa_id
  where c.codigo = upper(p_codigo)
$$;

grant execute on function public.bio_registrar(text, uuid) to anon, authenticated;
grant execute on function public.verificar_certificado(text) to anon, authenticated;

-- ---------- Activar RLS ----------
alter table public.perfiles      enable row level security;
alter table public.programas     enable row level security;
alter table public.cohortes      enable row level security;
alter table public.modulos       enable row level security;
alter table public.lecciones     enable row level security;
alter table public.inscripciones enable row level security;
alter table public.progreso      enable row level security;
alter table public.pagos         enable row level security;
alter table public.certificados  enable row level security;
alter table public.encuestas     enable row level security;
alter table public.leads         enable row level security;
alter table public.sesiones      enable row level security;
alter table public.asistencias   enable row level security;
alter table public.comunicados   enable row level security;
alter table public.bio_perfil    enable row level security;
alter table public.bio_enlaces   enable row level security;
alter table public.ig_posts      enable row level security;
alter table public.ajustes       enable row level security;

-- ---------- perfiles ----------
create policy "perfil propio" on public.perfiles for select using (id = auth.uid());
create policy "equipo ve perfiles" on public.perfiles for select using (public.es_equipo());
create policy "profesor ve a sus estudiantes" on public.perfiles for select using (
  public.mi_rol() = 'profesor' and exists (
    select 1 from public.inscripciones i join public.cohortes c on c.id = i.cohorte_id
    where i.estudiante_id = perfiles.id and c.profesor_id = auth.uid()));
create policy "editar perfil propio" on public.perfiles for update using (id = auth.uid());
create policy "direccion edita perfiles" on public.perfiles for update using (public.tiene_rol('{}'));

-- ---------- oferta (lectura pública) ----------
create policy "programas publicados" on public.programas for select using (publicado or public.es_equipo());
create policy "academica gestiona programas" on public.programas for all
  using (public.tiene_rol('{academica}')) with check (public.tiene_rol('{academica}'));

create policy "cohortes visibles" on public.cohortes for select using (true);
create policy "academica gestiona cohortes" on public.cohortes for all
  using (public.tiene_rol('{academica}')) with check (public.tiene_rol('{academica}'));

create policy "modulos visibles" on public.modulos for select using (true);
create policy "academica gestiona modulos" on public.modulos for all
  using (public.tiene_rol('{academica}')) with check (public.tiene_rol('{academica}'));

-- El contenido de las lecciones solo para inscritos, profesores del programa y el equipo.
create policy "lecciones para inscritos" on public.lecciones for select using (
  public.es_equipo() or exists (
    select 1 from public.modulos m where m.id = lecciones.modulo_id
    and (public.inscrito_activo(m.programa_id) or public.da_clase_en(m.programa_id))));
create policy "academica gestiona lecciones" on public.lecciones for all
  using (public.tiene_rol('{academica}')) with check (public.tiene_rol('{academica}'));

-- ---------- inscripciones ----------
create policy "mis inscripciones" on public.inscripciones for select using (estudiante_id = auth.uid());
create policy "inscribirme" on public.inscripciones for insert
  with check (estudiante_id = auth.uid() and estado = 'pendiente_pago');
create policy "equipo ve inscripciones" on public.inscripciones for select using (public.es_equipo());
create policy "profesor ve inscripciones de sus cohortes" on public.inscripciones for select using (
  exists (select 1 from public.cohortes c where c.id = inscripciones.cohorte_id and c.profesor_id = auth.uid()));
create policy "equipo gestiona inscripciones" on public.inscripciones for all
  using (public.tiene_rol('{ventas,academica,contabilidad}')) with check (public.tiene_rol('{ventas,academica,contabilidad}'));

-- ---------- progreso ----------
create policy "mi progreso" on public.progreso for all
  using (estudiante_id = auth.uid()) with check (estudiante_id = auth.uid() and exists (
    select 1 from public.lecciones l join public.modulos m on m.id = l.modulo_id
    where l.id = progreso.leccion_id and public.inscrito_activo(m.programa_id)));
create policy "equipo y profesores ven progreso" on public.progreso for select using (
  public.es_equipo() or public.mi_rol() = 'profesor');

-- ---------- pagos ----------
create policy "mis pagos" on public.pagos for select using (estudiante_id = auth.uid());
create policy "subir mi comprobante" on public.pagos for insert
  with check (estudiante_id = auth.uid() and estado = 'pendiente');
create policy "equipo ve pagos" on public.pagos for select using (public.tiene_rol('{contabilidad,ventas,soporte}'));
create policy "contabilidad valida pagos" on public.pagos for update
  using (public.tiene_rol('{contabilidad,soporte}')) with check (public.tiene_rol('{contabilidad,soporte}'));

-- ---------- certificados y encuestas ----------
create policy "mis certificados" on public.certificados for select using (estudiante_id = auth.uid());
create policy "academica gestiona certificados" on public.certificados for all
  using (public.tiene_rol('{academica}')) with check (public.tiene_rol('{academica}'));

create policy "responder encuesta" on public.encuestas for insert with check (estudiante_id = auth.uid());
create policy "equipo ve encuestas" on public.encuestas for select using (public.tiene_rol('{academica}'));

-- ---------- leads ----------
-- El formulario del sitio entra como anónimo: solo puede crear un lead nuevo, nunca leer.
create policy "sitio crea leads" on public.leads for insert to anon, authenticated
  with check (estado = 'nuevo' and asignado_a is null and notas is null);
create policy "ventas ve leads" on public.leads for select using (public.tiene_rol('{ventas,soporte}'));
create policy "ventas gestiona leads" on public.leads for update
  using (public.tiene_rol('{ventas,soporte}')) with check (public.tiene_rol('{ventas,soporte}'));
create policy "direccion borra leads" on public.leads for delete using (public.tiene_rol('{}'));

-- ---------- agenda ----------
create policy "equipo ve agenda" on public.sesiones for select using (public.es_equipo());
create policy "profesor ve sus sesiones" on public.sesiones for select using (profesor_id = auth.uid());
create policy "estudiante ve sus clases" on public.sesiones for select using (
  exists (select 1 from public.inscripciones i where i.cohorte_id = sesiones.cohorte_id
          and i.estudiante_id = auth.uid() and i.estado in ('activa','completada')));
create policy "equipo gestiona agenda" on public.sesiones for all
  using (public.tiene_rol('{academica,ventas,soporte}')) with check (public.tiene_rol('{academica,ventas,soporte}'));

create policy "mi asistencia" on public.asistencias for select using (estudiante_id = auth.uid());
create policy "profesor toma asistencia" on public.asistencias for all using (
  public.es_equipo() or exists (select 1 from public.sesiones s where s.id = asistencias.sesion_id and s.profesor_id = auth.uid()))
  with check (
  public.es_equipo() or exists (select 1 from public.sesiones s where s.id = asistencias.sesion_id and s.profesor_id = auth.uid()));

-- ---------- comunicados ----------
create policy "leer comunicados" on public.comunicados for select using (
  public.es_equipo() or public.mi_rol() = 'profesor' or programa_id is null or public.inscrito_activo(programa_id));
create policy "equipo publica comunicados" on public.comunicados for all
  using (public.tiene_rol('{academica,ventas,soporte}')) with check (public.tiene_rol('{academica,ventas,soporte}'));

-- ---------- marketing ----------
create policy "bio publica" on public.bio_perfil for select using (true);
create policy "marketing edita bio" on public.bio_perfil for update
  using (public.tiene_rol('{ventas,soporte}')) with check (public.tiene_rol('{ventas,soporte}'));

create policy "enlaces visibles" on public.bio_enlaces for select using (visible or public.tiene_rol('{ventas,soporte}'));
create policy "marketing gestiona enlaces" on public.bio_enlaces for all
  using (public.tiene_rol('{ventas,soporte}')) with check (public.tiene_rol('{ventas,soporte}'));

create policy "marketing gestiona instagram" on public.ig_posts for all
  using (public.tiene_rol('{ventas,soporte}')) with check (public.tiene_rol('{ventas,soporte}'));

-- ---------- ajustes ----------
create policy "ajustes publicos" on public.ajustes for select using (true);
create policy "direccion edita ajustes" on public.ajustes for all using (public.tiene_rol('{}')) with check (public.tiene_rol('{}'));

-- ---------- Storage: comprobantes (privado) ----------
insert into storage.buckets (id, name, public) values ('comprobantes', 'comprobantes', false)
  on conflict (id) do nothing;

create policy "subir mis comprobantes" on storage.objects for insert to authenticated
  with check (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "ver mis comprobantes" on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and ((storage.foldername(name))[1] = auth.uid()::text
         or public.tiene_rol('{contabilidad,ventas,soporte}')));

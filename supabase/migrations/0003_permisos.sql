-- Guzmán Academy · permisos de las tablas para la API de Supabase
-- Los proyectos nuevos de Supabase ya no dan acceso automático a las tablas de "public":
-- sin estos grants, la app recibe "permission denied" aunque las políticas RLS lo permitan.
-- Las políticas de 0002_seguridad.sql siguen decidiendo qué fila ve cada quien.

grant usage on schema public to anon, authenticated;

-- Usuarios con sesión: todas las operaciones, filtradas por RLS.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Visitantes sin sesión: leer lo público y dejar leads (formularios del sitio), filtrado por RLS.
grant select on all tables in schema public to anon;
grant insert on public.leads to anon;
grant execute on all functions in schema public to anon;

-- Tablas y funciones que se creen más adelante heredan lo mismo.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
alter default privileges in schema public grant select on tables to anon;

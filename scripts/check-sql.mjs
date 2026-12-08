// Valida las migraciones y el seed contra un Postgres local (PGlite) con un esquema auth/storage mínimo
// que imita el de Supabase. Uso: npm run db:check
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const db = new PGlite();
const stub = `
create role anon; create role authenticated;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
`;
const files = ['supabase/migrations/0001_esquema.sql', 'supabase/migrations/0002_seguridad.sql', 'supabase/seed.sql'];
await db.exec(stub);
for (const f of files) {
  try { await db.exec(readFileSync(f, 'utf8')); console.log('ok  ', f); }
  catch (e) { console.error('FALLA', f, '\n', e.message); process.exit(1); }
}

// Pruebas rápidas de permisos
const q = async (sql) => (await db.query(sql)).rows;
await db.exec(`insert into auth.users (id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001','pedro@x.com','{"nombre":"Pedro"}'),
 ('00000000-0000-0000-0000-000000000002','ana@x.com','{"nombre":"Ana"}');
 update public.perfiles set rol='direccion' where email='pedro@x.com';
 grant usage on schema public to anon, authenticated;
 grant select, insert, update, delete on all tables in schema public to anon, authenticated;`);
const as = async (uid, role, sql) => {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub','${uid}',false);`);
  try { return await q(sql); } finally { await db.exec('reset role;'); }
};
const ana = '00000000-0000-0000-0000-000000000002', pedro = '00000000-0000-0000-0000-000000000001';
const checks = [];
const t = (name, ok) => { checks.push([name, ok]); };
t('anónimo ve programas publicados', (await as('', 'anon', 'select count(*)::int n from public.programas'))[0].n === 10);
t('anónimo NO ve lecciones', (await as('', 'anon', 'select count(*)::int n from public.lecciones'))[0].n === 0);
await as('', 'anon', `insert into public.leads (nombre,email,modo) values ('Lead prueba','l@x.com','diagnostico')`);
t('anónimo crea lead', true);
t('anónimo NO lee leads', (await as('', 'anon', 'select count(*)::int n from public.leads'))[0].n === 0);
t('dirección lee leads', (await as(pedro, 'authenticated', 'select count(*)::int n from public.leads'))[0].n === 1);
t('estudiante ve solo su perfil', (await as(ana, 'authenticated', 'select count(*)::int n from public.perfiles'))[0].n === 1);
let blocked = false;
try { await as(ana, 'authenticated', `update public.perfiles set rol='direccion' where id='${ana}'`); } catch { blocked = true; }
t('estudiante NO se sube el rol', blocked);
await as(ana, 'authenticated', `insert into public.inscripciones (estudiante_id, programa_id) select '${ana}', id from public.programas where slug='impulso'`);
t('estudiante sin pago NO ve lecciones', (await as(ana, 'authenticated', 'select count(*)::int n from public.lecciones'))[0].n === 0);
await as(ana, 'authenticated', `insert into public.pagos (inscripcion_id, estudiante_id, monto) select id, '${ana}', 497 from public.inscripciones where estudiante_id='${ana}'`);
await as(pedro, 'authenticated', `update public.pagos set estado='aprobado' where estudiante_id='${ana}'`);
t('aprobar pago activa inscripción', (await q(`select estado from public.inscripciones where estudiante_id='${ana}'`))[0].estado === 'activa');
t('estudiante activo ve lecciones de su programa', (await as(ana, 'authenticated', 'select count(*)::int n from public.lecciones'))[0].n === 10);
t('bio_registrar clic devuelve url', !!(await as('', 'anon', `select public.bio_registrar('clic', (select id from public.bio_enlaces where orden=1)) u`))[0].u);
let fail = 0;
for (const [n, ok] of checks) { console.log(ok ? 'ok  ' : 'FALLA', n); if (!ok) fail++; }
process.exit(fail ? 1 : 0);

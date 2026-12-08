-- Guzmán Academy · datos iniciales
-- Programas reales del sitio. Los marcados con precio_ejemplo = true tienen un precio de ejemplo:
-- confírmalos con Pedro antes de abrir inscripciones.

insert into public.ajustes (clave, valor) values
  ('tasa_dop', '63'::jsonb),                                -- RD$ por US$1 (tasa de referencia)
  ('contacto', '{"whatsapp":"18292759800","email":"info@guzman.academy","telefono":"(829) 275-9800"}'::jsonb)
on conflict (clave) do nothing;

insert into public.programas (slug, nombre, tipo, etiqueta, tagline, descripcion, imagen, precio_usd, precio_ejemplo, sesiones, acepta_tarjeta, formas_pago, orden) values
  ('negociacion', 'Negociación y Cierre', 'mentoria', 'Mentoría · 6 sesiones en vivo', 'Diagnostica, Ejecuta, Transforma',
   'Técnicas de cierre, acceso a comunidad, sesión especial Crossover y mentoría de situaciones.', '/img/pedro_sala.jpg', 497, false, 6, true, '{Pago único,2 cuotas}', 1),
  ('impulso', 'Impulso Digital', 'mentoria', 'Mentoría · 6 sesiones en vivo', 'Herramientas que trabajan por ti',
   'Material descargable, herramientas digitales, acceso a grabaciones y acompañamiento con soporte.', '/img/pedro_salon.jpg', 497, false, 6, true, '{Pago único,2 cuotas}', 2),
  ('alto-impacto', 'Ventas de Alto Impacto', 'curso', 'Curso online', 'Del ebook a un curso a tu ritmo',
   'Los secretos para realizar más ventas, convertidos en módulos con video, ejercicios y certificado.', '/img/ebook_vai.jpg', 197, true, null, false, '{Pago único}', 3),
  ('reactiva', 'Reactiva tus clientes', 'curso', 'Curso online', 'Con el poder de tu teléfono',
   '20 consejos para reactivar tu cartera, llevados a lecciones cortas con retos semanales.', '/img/ebook_reactiva.jpg', 97, true, null, false, '{Pago único}', 4),
  ('ventas-efectivas', 'Ventas Efectivas', 'inhouse', 'Programa para empresas', 'Para equipos comerciales',
   'Entrenamiento en tu empresa para que tu equipo venda con método.', '/img/expo_02.jpg', null, false, null, false, '{Cotización}', 5),
  ('vendedor-resultados', 'Vendedor de Resultados', 'inhouse', 'Programa para empresas', 'Del esfuerzo al resultado',
   'Programa para equipos que necesitan pasar de la actividad a los cierres.', '/img/gal_02.jpg', null, false, null, false, '{Cotización}', 6),
  ('workshop', 'Workshop de Ventas', 'inhouse', 'Programa para empresas', 'Una jornada intensiva',
   'Taller práctico de un día para tu equipo comercial.', '/img/expo_11.jpg', null, false, null, false, '{Cotización}', 7),
  ('conferencia', 'Conferencias que inspiran resultados', 'inhouse', 'Conferencia', 'Para tu evento o convención',
   'Conferencias para empresas y eventos sobre ventas, liderazgo e influencia.', '/img/hero_escenario.jpg', null, false, null, false, '{Cotización}', 8),
  ('expansion', 'Expansión y Evolución 2026', 'evento', 'Evento', 'El evento donde se transforma tu mentalidad',
   'Conecta con líderes, aprende estrategias reales y vive una experiencia que impulsa tu crecimiento.', '/img/expo_00.jpg', 149, true, null, true, '{Pago único}', 9),
  ('fidelizar', 'Fidelizar para vender', 'libro', 'Nuevo libro', 'El nuevo orden de las ventas y la negociación',
   'El libro de Pedro Guzmán sobre fidelización, ventas y negociación.', '/img/libro.jpg', 25, true, null, true, '{Pago único}', 10)
on conflict (slug) do nothing;

-- Contenido de las mentorías (los títulos vienen del demo; los videos se suben después).
with p as (select id from public.programas where slug = 'impulso'),
m as (
  insert into public.modulos (programa_id, titulo, orden)
  select p.id, x.t, x.o from p, (values
    ('Sesión 1 · Diagnóstico de tu proceso comercial',1),
    ('Sesión 2 · Herramientas digitales',2),
    ('Sesión 3 · Mensajes que conectan',3),
    ('Sesión 4 · Seguimiento',4),
    ('Sesión 5 y 6 · Sesión especial con cierre',5)) as x(t,o)
  returning id, orden)
insert into public.lecciones (modulo_id, titulo, duracion, orden)
select m.id, l.t, l.d, l.o from m join (values
  (1,'Dónde se pierden tus ventas','14 min',1),(1,'Tu mapa de prospección','11 min',2),
  (2,'Herramientas para prospectar','16 min',1),(2,'Material descargable: plantillas','PDF',2),
  (3,'Mensajes que conectan y convierten','18 min',1),(3,'Tu primer guion por WhatsApp','9 min',2),
  (4,'Seguimiento sin perseguir','15 min',1),(4,'Automatiza tu seguimiento','12 min',2),
  (5,'Sesión especial con cierre','45 min',1),(5,'Plan de los próximos 90 días','10 min',2)) as l(mo,t,d,o) on l.mo = m.orden;

with p as (select id from public.programas where slug = 'negociacion'),
m as (
  insert into public.modulos (programa_id, titulo, orden)
  select p.id, x.t, x.o from p, (values
    ('Técnicas de cierre',1),('Manejo de objeciones',2),('Sesión especial: Crossover',3),('Mentoría de situaciones',4)) as x(t,o)
  returning id, orden)
insert into public.lecciones (modulo_id, titulo, duracion, orden)
select m.id, l.t, l.d, l.o from m join (values
  (1,'Las señales de compra','13 min',1),(1,'Cierres que no presionan','17 min',2),
  (2,'Una objeción no es un NO','15 min',1),(2,'«Está caro» y «Lo voy a pensar»','14 min',2),
  (3,'Crossover en vivo (grabación)','52 min',1),
  (4,'Casos reales del grupo','40 min',1)) as l(mo,t,d,o) on l.mo = m.orden;

with p as (select id from public.programas where slug = 'alto-impacto'),
m as (insert into public.modulos (programa_id, titulo, orden) select p.id, 'Los 7 secretos para realizar más ventas', 1 from p returning id)
insert into public.lecciones (modulo_id, titulo, duracion, orden)
select m.id, l.t, l.d, l.o from m, (values ('Secretos 1 al 3','12 min',1),('Secretos 4 al 7','15 min',2),('Evaluación final','10 preguntas',3)) as l(t,d,o);

insert into public.cohortes (programa_id, nombre, abierta)
select id, 'Cohorte A', true from public.programas where slug in ('impulso','negociacion');

-- Página de enlaces
insert into public.bio_perfil (id, titulo, bio, foto, tema) values
  (1, 'Pedro Guzmán', 'Coach de ventas. Multiplico resultados para equipos de ventas y marcas personales. Mentoría y conferencias.', 'pedro', 'oscuro')
on conflict (id) do nothing;

insert into public.bio_enlaces (texto, url, icono, visible, destacado, orden) values
  ('Agenda tu diagnóstico', '/diagnostico', 'cal', true, true, 1),
  ('Programas de Guzmán Academy', '/programas', 'cap', true, false, 2),
  ('Escríbeme por WhatsApp', 'https://wa.me/18292759800', 'wa', true, false, 3),
  ('Influencia, el podcast', 'https://pedroguzman.do', 'mic', true, false, 4),
  ('Portal de estudiantes', 'https://app.pedroguzman.do', 'star', true, false, 5),
  ('Sígueme en Instagram', 'https://www.instagram.com/pedroguzman.do', 'ig', true, false, 6),
  ('Escríbenos un correo', 'mailto:info@guzman.academy', 'mail', false, false, 7);

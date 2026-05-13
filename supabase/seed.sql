-- =============================================================================
-- Seed inicial — categorías, productos, distritos (sin geom), lugares semilla
-- =============================================================================
-- El catálogo se carga vía el script scripts/seed_catalog.ts desde
-- data/product_catalog.json (fuente única de verdad).
-- Este archivo seedea solo lo que el script NO carga: distritos y lugares.
-- Si prefieres cargar todo desde SQL, agrega INSERTs aquí.

-- -----------------------------------------------------------------------------
-- Distritos de Lima Metropolitana (sin geometría aún)
-- La geometría se carga con scripts/load_districts.ts cuando
-- data/lima_districts.geojson esté disponible.
-- -----------------------------------------------------------------------------
insert into public.districts (name) values
  ('Ancón'),
  ('Ate'),
  ('Barranco'),
  ('Breña'),
  ('Carabayllo'),
  ('Cercado de Lima'),
  ('Chaclacayo'),
  ('Chorrillos'),
  ('Cieneguilla'),
  ('Comas'),
  ('El Agustino'),
  ('Independencia'),
  ('Jesús María'),
  ('La Molina'),
  ('La Victoria'),
  ('Lince'),
  ('Los Olivos'),
  ('Lurigancho-Chosica'),
  ('Lurín'),
  ('Magdalena del Mar'),
  ('Miraflores'),
  ('Pachacámac'),
  ('Pucusana'),
  ('Pueblo Libre'),
  ('Puente Piedra'),
  ('Punta Hermosa'),
  ('Punta Negra'),
  ('Rímac'),
  ('San Bartolo'),
  ('San Borja'),
  ('San Isidro'),
  ('San Juan de Lurigancho'),
  ('San Juan de Miraflores'),
  ('San Luis'),
  ('San Martín de Porres'),
  ('San Miguel'),
  ('Santa Anita'),
  ('Santa María del Mar'),
  ('Santa Rosa'),
  ('Santiago de Surco'),
  ('Surquillo'),
  ('Villa El Salvador'),
  ('Villa María del Triunfo')
on conflict (name) do nothing;

-- -----------------------------------------------------------------------------
-- Lugares semilla (mercados emblemáticos + sucursales representativas)
-- Coordenadas aproximadas de Google Maps; ajustar si es necesario.
-- -----------------------------------------------------------------------------
insert into public.places (name, place_type, chain_slug, location, address_text, district) values
  ('Mercado Central de Lima',          'mercado',       null,          ST_GeogFromText('SRID=4326;POINT(-77.0257 -12.0529)'), 'Jr. Ucayali, Cercado de Lima',          'Cercado de Lima'),
  ('Mercado La Parada',                 'mercado',       null,          ST_GeogFromText('SRID=4326;POINT(-77.0156 -12.0667)'), 'Av. 28 de Julio, La Victoria',          'La Victoria'),
  ('Mercado Minka',                     'mercado',       null,          ST_GeogFromText('SRID=4326;POINT(-77.1264 -12.0408)'), 'Av. Argentina, Callao',                 'Cercado de Lima'),
  ('Mercado N°1 de Surquillo',          'mercado',       null,          ST_GeogFromText('SRID=4326;POINT(-77.0205 -12.1119)'), 'Calle Narciso de la Colina, Surquillo', 'Surquillo'),
  ('Mercado de Magdalena',              'mercado',       null,          ST_GeogFromText('SRID=4326;POINT(-77.0728 -12.0902)'), 'Av. Juan de Aliaga, Magdalena',         'Magdalena del Mar'),
  ('Mercado de Productores Santa Anita','mercado',       null,          ST_GeogFromText('SRID=4326;POINT(-76.9697 -12.0431)'), 'Av. La Cultura, Santa Anita',           'Santa Anita'),
  ('Mercado de Caquetá',                'mercado',       null,          ST_GeogFromText('SRID=4326;POINT(-77.0494 -12.0317)'), 'Av. Caquetá, Rímac',                    'Rímac'),

  ('Plaza Vea San Miguel',              'supermercado',  'plaza_vea',   ST_GeogFromText('SRID=4326;POINT(-77.0825 -12.0775)'), 'Av. La Marina, San Miguel',             'San Miguel'),
  ('Plaza Vea Higuereta',               'supermercado',  'plaza_vea',   ST_GeogFromText('SRID=4326;POINT(-76.9939 -12.1297)'), 'Av. Aviación, Surco',                   'Santiago de Surco'),
  ('Plaza Vea Salaverry',               'supermercado',  'plaza_vea',   ST_GeogFromText('SRID=4326;POINT(-77.0517 -12.0950)'), 'Av. Salaverry, Jesús María',            'Jesús María'),

  ('Tottus Angamos',                    'supermercado',  'tottus',      ST_GeogFromText('SRID=4326;POINT(-77.0211 -12.1086)'), 'Av. Angamos Este, Surquillo',           'Surquillo'),
  ('Tottus Mall del Sur',               'supermercado',  'tottus',      ST_GeogFromText('SRID=4326;POINT(-76.9711 -12.1683)'), 'Av. Pachacutec, San Juan de Miraflores','San Juan de Miraflores'),
  ('Tottus La Marina',                  'supermercado',  'tottus',      ST_GeogFromText('SRID=4326;POINT(-77.0867 -12.0772)'), 'Av. La Marina, San Miguel',             'San Miguel'),

  ('Metro Faucett',                     'supermercado',  'metro',       ST_GeogFromText('SRID=4326;POINT(-77.1075 -12.0367)'), 'Av. Faucett, Callao',                   'Cercado de Lima'),
  ('Metro Risso',                       'supermercado',  'metro',       ST_GeogFromText('SRID=4326;POINT(-77.0397 -12.0875)'), 'Av. Arenales, Lince',                   'Lince'),

  ('Wong Ovalo Gutiérrez',              'supermercado',  'wong',        ST_GeogFromText('SRID=4326;POINT(-77.0292 -12.1133)'), 'Av. Santa Cruz, Miraflores',            'Miraflores'),
  ('Wong San Borja Sur',                'supermercado',  'wong',        ST_GeogFromText('SRID=4326;POINT(-77.0036 -12.1083)'), 'Av. San Borja Sur, San Borja',          'San Borja'),

  ('Vivanda Pardo',                     'supermercado',  'vivanda',     ST_GeogFromText('SRID=4326;POINT(-77.0303 -12.1228)'), 'Av. Pardo, Miraflores',                 'Miraflores'),
  ('Vivanda La Encalada',               'supermercado',  'vivanda',     ST_GeogFromText('SRID=4326;POINT(-76.9669 -12.1078)'), 'Av. La Encalada, Surco',                'Santiago de Surco'),

  ('Primax Javier Prado',               'grifo',         'primax',      ST_GeogFromText('SRID=4326;POINT(-77.0094 -12.0903)'), 'Av. Javier Prado Este, San Isidro',     'San Isidro'),
  ('Repsol Salaverry',                  'grifo',         'repsol',      ST_GeogFromText('SRID=4326;POINT(-77.0500 -12.0961)'), 'Av. Salaverry, Jesús María',            'Jesús María'),
  ('Petroperú Faucett',                 'grifo',         'petroperu',   ST_GeogFromText('SRID=4326;POINT(-77.1100 -12.0408)'), 'Av. Faucett, Callao',                   'Cercado de Lima')
on conflict do nothing;

-- =====================================================================
-- CASTA · Fase 6: nutrición (registro manual de comidas)
-- - Biblioteca de alimentos (valores por 100 g, orientativos, de tablas
--   de composición españolas y etiquetas habituales)
-- - Alimentos propios de cada usuario
-- - Comidas favoritas
-- - Protecciones: mínimo de calorías por sexo en la base de datos
-- =====================================================================

create table if not exists alimentos (
  id bigint generated always as identity primary key,
  nombre text not null check (char_length(nombre) between 2 and 80),
  categoria text not null default 'otros',
  kcal numeric(6,1) not null check (kcal between 0 and 900),          -- por 100 g
  proteinas numeric(5,1) not null default 0 check (proteinas between 0 and 100),
  carbohidratos numeric(5,1) not null default 0 check (carbohidratos between 0 and 100),
  grasas numeric(5,1) not null default 0 check (grasas between 0 and 100),
  porcion_g numeric(6,1) not null default 100 check (porcion_g between 1 and 2000),
  porcion_nombre text,                                                 -- "1 huevo", "1 vaso"…
  creado_por uuid references auth.users on delete cascade default auth.uid(),  -- null = oficial
  busqueda text generated always as (lower(translate(nombre, 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun'))) stored,
  creado_en timestamptz not null default now()
);
create index if not exists alimentos_busqueda on alimentos (busqueda);
alter table alimentos enable row level security;
grant select, insert, update, delete on alimentos to authenticated;

drop policy if exists "veo alimentos" on alimentos;
create policy "veo alimentos" on alimentos for select using (creado_por is null or creado_por = auth.uid());
drop policy if exists "creo alimentos" on alimentos;
create policy "creo alimentos" on alimentos for insert with check (creado_por = auth.uid() or (creado_por is null and es_admin()));
drop policy if exists "edito alimentos" on alimentos;
create policy "edito alimentos" on alimentos for update using (creado_por = auth.uid() or es_admin()) with check (creado_por = auth.uid() or es_admin());
drop policy if exists "borro alimentos" on alimentos;
create policy "borro alimentos" on alimentos for delete using (creado_por = auth.uid() or es_admin());

-- Cada entrada de comida recuerda de qué alimento y cuántos gramos era
alter table comidas add column if not exists alimento_id bigint references alimentos on delete set null;
alter table comidas add column if not exists cantidad_g numeric(6,1) check (cantidad_g is null or cantidad_g between 1 and 3000);
-- Valores creíbles por entrada (antitrampas y errores de dedo)
alter table comidas drop constraint if exists comidas_macros_creibles;
alter table comidas add constraint comidas_macros_creibles check (
  kcal <= 4000 and proteinas_g between 0 and 300 and carbohidratos_g between 0 and 600 and grasas_g between 0 and 300);

-- Comidas favoritas: un conjunto de alimentos que se añade de un toque
create table if not exists comidas_favoritas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  nombre text not null check (char_length(nombre) between 1 and 60),
  momento text,
  items jsonb not null default '[]',   -- [{alimento_id, descripcion, cantidad_g, kcal, proteinas_g, carbohidratos_g, grasas_g}]
  creado_en timestamptz not null default now()
);
alter table comidas_favoritas enable row level security;
grant select, insert, update, delete on comidas_favoritas to authenticated;
drop policy if exists "mis favoritas" on comidas_favoritas;
create policy "mis favoritas" on comidas_favoritas for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Protección: el objetivo de calorías nunca baja del mínimo seguro por sexo
-- (1200 mujeres, 1500 hombres). En la app además nunca baja de tu metabolismo basal.
create or replace function proteger_objetivo_kcal() returns trigger language plpgsql as $$
begin
  if new.objetivo_kcal is not null and new.sexo = 'hombre' and new.objetivo_kcal < 1500 then
    raise exception 'Por tu salud, el objetivo mínimo es de 1500 kcal.';
  end if;
  if new.objetivo_kcal is not null and new.objetivo_kcal < 1200 then
    raise exception 'Por tu salud, el objetivo mínimo es de 1200 kcal.';
  end if;
  return new;
end $$;
drop trigger if exists perfiles_proteger_kcal on perfiles;
create trigger perfiles_proteger_kcal before insert or update of objetivo_kcal, sexo on perfiles
  for each row execute function proteger_objetivo_kcal();

-- Aviso de que la app no sustituye a un profesional (se guarda cuándo lo aceptó)
alter table perfiles add column if not exists aviso_nutricion_en timestamptz;

-- ---------- Biblioteca inicial: 190 alimentos habituales en España ----------
insert into alimentos (nombre, categoria, kcal, proteinas, carbohidratos, grasas, porcion_g, porcion_nombre, creado_por)
select * from (values
('Pechuga de pollo (cruda)','carnes',110,23,0,1.5,150,'1 pechuga',null::uuid),
('Pechuga de pollo a la plancha','carnes',160,31,0,3.6,120,'1 filete',null::uuid),
('Muslo de pollo sin piel','carnes',120,20,0,4.5,100,'1 muslo',null::uuid),
('Pollo asado con piel','carnes',215,27,0,12,150,'1 ración',null::uuid),
('Pechuga de pavo (cruda)','carnes',105,24,0,1,150,'1 filete',null::uuid),
('Fiambre de pavo','carnes',95,18,2,1.5,15,'1 loncha',null::uuid),
('Ternera magra (cruda)','carnes',130,21,0,5,150,'1 filete',null::uuid),
('Carne picada de ternera 5% grasa','carnes',135,21,0,5,125,'1 ración',null::uuid),
('Carne picada mixta (cerdo y ternera)','carnes',240,18,0,18,125,'1 ración',null::uuid),
('Hamburguesa de ternera','carnes',230,18,1,17,115,'1 hamburguesa',null::uuid),
('Lomo de cerdo (crudo)','carnes',150,21,0,7,150,'1 filete',null::uuid),
('Solomillo de cerdo','carnes',120,22,0,3.5,150,'1 ración',null::uuid),
('Costillas de cerdo','carnes',290,18,0,24,150,'1 ración',null::uuid),
('Cordero (pierna)','carnes',230,18,0,17,150,'1 ración',null::uuid),
('Conejo','carnes',130,21,0,5,150,'1 ración',null::uuid),
('Jamón serrano','embutidos',240,30,0,13,20,'2 lonchas',null::uuid),
('Jamón ibérico','embutidos',375,31,0,28,20,'2 lonchas',null::uuid),
('Jamón cocido / York','embutidos',110,19,1.5,3,15,'1 loncha',null::uuid),
('Chorizo','embutidos',455,24,2,39,20,'4 rodajas',null::uuid),
('Salchichón','embutidos',430,26,1,36,20,'4 rodajas',null::uuid),
('Lomo embuchado','embutidos',215,38,1,7,20,'4 lonchas',null::uuid),
('Bacon','embutidos',400,14,1,38,20,'2 lonchas',null::uuid),
('Salchichas Frankfurt','embutidos',280,12,2,25,40,'1 salchicha',null::uuid),
('Salmón','pescados',200,20,0,13,150,'1 filete',null::uuid),
('Atún al natural (lata, escurrido)','pescados',110,25,0,1,56,'1 lata',null::uuid),
('Atún en aceite (lata, escurrido)','pescados',190,26,0,9.5,56,'1 lata',null::uuid),
('Merluza','pescados',80,17,0,1.5,150,'1 filete',null::uuid),
('Bacalao fresco','pescados',80,18,0,0.7,150,'1 filete',null::uuid),
('Lubina','pescados',100,19,0,2.5,150,'1 filete',null::uuid),
('Dorada','pescados',95,19,0,2,150,'1 filete',null::uuid),
('Sardinas en aceite (lata)','pescados',210,24,0,12.5,85,'1 lata',null::uuid),
('Caballa','pescados',200,19,0,14,150,'1 filete',null::uuid),
('Gambas / langostinos','pescados',90,20,0,1,100,'1 ración',null::uuid),
('Mejillones al vapor','pescados',85,12,3,2.5,100,'1 ración',null::uuid),
('Calamares a la romana','pescados',230,13,17,12,100,'1 ración',null::uuid),
('Sepia / calamar a la plancha','pescados',85,16,1,1.5,150,'1 ración',null::uuid),
('Pulpo cocido','pescados',80,15,2,1,150,'1 ración',null::uuid),
('Surimi / palitos de cangrejo','pescados',95,8,14,0.5,15,'1 palito',null::uuid),
('Huevo entero','huevos y lácteos',145,12.5,0.7,10,60,'1 huevo',null::uuid),
('Clara de huevo','huevos y lácteos',50,11,0.7,0.2,35,'1 clara',null::uuid),
('Tortilla francesa','huevos y lácteos',180,12,1,14,90,'1 tortilla (1 huevo)',null::uuid),
('Leche entera','huevos y lácteos',63,3.1,4.7,3.6,250,'1 vaso',null::uuid),
('Leche semidesnatada','huevos y lácteos',46,3.2,4.8,1.6,250,'1 vaso',null::uuid),
('Leche desnatada','huevos y lácteos',35,3.4,5,0.2,250,'1 vaso',null::uuid),
('Bebida de avena','huevos y lácteos',45,0.8,7,1.4,250,'1 vaso',null::uuid),
('Bebida de soja','huevos y lácteos',38,3.2,2.5,1.8,250,'1 vaso',null::uuid),
('Yogur natural','huevos y lácteos',62,3.5,4.5,3.2,125,'1 yogur',null::uuid),
('Yogur natural desnatado','huevos y lácteos',40,4.2,5.5,0.1,125,'1 yogur',null::uuid),
('Yogur griego','huevos y lácteos',120,6,4,9.5,125,'1 yogur',null::uuid),
('Yogur proteico (tipo +Pro)','huevos y lácteos',60,10,4,0.2,200,'1 envase',null::uuid),
('Skyr natural','huevos y lácteos',63,11,4,0.2,150,'1 envase',null::uuid),
('Queso fresco batido 0%','huevos y lácteos',46,8,3.5,0.1,250,'1 tarrina',null::uuid),
('Queso fresco (tipo Burgos)','huevos y lácteos',175,12,3,13,60,'1 porción',null::uuid),
('Queso fresco light','huevos y lácteos',110,13,4,4.5,60,'1 porción',null::uuid),
('Requesón','huevos y lácteos',100,11,3.5,4.5,100,'1 ración',null::uuid),
('Queso curado','huevos y lácteos',420,28,0.5,34,30,'3 lonchas',null::uuid),
('Queso semicurado','huevos y lácteos',380,25,0.5,31,30,'3 lonchas',null::uuid),
('Queso mozzarella','huevos y lácteos',255,18,2,19,60,'½ bola',null::uuid),
('Queso rallado','huevos y lácteos',400,29,1,31,15,'1 puñado',null::uuid),
('Queso en lonchas','huevos y lácteos',300,19,2,24,20,'1 loncha',null::uuid),
('Mantequilla','huevos y lácteos',740,0.7,0.6,82,10,'1 porción',null::uuid),
('Nata para cocinar','huevos y lácteos',190,2.5,4,18,50,'1 chorro',null::uuid),
('Proteína whey (polvo)','suplementos',390,78,7,6,30,'1 cacito',null::uuid),
('Proteína vegana (polvo)','suplementos',380,75,6,7,30,'1 cacito',null::uuid),
('Barrita de proteínas','suplementos',360,32,35,10,55,'1 barrita',null::uuid),
('Creatina','suplementos',0,0,0,0,5,'1 cacito',null::uuid),
('Arroz blanco (crudo)','cereales',350,7,78,0.6,80,'1 ración',null::uuid),
('Arroz blanco (cocido)','cereales',130,2.7,28,0.3,200,'1 plato',null::uuid),
('Arroz integral (crudo)','cereales',350,7.5,73,2.7,80,'1 ración',null::uuid),
('Arroz integral (cocido)','cereales',112,2.6,23,0.9,200,'1 plato',null::uuid),
('Pasta (cruda)','cereales',355,12.5,72,1.5,80,'1 ración',null::uuid),
('Pasta (cocida)','cereales',155,5.5,31,0.9,200,'1 plato',null::uuid),
('Pasta integral (cruda)','cereales',340,13,64,2.5,80,'1 ración',null::uuid),
('Copos de avena','cereales',370,13.5,59,7,50,'½ taza',null::uuid),
('Harina de avena','cereales',375,14,60,7,40,'4 cucharadas',null::uuid),
('Cereales de desayuno tipo corn flakes','cereales',375,7,84,0.9,30,'1 bol pequeño',null::uuid),
('Muesli','cereales',370,9,63,7,50,'1 bol',null::uuid),
('Pan blanco (barra)','pan',265,8.5,52,1.5,60,'1 trozo (¼ barra)',null::uuid),
('Pan integral','pan',245,10,42,3.5,60,'2 rebanadas',null::uuid),
('Pan de molde','pan',265,8,48,4,25,'1 rebanada',null::uuid),
('Pan de molde integral','pan',245,10,40,4,30,'1 rebanada',null::uuid),
('Tostadas / biscotes','pan',400,11,74,6,8,'1 biscote',null::uuid),
('Tortitas de arroz','pan',385,8,81,3,8,'1 tortita',null::uuid),
('Tortilla de trigo (wrap)','pan',310,8.5,52,7,60,'1 wrap',null::uuid),
('Cuscús (crudo)','cereales',360,12.5,72,1.5,70,'1 ración',null::uuid),
('Quinoa (cruda)','cereales',370,14,64,6,70,'1 ración',null::uuid),
('Patata (cruda)','tubérculos',80,2,17,0.1,200,'1 patata mediana',null::uuid),
('Patata cocida','tubérculos',85,2,19,0.1,200,'1 ración',null::uuid),
('Boniato / batata','tubérculos',86,1.6,20,0.1,200,'1 boniato',null::uuid),
('Patatas fritas (caseras)','tubérculos',290,3.5,36,15,150,'1 ración',null::uuid),
('Patatas fritas de bolsa','snacks',535,6.5,50,34,30,'1 bolsa pequeña',null::uuid),
('Maíz dulce (lata)','verduras',85,3,16,1.2,80,'½ lata',null::uuid),
('Lentejas (secas)','legumbres',335,24,49,1.5,70,'1 ración',null::uuid),
('Lentejas cocidas (bote)','legumbres',95,7,13,0.5,200,'1 plato',null::uuid),
('Garbanzos (secos)','legumbres',360,20,55,6,70,'1 ración',null::uuid),
('Garbanzos cocidos (bote)','legumbres',125,7,17,2.5,200,'1 plato',null::uuid),
('Alubias cocidas (bote)','legumbres',95,6.5,13,0.6,200,'1 plato',null::uuid),
('Guisantes','legumbres',80,5.5,10,0.4,100,'1 ración',null::uuid),
('Edamame','legumbres',120,11,7,5,100,'1 ración',null::uuid),
('Tofu','legumbres',125,13,1.5,7.5,100,'1 ración',null::uuid),
('Hummus','legumbres',250,7,14,18,30,'2 cucharadas',null::uuid),
('Soja texturizada (seca)','legumbres',340,50,20,1.5,40,'1 ración',null::uuid),
('Ensalada verde (lechuga)','verduras',15,1.3,1.5,0.2,100,'1 plato',null::uuid),
('Tomate','verduras',20,0.9,3.5,0.2,150,'1 tomate',null::uuid),
('Pepino','verduras',13,0.7,2,0.1,100,'½ pepino',null::uuid),
('Cebolla','verduras',35,1.2,7,0.1,100,'1 cebolla',null::uuid),
('Pimiento','verduras',25,1,4.5,0.3,150,'1 pimiento',null::uuid),
('Zanahoria','verduras',35,0.9,7,0.2,80,'1 zanahoria',null::uuid),
('Brócoli','verduras',34,2.8,4,0.4,150,'1 ración',null::uuid),
('Coliflor','verduras',25,2,3,0.3,150,'1 ración',null::uuid),
('Espinacas','verduras',23,2.9,1.5,0.4,100,'1 ración',null::uuid),
('Judías verdes','verduras',30,2,4.5,0.2,150,'1 ración',null::uuid),
('Calabacín','verduras',17,1.2,2.5,0.3,200,'1 calabacín',null::uuid),
('Berenjena','verduras',25,1,4,0.2,200,'1 berenjena',null::uuid),
('Champiñones','verduras',22,3,1,0.3,100,'1 ración',null::uuid),
('Espárragos','verduras',22,2.2,2,0.2,100,'1 ración',null::uuid),
('Alcachofa','verduras',45,3,6,0.2,100,'2 alcachofas',null::uuid),
('Aguacate','verduras',160,2,2,15,100,'½ aguacate',null::uuid),
('Gazpacho','verduras',40,0.8,4,2.5,250,'1 vaso',null::uuid),
('Verduras salteadas (congeladas)','verduras',45,2,6,1,200,'1 ración',null::uuid),
('Tomate frito','salsas',80,1.5,10,3.5,30,'2 cucharadas',null::uuid),
('Plátano','frutas',95,1.2,21,0.3,120,'1 plátano',null::uuid),
('Manzana','frutas',52,0.3,12,0.2,180,'1 manzana',null::uuid),
('Naranja','frutas',45,0.9,9,0.1,200,'1 naranja',null::uuid),
('Mandarina','frutas',45,0.8,10,0.3,80,'1 mandarina',null::uuid),
('Pera','frutas',55,0.4,12,0.1,170,'1 pera',null::uuid),
('Fresas','frutas',33,0.7,6,0.3,150,'1 bol',null::uuid),
('Uvas','frutas',70,0.7,16,0.2,150,'1 racimo',null::uuid),
('Sandía','frutas',30,0.6,7,0.2,300,'1 tajada',null::uuid),
('Melón','frutas',35,0.8,8,0.2,250,'1 tajada',null::uuid),
('Piña','frutas',50,0.5,11,0.1,150,'2 rodajas',null::uuid),
('Kiwi','frutas',60,1.1,12,0.5,75,'1 kiwi',null::uuid),
('Melocotón','frutas',40,0.9,9,0.3,150,'1 melocotón',null::uuid),
('Arándanos','frutas',57,0.7,12,0.3,100,'1 puñado grande',null::uuid),
('Mango','frutas',60,0.8,14,0.4,200,'½ mango',null::uuid),
('Dátiles','frutas',280,2.5,67,0.4,8,'1 dátil',null::uuid),
('Pasas','frutas',300,3,72,0.5,30,'1 puñado',null::uuid),
('Zumo de naranja natural','bebidas',45,0.7,10,0.2,250,'1 vaso',null::uuid),
('Almendras','frutos secos',600,21,8,52,30,'1 puñado',null::uuid),
('Nueces','frutos secos',655,15,7,65,30,'1 puñado',null::uuid),
('Cacahuetes','frutos secos',590,26,10,49,30,'1 puñado',null::uuid),
('Anacardos','frutos secos',575,18,27,44,30,'1 puñado',null::uuid),
('Pistachos','frutos secos',570,20,17,46,30,'1 puñado',null::uuid),
('Crema de cacahuete','frutos secos',600,25,13,50,15,'1 cucharada',null::uuid),
('Semillas de chía','frutos secos',490,17,8,31,10,'1 cucharada',null::uuid),
('Aceite de oliva','grasas',900,0,0,100,10,'1 cucharada',null::uuid),
('Mayonesa','salsas',680,1,1.5,75,15,'1 cucharada',null::uuid),
('Ketchup','salsas',110,1.5,25,0.2,15,'1 cucharada',null::uuid),
('Aceitunas','grasas',145,1,4,14,30,'10 aceitunas',null::uuid),
('Tortilla de patatas','platos',190,6.5,14,12,150,'1 pincho grande',null::uuid),
('Paella de marisco','platos',160,8,21,4.5,300,'1 plato',null::uuid),
('Lentejas con chorizo','platos',140,8,13,6,300,'1 plato',null::uuid),
('Cocido madrileño','platos',150,10,10,8,400,'1 plato',null::uuid),
('Macarrones con tomate','platos',150,5,24,3.5,300,'1 plato',null::uuid),
('Espaguetis a la carbonara','platos',210,8,24,9,300,'1 plato',null::uuid),
('Pizza (margarita)','platos',250,10,32,9,100,'1 porción',null::uuid),
('Croquetas de jamón','platos',230,7,22,13,30,'1 croqueta',null::uuid),
('Ensalada mixta con atún','platos',90,7,4,5,250,'1 plato',null::uuid),
('Ensaladilla rusa','platos',160,4,10,11,200,'1 ración',null::uuid),
('Pollo al curry con arroz','platos',150,10,17,4.5,350,'1 plato',null::uuid),
('Burrito de pollo','platos',210,11,25,7,250,'1 burrito',null::uuid),
('Sándwich mixto','platos',270,13,27,12,120,'1 sándwich',null::uuid),
('Bocadillo de jamón serrano','platos',260,13,38,6,180,'1 bocadillo',null::uuid),
('Kebab (pan de pita)','platos',230,12,22,10,350,'1 kebab',null::uuid),
('Hamburguesa completa (restaurante)','platos',255,13,22,13,250,'1 hamburguesa',null::uuid),
('Sushi (variado)','platos',145,6,25,2,200,'8 piezas',null::uuid),
('Poke bowl de salmón','platos',150,9,17,5,400,'1 bowl',null::uuid),
('Galletas tipo María','dulces',440,7,74,12,7,'1 galleta',null::uuid),
('Galletas de chocolate','dulces',500,6,64,24,12,'1 galleta',null::uuid),
('Croissant','dulces',410,8,46,21,60,'1 croissant',null::uuid),
('Magdalena','dulces',420,6,52,21,30,'1 magdalena',null::uuid),
('Donut','dulces',420,6,48,23,55,'1 donut',null::uuid),
('Chocolate negro 70%','dulces',580,8,34,43,20,'2 onzas',null::uuid),
('Chocolate con leche','dulces',540,7,57,31,20,'2 onzas',null::uuid),
('Crema de cacao (tipo Nutella)','dulces',540,6,57,31,15,'1 cucharada',null::uuid),
('Helado','dulces',210,3.5,25,11,100,'1 bola grande',null::uuid),
('Miel','dulces',305,0.3,82,0,15,'1 cucharada',null::uuid),
('Mermelada','dulces',250,0.4,60,0.1,15,'1 cucharada',null::uuid),
('Azúcar','dulces',400,0,100,0,8,'1 sobre',null::uuid),
('Churros','dulces',380,5,45,20,100,'1 ración (4)',null::uuid),
('Café solo','bebidas',2,0.1,0,0,50,'1 taza',null::uuid),
('Café con leche','bebidas',40,2.2,3.3,1.8,200,'1 taza',null::uuid),
('Cola normal','bebidas',42,0,10.6,0,330,'1 lata',null::uuid),
('Cola zero','bebidas',0.3,0,0,0,330,'1 lata',null::uuid),
('Cerveza','bebidas',43,0.4,3.5,0,330,'1 tercio',null::uuid),
('Cerveza sin alcohol','bebidas',20,0.3,4.5,0,330,'1 tercio',null::uuid),
('Vino tinto','bebidas',85,0.1,2.6,0,150,'1 copa',null::uuid),
('Bebida isotónica','bebidas',25,0,6,0,500,'1 botella',null::uuid),
('Bebida energética','bebidas',45,0,11,0,250,'1 lata',null::uuid),
('Batido de cacao','bebidas',75,3.3,11,1.8,200,'1 brick',null::uuid)
) v(nombre, categoria, kcal, proteinas, carbohidratos, grasas, porcion_g, porcion_nombre, creado_por)
where not exists (select 1 from alimentos where creado_por is null);

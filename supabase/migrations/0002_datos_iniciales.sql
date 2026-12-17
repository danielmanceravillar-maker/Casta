-- =====================================================================
-- CASTA · Datos iniciales: provincias de España, 50 ejercicios y logros
-- Pega este archivo en Supabase > SQL Editor > New query > Run
-- (después de 0001_esquema.sql).
-- =====================================================================

insert into provincias (id, nombre, slug, orden) values
 (41,'Sevilla','sevilla',1),
 (1,'Álava','alava',100),(2,'Albacete','albacete',100),(3,'Alicante','alicante',100),
 (4,'Almería','almeria',100),(5,'Ávila','avila',100),(6,'Badajoz','badajoz',100),
 (7,'Illes Balears','illes-balears',100),(8,'Barcelona','barcelona',100),(9,'Burgos','burgos',100),
 (10,'Cáceres','caceres',100),(11,'Cádiz','cadiz',100),(12,'Castellón','castellon',100),
 (13,'Ciudad Real','ciudad-real',100),(14,'Córdoba','cordoba',100),(15,'A Coruña','a-coruna',100),
 (16,'Cuenca','cuenca',100),(17,'Girona','girona',100),(18,'Granada','granada',100),
 (19,'Guadalajara','guadalajara',100),(20,'Gipuzkoa','gipuzkoa',100),(21,'Huelva','huelva',100),
 (22,'Huesca','huesca',100),(23,'Jaén','jaen',100),(24,'León','leon',100),
 (25,'Lleida','lleida',100),(26,'La Rioja','la-rioja',100),(27,'Lugo','lugo',100),
 (28,'Madrid','madrid',100),(29,'Málaga','malaga',100),(30,'Murcia','murcia',100),
 (31,'Navarra','navarra',100),(32,'Ourense','ourense',100),(33,'Asturias','asturias',100),
 (34,'Palencia','palencia',100),(35,'Las Palmas','las-palmas',100),(36,'Pontevedra','pontevedra',100),
 (37,'Salamanca','salamanca',100),(38,'Santa Cruz de Tenerife','santa-cruz-de-tenerife',100),
 (39,'Cantabria','cantabria',100),(40,'Segovia','segovia',100),(42,'Soria','soria',100),
 (43,'Tarragona','tarragona',100),(44,'Teruel','teruel',100),(45,'Toledo','toledo',100),
 (46,'Valencia','valencia',100),(47,'Valladolid','valladolid',100),(48,'Bizkaia','bizkaia',100),
 (49,'Zamora','zamora',100),(50,'Zaragoza','zaragoza',100),(51,'Ceuta','ceuta',100),
 (52,'Melilla','melilla',100)
on conflict (id) do nothing;

-- 50 ejercicios base (el administrador puede añadir, editar o borrar desde su panel)
insert into ejercicios (nombre, grupo_muscular, musculos_secundarios, tipo, usa_peso_corporal, es_test, orden) values
 -- Test inicial de fuerza
 ('Sentadilla con barra','piernas','{gluteos,core}','barra',false,true,1),
 ('Press de banca','pecho','{hombros,triceps}','barra',false,true,2),
 ('Peso muerto','espalda','{piernas,gluteos,core}','barra',false,true,3),
 ('Press militar','hombros','{triceps,core}','barra',false,true,4),
 ('Dominadas','espalda','{biceps}','peso_corporal',true,true,5),
 ('Remo con barra','espalda','{biceps,hombros}','barra',false,true,6),
 -- Peso corporal (peso corporal + lastre)
 ('Muscle up','espalda','{pecho,triceps,hombros}','peso_corporal',true,false,10),
 ('Fondos en paralelas','pecho','{triceps,hombros}','peso_corporal',true,false,11),
 ('Chin-ups (agarre supino)','espalda','{biceps}','peso_corporal',true,false,12),
 ('Flexiones','pecho','{triceps,hombros}','peso_corporal',true,false,13),
 ('Fondos en banco','brazos','{pecho}','peso_corporal',true,false,14),
 -- Pecho
 ('Press inclinado con barra','pecho','{hombros,triceps}','barra',false,false,20),
 ('Press de banca con mancuernas','pecho','{hombros,triceps}','mancuerna',false,false,21),
 ('Press inclinado con mancuernas','pecho','{hombros,triceps}','mancuerna',false,false,22),
 ('Aperturas con mancuernas','pecho','{hombros}','mancuerna',false,false,23),
 ('Cruces en polea','pecho','{hombros}','polea',false,false,24),
 ('Press de pecho en máquina','pecho','{triceps}','maquina',false,false,25),
 -- Espalda
 ('Jalón al pecho','espalda','{biceps}','polea',false,false,30),
 ('Remo con mancuerna','espalda','{biceps}','mancuerna',false,false,31),
 ('Remo en polea baja','espalda','{biceps}','polea',false,false,32),
 ('Remo en máquina','espalda','{biceps}','maquina',false,false,33),
 ('Pullover en polea','espalda','{pecho}','polea',false,false,34),
 ('Hiperextensiones','espalda','{gluteos}','peso_corporal',false,false,35),
 -- Piernas y glúteos
 ('Sentadilla frontal','piernas','{core,gluteos}','barra',false,false,40),
 ('Prensa de piernas','piernas','{gluteos}','maquina',false,false,41),
 ('Peso muerto rumano','piernas','{gluteos,espalda}','barra',false,false,42),
 ('Zancadas con mancuernas','piernas','{gluteos}','mancuerna',false,false,43),
 ('Sentadilla búlgara','piernas','{gluteos}','mancuerna',false,false,44),
 ('Extensión de cuádriceps','piernas','{}','maquina',false,false,45),
 ('Curl femoral','piernas','{}','maquina',false,false,46),
 ('Hip thrust','gluteos','{piernas}','barra',false,false,47),
 ('Elevación de gemelos','piernas','{}','maquina',false,false,48),
 ('Sentadilla hack','piernas','{gluteos}','maquina',false,false,49),
 ('Abducción de cadera en máquina','gluteos','{}','maquina',false,false,50),
 -- Hombros
 ('Press de hombros con mancuernas','hombros','{triceps}','mancuerna',false,false,60),
 ('Elevaciones laterales','hombros','{}','mancuerna',false,false,61),
 ('Pájaros (deltoides posterior)','hombros','{espalda}','mancuerna',false,false,62),
 ('Face pull','hombros','{espalda}','polea',false,false,63),
 ('Remo al mentón','hombros','{brazos}','barra',false,false,64),
 -- Brazos
 ('Curl de bíceps con barra','brazos','{}','barra',false,false,70),
 ('Curl de bíceps con mancuernas','brazos','{}','mancuerna',false,false,71),
 ('Curl martillo','brazos','{}','mancuerna',false,false,72),
 ('Curl en banco Scott','brazos','{}','barra',false,false,73),
 ('Extensión de tríceps en polea','brazos','{}','polea',false,false,74),
 ('Press francés','brazos','{}','barra',false,false,75),
 ('Press de banca agarre cerrado','brazos','{pecho}','barra',false,false,76),
 -- Core
 ('Plancha','core','{}','peso_corporal',false,false,80),
 ('Elevación de piernas colgado','core','{}','peso_corporal',false,false,81),
 ('Crunch en polea','core','{}','polea',false,false,82),
 ('Rueda abdominal','core','{}','otro',false,false,83)
on conflict (nombre) do nothing;

insert into logros (id, nombre, descripcion, icono) values
 ('primer_entreno','Primer paso','Registra tu primer entrenamiento','footprints'),
 ('test_completo','Punto de partida','Completa el test inicial de fuerza','flag'),
 ('racha_4','Un mes sin fallar','Cumple tu objetivo 4 semanas seguidas','flame'),
 ('primer_record','Nuevo récord','Bate tu primer récord personal','trophy'),
 ('liga_creada','Anfitrión','Crea tu primera liga','users'),
 ('mejora_10','+10 %','Mejora un 10 % tu fuerza estimada en un ejercicio','trending-up')
on conflict (id) do nothing;

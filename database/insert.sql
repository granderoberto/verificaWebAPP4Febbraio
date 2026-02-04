USE cucina_italiana;

-- =========================================================
-- GENERI
-- =========================================================
INSERT INTO genere (nome_genere) VALUES
  ('primi piatti'),
  ('secondi piatti'),
  ('bevande'),
  ('piatti tradizionali'),
  ('piatti creativi');

-- =========================================================
-- RICETTE
-- =========================================================
INSERT INTO ricetta (titolo, descrizione_preparazione) VALUES
  ('Tagliatelle al ragù – La ricetta classica',
   'Pasta all’uovo fresca con ragù di carne cotto lentamente, tipico della tradizione emiliana.'),
  ('Vin brûlé – La ricetta che scalda lo spirito',
   'Bevanda calda a base di vino rosso e spezie, ideale per le giornate fredde.'),
  ('Brasato al Barolo',
   'Carne di manzo marinata nel Barolo e cotta a lungo fino a diventare tenerissima.'),
  ('Risotto alla milanese',
   'Riso Carnaroli mantecato con zafferano, burro e parmigiano, simbolo della cucina milanese.'),
  ('Gnocchi viola con baccalà e salsa di parmigiano',
   'Gnocchi di patata viola serviti con baccalà e cremosa salsa al parmigiano.');

-- =========================================================
-- ASSOCIAZIONE RICETTA-GENERE
-- =========================================================
-- id_ricetta: 1..5 nell’ordine degli INSERT sopra
-- id_genere: 1=primi, 2=secondi, 3=bevande, 4=tradizionali, 5=creativi
INSERT INTO associa (id_ricetta, id_genere) VALUES
  (1, 1),
  (1, 4),
  (2, 3),
  (3, 2),
  (3, 4),
  (4, 1),
  (4, 4),
  (5, 1),
  (5, 5);

-- =========================================================
-- INGREDIENTI (nomi e prezzi inventati)
-- =========================================================
INSERT INTO ingrediente (nome_ingrediente, unita_base, prezzo_per_unita) VALUES
  ('Tagliatelle all’uovo', 'g', 0.012),          -- id 1
  ('Polpa di manzo macinata', 'g', 0.015),       -- id 2
  ('Passata di pomodoro', 'g', 0.004),           -- id 3
  ('Pancetta di maiale', 'g', 0.018),            -- id 4
  ('Vino bianco secco', 'ml', 0.010),            -- id 5
  ('Latte intero', 'ml', 0.003),                 -- id 6
  ('Olio extravergine di oliva', 'ml', 0.020),   -- id 7
  ('Sale fino', 'g', 0.001),                     -- id 8
  ('Pepe nero', 'g', 0.030),                     -- id 9

  ('Vino rosso corposo', 'ml', 0.012),           -- id 10
  ('Scorza di limone', 'g', 0.020),              -- id 11
  ('Scorza di arancia', 'g', 0.018),             -- id 12
  ('Mela', 'g', 0.005),                          -- id 13
  ('Chiodi di garofano', 'g', 0.150),            -- id 14
  ('Cannella', 'g', 0.120),                      -- id 15
  ('Anice stellato', 'g', 0.180),                -- id 16
  ('Noce moscata', 'g', 0.200),                  -- id 17
  ('Zucchero semolato', 'g', 0.004),             -- id 18

  ('Cappello del prete', 'g', 0.020),            -- id 19
  ('Vino Barolo', 'ml', 0.050),                  -- id 20
  ('Sedano', 'g', 0.006),                        -- id 21
  ('Carota', 'g', 0.005),                        -- id 22
  ('Cipolla', 'g', 0.004),                       -- id 23
  ('Alloro', 'g', 0.080),                        -- id 24
  ('Pepe in grani', 'g', 0.040),                 -- id 25
  ('Brodo di carne', 'ml', 0.006),               -- id 26

  ('Riso Carnaroli', 'g', 0.010),                -- id 27
  ('Zafferano', 'g', 8.000),                     -- id 28
  ('Burro', 'g', 0.018),                         -- id 29
  ('Parmigiano Reggiano', 'g', 0.030),           -- id 30
  ('Vino bianco per sfumare', 'ml', 0.010),      -- id 31

  ('Patata viola', 'g', 0.010),                  -- id 32
  ('Farina 00', 'g', 0.004),                     -- id 33
  ('Uova', 'pezzo', 0.30),                       -- id 34
  ('Baccalà dissalato', 'g', 0.025),             -- id 35
  ('Panna fresca', 'ml', 0.012),                 -- id 36
  ('Erbe aromatiche miste', 'g', 0.050);         -- id 37

-- =========================================================
-- RICETTA-INGREDIENTE (quantità inventate per ~4 persone)
-- =========================================================

-- 1) Tagliatelle al ragù – La ricetta classica (id_ricetta = 1)
INSERT INTO ha (id_ricetta, id_ingrediente, quantita, unita_misura) VALUES
  (1, 1, 500, 'g'),
  (1, 2, 300, 'g'),
  (1, 3, 300, 'g'),
  (1, 4, 150, 'g'),
  (1, 5, 100, 'ml'),
  (1, 6, 100, 'ml'),
  (1, 7, 30,  'ml'),
  (1, 8, 10,  'g'),
  (1, 9, 5,   'g');

-- 2) Vin brûlé – La ricetta che scalda lo spirito (id_ricetta = 2)
INSERT INTO ha (id_ricetta, id_ingrediente, quantita, unita_misura) VALUES
  (2, 10, 750, 'ml'),
  (2, 11, 10,  'g'),
  (2, 12, 10,  'g'),
  (2, 13, 80,  'g'),
  (2, 14, 3,   'g'),
  (2, 15, 5,   'g'),
  (2, 16, 3,   'g'),
  (2, 17, 2,   'g'),
  (2, 18, 80,  'g');

-- 3) Brasato al Barolo (id_ricetta = 3)
INSERT INTO ha (id_ricetta, id_ingrediente, quantita, unita_misura) VALUES
  (3, 19, 1000, 'g'),
  (3, 20, 750,  'ml'),
  (3, 21, 80,   'g'),
  (3, 22, 80,   'g'),
  (3, 23, 80,   'g'),
  (3, 24, 2,    'g'),
  (3, 25, 5,    'g'),
  (3, 26, 300,  'ml');

-- 4) Risotto alla milanese (id_ricetta = 4)
INSERT INTO ha (id_ricetta, id_ingrediente, quantita, unita_misura) VALUES
  (4, 27, 320, 'g'),
  (4, 26, 1000,'ml'),
  (4, 28, 0.5,'g'),
  (4, 23, 40, 'g'),
  (4, 29, 60, 'g'),
  (4, 30, 80, 'g'),
  (4, 31, 80, 'ml');

-- 5) Gnocchi viola con baccalà e salsa di parmigiano (id_ricetta = 5)
INSERT INTO ha (id_ricetta, id_ingrediente, quantita, unita_misura) VALUES
  (5, 32, 800, 'g'),
  (5, 33, 200, 'g'),
  (5, 34, 1,   'pezzo'),
  (5, 35, 400, 'g'),
  (5, 30, 60,  'g'),
  (5, 36, 150, 'ml'),
  (5, 29, 40,  'g'),
  (5, 37, 10,  'g');

-- =========================================================
-- VINI (per abbinamento e prezzo opzionale)
-- =========================================================
INSERT INTO vino (nome_vino, descrizione, tipo, nazione, regione, prezzo) VALUES
  ('Lambrusco di Sorbara',
   'Rosso frizzante emiliano, ideale con i primi al ragù.',
   'rosso frizzante', 'Italia', 'Emilia-Romagna', 9.50),
  ('Sangiovese di Romagna',
   'Rosso fermo di medio corpo, adatto a piatti di carne.',
   'rosso', 'Italia', 'Emilia-Romagna', 11.00),
  ('Barolo DOCG',
   'Vino rosso importante, usato anche per il brasato.',
   'rosso', 'Italia', 'Piemonte', 40.00),
  ('Franciacorta Satèn',
   'Spumante metodo classico elegante, perfetto con i risotti.',
   'spumante', 'Italia', 'Lombardia', 25.00),
  ('Vermentino di Sardegna',
   'Bianco profumato, adatto a piatti di pesce.',
   'bianco', 'Italia', 'Sardegna', 14.00);

-- =========================================================
-- ABBINA RICETTA-VINO
-- =========================================================
-- id_vino: 1..5 nell’ordine appena inserito
INSERT INTO abbina (id_ricetta, id_vino, annata) VALUES
  (1, 1, 2021),
  (1, 2, 2020),
  (2, 2, 2021),
  (3, 3, 2018),
  (4, 4, 2020),
  (5, 5, 2022);

-- =========================================================
-- IMMAGINI (URL web forniti da te)
-- =========================================================
INSERT INTO media (tipo, url, id_ricetta) VALUES
  ('immagine', 'https://media-assets.lacucinaitaliana.it/photos/61fd3a241e2e9283b050c960/1:1/w_2560%2Cc_limit/Tagliatelle-fresche-all%25E2%2580%2599uovo-con-rag%25C3%25B92.jpg', 1),
  ('immagine', 'https://media-assets.lacucinaitaliana.it/photos/620fc08db3503ab41e74dbdc/1:1/w_2560%2Cc_limit/empty', 2),
  ('immagine', 'https://media-assets.lacucinaitaliana.it/photos/61fb0e51b4c769d74092b3e8/1:1/w_2560%2Cc_limit/brasato-al-barolo.jpg', 3),
  ('immagine', 'https://media-assets.lacucinaitaliana.it/photos/69246d70be48f40a60fabe46/16:9/w_2560%2Cc_limit/2226504957', 4),
  ('immagine', 'https://media-assets.lacucinaitaliana.it/photos/61fb120a67a08706394dab91/1:1/w_2560%2Cc_limit/empty', 5);

-- =========================================================
-- UTENTI (esempi di email e password semplici)
-- =========================================================
INSERT INTO utente (email, password) VALUES
  ('mario.rossi@example.com',    'password123'),
  ('laura.bianchi@example.com',  'securepass'),
  ('giulia.verdi@example.com',   'qwerty2026');



-- =========================================================
-- AGGIORNAMENTO URL IMMAGINI VINI
-- =========================================================
-- 1) Lambrusco di Sorbara (id_vino = 1)
UPDATE vino
SET url_immagine_web = 'https://www.astorwines.com/images/items/27665_hr.jpg'
WHERE id_vino = 1;

-- 2) Sangiovese di Romagna (id_vino = 2)
UPDATE vino
SET url_immagine_web = 'https://mediacore.kyuubi.it/babowine/media/img/2022/2/14/344775-large-mario-marengo-2017-barolo-docg.jpg'
WHERE id_vino = 2;

-- 3) Barolo DOCG (id_vino = 3)
UPDATE vino
SET url_immagine_web = 'https://mediacore.kyuubi.it/babowine/media/img/2022/2/14/344775-large-mario-marengo-2017-barolo-docg.jpg'
WHERE id_vino = 3;

-- 4) Franciacorta Satèn (id_vino = 4)
UPDATE vino
SET url_immagine_web = 'https://boutinot.com/toolkit/product/Bottle%20Shots/IFE005_300_dpi_High_Res.jpg'
WHERE id_vino = 4;

-- 5) Vermentino di Sardegna (id_vino = 5)
UPDATE vino
SET url_immagine_web = 'https://www.wina.pl/7980-medium_default/vigneti-zanatta-orion-vermentino-di-sardegna-doc.jpg'
WHERE id_vino = 5;

-- Quando inserirai Falanghina e le altre, usa l'id che avrà in tabella, per esempio:
-- UPDATE vino
-- SET url_immagine_web = 'https://www.arthousewine.co.uk/uploads/4/3/1/8/43185519/s441245625457739014_p66_i10_w1333.jpeg'
-- WHERE id_vino = 6;


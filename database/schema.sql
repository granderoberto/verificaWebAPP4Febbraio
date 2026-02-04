-- =========================================================
-- Schema completo "cucina_italiana" per MySQL
-- Eseguibile in un'unica volta
-- =========================================================

-- Usa il database (adatta il nome se diverso)
CREATE DATABASE IF NOT EXISTS cucina_italiana
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE cucina_italiana;

-- ---------------------------------------------------------
-- 1. Disattivo i controlli sulle foreign key e droppo tutto
-- ---------------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS riga_carrello;
DROP TABLE IF EXISTS carrello;
DROP TABLE IF EXISTS riga_ordine;
DROP TABLE IF EXISTS ordine;

DROP TABLE IF EXISTS media;
DROP TABLE IF EXISTS preferito;
DROP TABLE IF EXISTS valuta;
DROP TABLE IF EXISTS abbina;
DROP TABLE IF EXISTS vino;
DROP TABLE IF EXISTS ha;
DROP TABLE IF EXISTS ingrediente;
DROP TABLE IF EXISTS associa;
DROP TABLE IF EXISTS genere;
DROP TABLE IF EXISTS allega;      -- tabella vecchia per media-ricetta, se esiste
DROP TABLE IF EXISTS ricetta;
DROP TABLE IF EXISTS utente;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------
-- 2. Tabelle di base (ricette, generi, ingredienti, vini, utenti)
-- ---------------------------------------------------------

CREATE TABLE ricetta (
    id_ricetta INT AUTO_INCREMENT PRIMARY KEY,
    titolo VARCHAR(255) NOT NULL,
    descrizione_preparazione TEXT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE genere (
    id_genere INT AUTO_INCREMENT PRIMARY KEY,
    nome_genere VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

-- associa = ricetta-genere (molti-a-molti)
CREATE TABLE associa (
    id_ricetta INT NOT NULL,
    id_genere INT NOT NULL,
    PRIMARY KEY (id_ricetta, id_genere),
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta),
    FOREIGN KEY (id_genere) REFERENCES genere(id_genere)
) ENGINE=InnoDB;

CREATE TABLE ingrediente (
    id_ingrediente INT AUTO_INCREMENT PRIMARY KEY,
    nome_ingrediente VARCHAR(255) NOT NULL,
    -- per la nuova verifica: prezzo dell'ingrediente
    unita_base VARCHAR(50) NULL,              -- es. g, ml, pezzo
    prezzo_per_unita DECIMAL(10,2) NOT NULL   -- prezzo riferito all'unita_base
) ENGINE=InnoDB;

-- ha = ricetta-ingrediente (molti-a-molti con quantita)
CREATE TABLE ha (
    id_ricetta INT NOT NULL,
    id_ingrediente INT NOT NULL,
    quantita DECIMAL(10,3) NOT NULL,
    unita_misura VARCHAR(50) NOT NULL,
    PRIMARY KEY (id_ricetta, id_ingrediente),
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta),
    FOREIGN KEY (id_ingrediente) REFERENCES ingrediente(id_ingrediente)
) ENGINE=InnoDB;

CREATE TABLE vino (
    id_vino INT AUTO_INCREMENT PRIMARY KEY,
    nome_vino VARCHAR(255) NOT NULL,
    descrizione TEXT,
    tipo VARCHAR(100),
    nazione VARCHAR(100),
    regione VARCHAR(100),
    prezzo DECIMAL(10,2) NULL,      -- opzionale ma utile per carrello/ordine
    url_immagine_web VARCHAR(500) NULL
) ENGINE=InnoDB;

-- abbina = ricetta-vino (molti-a-molti con annata)
CREATE TABLE abbina (
    id_ricetta INT NOT NULL,
    id_vino INT NOT NULL,
    annata INT NOT NULL,
    PRIMARY KEY (id_ricetta, id_vino, annata),
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta),
    FOREIGN KEY (id_vino) REFERENCES vino(id_vino)
) ENGINE=InnoDB;

CREATE TABLE utente (
    id_utente INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- valuta = valutazione ricetta-utente
CREATE TABLE valuta (
    id_utente INT NOT NULL,
    id_ricetta INT NOT NULL,
    punteggio INT NOT NULL,
    PRIMARY KEY (id_utente, id_ricetta),
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente),
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta)
) ENGINE=InnoDB;

CREATE TABLE preferito (
    id_utente INT NOT NULL,
    id_ricetta INT NOT NULL,
    PRIMARY KEY (id_utente, id_ricetta),
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente),
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta)
) ENGINE=InnoDB;

CREATE TABLE media (
    id_media INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL,         -- immagine / video
    url VARCHAR(500) NOT NULL,
    id_ricetta INT NOT NULL,
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 3. Nuova parte: ordini e carrello per acquisto ricette
-- ---------------------------------------------------------

CREATE TABLE ordine (
    id_ordine INT AUTO_INCREMENT PRIMARY KEY,
    id_utente INT NOT NULL,
    data_ordine DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    totale DECIMAL(10,2) NOT NULL,
    stato VARCHAR(50) NOT NULL DEFAULT 'IN_ELABORAZIONE',
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente)
) ENGINE=InnoDB;

CREATE TABLE riga_ordine (
    id_riga_ordine INT AUTO_INCREMENT PRIMARY KEY,
    id_ordine INT NOT NULL,
    id_ricetta INT NOT NULL,
    id_vino INT NULL,                         -- vino abbinato facoltativo
    numero_persone INT NOT NULL,
    prezzo_unitario_per_persona DECIMAL(10,2) NOT NULL,
    prezzo_vino DECIMAL(10,2) NULL,
    subtotale DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (id_ordine) REFERENCES ordine(id_ordine),
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta),
    FOREIGN KEY (id_vino) REFERENCES vino(id_vino)
) ENGINE=InnoDB;

CREATE TABLE carrello (
    id_carrello INT AUTO_INCREMENT PRIMARY KEY,
    id_utente INT NOT NULL,
    data_creazione DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente)
) ENGINE=InnoDB;

CREATE TABLE riga_carrello (
    id_riga_carrello INT AUTO_INCREMENT PRIMARY KEY,
    id_carrello INT NOT NULL,
    id_ricetta INT NOT NULL,
    id_vino INT NULL,       -- facoltativo
    numero_persone INT NOT NULL,
    FOREIGN KEY (id_carrello) REFERENCES carrello(id_carrello),
    FOREIGN KEY (id_ricetta) REFERENCES ricetta(id_ricetta),
    FOREIGN KEY (id_vino) REFERENCES vino(id_vino)
) ENGINE=InnoDB;

-- =========================================================
-- Aggiunta colonna per immagine web nel vino
-- =========================================================
ALTER TABLE vino
  ADD COLUMN url_immagine_web VARCHAR(500) NULL;

# Cucina Italiana – Web App Ricette

## 1) Consegna iniziale (riassunto)
- Web app per consultare ricette.
- Possibilità di acquistare ricette complete con ingredienti nelle giuste quantità.
- Indicazione del numero di persone per ogni ricetta.
- Calcolo automatico dei costi a partire dai prezzi degli ingredienti.
- Funzionalità di login, carrello, checkout, registrazione acquisto e gestione utente autenticato/non autenticato.

## 2) Stato attuale del progetto

### Database
- **Tabelle principali**: `ricetta`, `ingrediente`, `ha`, `genere`, `associa`, `vino`, `abbina`, `utente`, `valuta`, `preferito`, `media`, `carrello`, `riga_carrello`, `ordine`, `riga_ordine`.
- **Popolamento**:
	- 5 ricette complete con ingredienti e immagini.
	- 3 utenti di esempio.
	- ingredienti con prezzi unitari.
	- vini con prezzi e URL immagine.
- **Costo per persona**:
	- calcolo base: **somma dei costi ingredienti per 4 persone**.
	- costo per persona = costo per 4 / 4.

### Backend
- **Stack**: Python + FastAPI.
- **Autenticazione**: token fittizio (placeholder) restituito al login.
- **API implementate** (principali):
	- `POST /api/login`
	- `GET /api/ricette` e `GET /api/ricette/{id}`
	- `GET /api/carrello`, `POST /api/carrello/aggiungi`, `PATCH /api/carrello/riga/{id}`, `DELETE /api/carrello/riga/{id}`
	- `POST /api/checkout`
	- `GET /api/ordini`, `GET /api/ordini/{id}`
- **Logica ordini**:
	- checkout crea `ordine` e `riga_ordine` e svuota il carrello.

### Frontend (SPA)
- **Single page application** con routing client‑side (hash).
- **Schermate**:
	- login/account
	- elenco ricette con filtri e ricerca
	- dettaglio ricetta (ingredienti, porzioni, vino consigliato con immagini)
	- carrello con totali e checkout
- **Loading skeleton** per ricette, dettaglio e carrello.
- **Gestione vino in carrello**:
	- opzionale per ogni ricetta;
	- prezzo separato;
	- pulsanti per aggiungere/rimuovere vino.
- **Palette UI** sobria con design system (bottoni, card, badge, toast).

## 3) Parti non completate / semplificate

### Backend
- Password salvate in chiaro (niente hash).
- Token non è un vero JWT.
- Nessun controllo accessi per API (es. carrello visibile da chiunque con id).

### Frontend
- Non ci sono validazioni avanzate sui form.
- Aggiornamento quantità carrello usa chiamate immediate (no debounce).
- UI non gestisce tutti i casi di errore con messaggi specifici.

### Requisiti non implementati
- Filtri avanzati (es. vegetariani/celiaci se non presenti in DB).
- Gestione preferiti/valutazioni utente.
- Gestione profilo e dati utente.

## 4) Avvio del progetto

### Prerequisiti
- Python 3.11+ (o 3.10+).
- MySQL (locale o remoto).
- Pacchetti Python:
	- `fastapi`
	- `uvicorn`
	- `mysql-connector-python`
	- `python-dotenv`

### Creazione database
1. Esegui lo schema:
	 - [database/schema.sql](database/schema.sql)
2. Inserisci i dati:
	 - [database/insert.sql](database/insert.sql)

### Variabili ambiente
Configura `.env` con:
```
DB_HOST=...
DB_PORT=...
DB_USER=...
DB_PASSWORD=...
DB_NAME=cucina_italiana
```

### Avvio backend
```
uvicorn main:app --reload
```
Documentazione API:
- http://127.0.0.1:8000/docs

### Avvio frontend
- Apri [index.html](index.html) con Live Server o altro server statico.

## 5) Decisioni progettuali
- **DB normalizzato**: ricette, ingredienti e vini in tabelle separate per riuso e calcolo costi.
- **Ricetta e vino collegati**: il vino è opzionale, ma associato alla ricetta tramite `abbina`.
- **SPA con skeleton loading**: migliora la percezione di velocità e la UX.

## 6) Limiti e miglioramenti futuri
- Hashing password e gestione sessioni JWT reali.
- Controlli di sicurezza sulle API e validazioni lato server.
- Migliorare UX del carrello (update ottimizzato, gestione errori).
- Estendere filtri (intolleranze, vegetariani, ecc.).
- Storico ordini completo con stato e tracking.

## AI utilizzate
- Perplexity con modello “Migliore”.
- ChatGPT Thinking Extended.
- Vscode Agent GPT-Codex 5.2.

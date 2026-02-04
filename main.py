from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import mysql.connector
import os
from typing import Any, Dict, Optional, cast, List
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Cucina Italiana API")

# Permette al frontend (aperto da file o da altro host) di chiamare le API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id_utente: int
    email: str


class LoginResponse(BaseModel):
    success: bool = True
    user: UserOut
    token: str


class CartAddRequest(BaseModel):
    id_utente: int
    id_ricetta: int
    id_vino: Optional[int] = None
    numero_persone: int


class CartUpdateRequest(BaseModel):
    numero_persone: int
    id_vino: Optional[int] = None


class CheckoutRequest(BaseModel):
    id_utente: int


class GenreOut(BaseModel):
    nome_genere: str


class GenresResponse(BaseModel):
    success: bool = True
    genres: List[GenreOut]


class RecipeSummary(BaseModel):
    id_ricetta: int
    titolo: str
    immagine_url: Optional[str] = None
    costo_per_persona: float
    costo_per_4: float
    generi: Optional[str] = None


class RecipesResponse(BaseModel):
    success: bool = True
    recipes: List[RecipeSummary]


class IngredientOut(BaseModel):
    nome_ingrediente: str
    quantita: float
    unita_misura: str


class WineOut(BaseModel):
    id_vino: int
    nome_vino: str
    descrizione: Optional[str] = None
    tipo: Optional[str] = None
    regione: Optional[str] = None
    prezzo: Optional[float] = None
    annata: int
    url_immagine_web: Optional[str] = None


class RecipeDetail(BaseModel):
    id_ricetta: int
    titolo: str
    descrizione_preparazione: str
    immagine_url: Optional[str] = None
    costo_per_persona: float
    ingredienti: List[IngredientOut]
    vini: List[WineOut]


class RecipeDetailResponse(BaseModel):
    success: bool = True
    recipe: RecipeDetail


class CartItemOut(BaseModel):
    id_riga_carrello: int
    numero_persone: int
    id_ricetta: int
    titolo: str
    immagine_url: Optional[str] = None
    id_vino: Optional[int] = None
    nome_vino: Optional[str] = None
    prezzo_vino: Optional[float] = None
    vino_url_immagine: Optional[str] = None
    vino_consigliato_id: Optional[int] = None
    vino_consigliato_nome: Optional[str] = None
    vino_consigliato_prezzo: Optional[float] = None
    vino_consigliato_url: Optional[str] = None
    costo_per_persona: float
    subtotale: float


class CartResponse(BaseModel):
    success: bool = True
    items: List[CartItemOut]
    totale: float


class CheckoutResponse(BaseModel):
    success: bool = True
    id_ordine: int
    totale: float


class OrderOut(BaseModel):
    id_ordine: int
    id_utente: int
    data_ordine: str
    totale: float
    stato: str


class OrdersResponse(BaseModel):
    success: bool = True
    ordini: List[OrderOut]


class OrderItemOut(BaseModel):
    id_riga_ordine: int
    id_ricetta: int
    titolo: str
    id_vino: Optional[int] = None
    nome_vino: Optional[str] = None
    numero_persone: int
    prezzo_unitario_per_persona: float
    prezzo_vino: Optional[float] = None
    subtotale: float


class OrderDetailResponse(BaseModel):
    success: bool = True
    ordine: OrderOut
    righe: List[OrderItemOut]


def fetch_genres() -> list[Dict[str, Any]]:
    """Ritorna la lista dei generi disponibili."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT nome_genere FROM genere ORDER BY nome_genere")
        return cast(list[Dict[str, Any]], cursor.fetchall())
    finally:
        conn.close()


def fetch_recipes(genre: Optional[str]) -> list[Dict[str, Any]]:
    """Ritorna le ricette con nome, immagine e costo per persona."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT
                r.id_ricetta,
                r.titolo,
                MIN(m.url) AS immagine_url,
                ROUND(IFNULL(c.costo_per_4, 0) / 4, 2) AS costo_per_persona,
                ROUND(IFNULL(c.costo_per_4, 0), 2) AS costo_per_4,
                (
                    SELECT GROUP_CONCAT(g2.nome_genere ORDER BY g2.nome_genere SEPARATOR ', ')
                    FROM associa a2
                    JOIN genere g2 ON g2.id_genere = a2.id_genere
                    WHERE a2.id_ricetta = r.id_ricetta
                ) AS generi
            FROM ricetta r
            LEFT JOIN (
                SELECT
                    h.id_ricetta,
                    SUM(h.quantita * i.prezzo_per_unita) AS costo_per_4
                FROM ha h
                JOIN ingrediente i
                    ON i.id_ingrediente = h.id_ingrediente
                GROUP BY h.id_ricetta
            ) c
                ON c.id_ricetta = r.id_ricetta
            LEFT JOIN media m
                ON m.id_ricetta = r.id_ricetta AND m.tipo = 'immagine'
            WHERE (
                %s IS NULL
                OR EXISTS (
                    SELECT 1
                    FROM associa a
                    JOIN genere g ON g.id_genere = a.id_genere
                    WHERE a.id_ricetta = r.id_ricetta AND g.nome_genere = %s
                )
            )
            GROUP BY r.id_ricetta, r.titolo
            ORDER BY r.id_ricetta
        """
        cursor.execute(query, (genre, genre))
        return cast(list[Dict[str, Any]], cursor.fetchall())
    finally:
        conn.close()


def fetch_recipe_details(recipe_id: int) -> Optional[Dict[str, Any]]:
    """Ritorna dettagli ricetta con ingredienti e immagine."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        recipe_query = """
            SELECT
                r.id_ricetta,
                r.titolo,
                r.descrizione_preparazione,
                MIN(m.url) AS immagine_url,
                ROUND(IFNULL(c.costo_per_4, 0) / 4, 2) AS costo_per_persona
            FROM ricetta r
            LEFT JOIN (
                SELECT
                    h.id_ricetta,
                    SUM(h.quantita * i.prezzo_per_unita) AS costo_per_4
                FROM ha h
                JOIN ingrediente i
                    ON i.id_ingrediente = h.id_ingrediente
                GROUP BY h.id_ricetta
            ) c
                ON c.id_ricetta = r.id_ricetta
            LEFT JOIN media m
                ON m.id_ricetta = r.id_ricetta AND m.tipo = 'immagine'
            WHERE r.id_ricetta = %s
            GROUP BY r.id_ricetta, r.titolo, r.descrizione_preparazione
            LIMIT 1
        """
        cursor.execute(recipe_query, (recipe_id,))
        recipe = cursor.fetchone()
        if not recipe:
            return None

        ingredients_query = """
            SELECT
                i.nome_ingrediente,
                h.quantita,
                h.unita_misura
            FROM ha h
            JOIN ingrediente i
                ON i.id_ingrediente = h.id_ingrediente
            WHERE h.id_ricetta = %s
            ORDER BY i.nome_ingrediente
        """
        cursor.execute(ingredients_query, (recipe_id,))
        ingredients = cursor.fetchall()

        wines_query = """
            SELECT
                v.id_vino,
                v.nome_vino,
                v.descrizione,
                v.tipo,
                v.regione,
                v.prezzo,
                a.annata,
                v.url_immagine_web
            FROM abbina a
            JOIN vino v
                ON v.id_vino = a.id_vino
            WHERE a.id_ricetta = %s
            ORDER BY v.nome_vino
        """
        cursor.execute(wines_query, (recipe_id,))
        wines = cursor.fetchall()

        recipe_typed = cast(Dict[str, Any], recipe)
        recipe_typed["ingredienti"] = cast(list[Dict[str, Any]], ingredients)
        recipe_typed["vini"] = cast(list[Dict[str, Any]], wines)
        return recipe_typed
    finally:
        conn.close()


def get_or_create_cart(user_id: int) -> int:
    """Ritorna l'id_carrello per l'utente (creandolo se non esiste)."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT id_carrello FROM carrello WHERE id_utente = %s LIMIT 1",
            (user_id,),
        )
        row = cursor.fetchone()
        if row:
            return cast(Dict[str, Any], row)["id_carrello"]

        cursor.execute(
            "INSERT INTO carrello (id_utente) VALUES (%s)",
            (user_id,),
        )
        conn.commit()
        return cast(int, cursor.lastrowid)
    finally:
        conn.close()


def add_cart_item(data: CartAddRequest) -> None:
    """Inserisce una riga nel carrello."""
    cart_id = get_or_create_cart(data.id_utente)
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO riga_carrello (id_carrello, id_ricetta, id_vino, numero_persone)
            VALUES (%s, %s, %s, %s)
            """,
            (cart_id, data.id_ricetta, data.id_vino, data.numero_persone),
        )
        conn.commit()
    finally:
        conn.close()


def fetch_cart(user_id: int) -> Dict[str, Any]:
    """Ritorna il carrello con righe e totale."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT id_carrello FROM carrello WHERE id_utente = %s LIMIT 1",
            (user_id,),
        )
        row = cursor.fetchone()
        if not row:
            return {"items": [], "totale": 0}

        cart_id = cast(Dict[str, Any], row)["id_carrello"]
        query = """
            SELECT
                rc.id_riga_carrello,
                rc.numero_persone,
                r.id_ricetta,
                r.titolo,
                MIN(m.url) AS immagine_url,
                v.id_vino,
                v.nome_vino,
                v.prezzo AS prezzo_vino,
                v.url_immagine_web AS vino_url_immagine,
                vr.id_vino AS vino_consigliato_id,
                vr.nome_vino AS vino_consigliato_nome,
                vr.prezzo AS vino_consigliato_prezzo,
                vr.url_immagine_web AS vino_consigliato_url,
                ROUND(IFNULL(c.costo_per_4, 0) / 4, 2) AS costo_per_persona,
                ROUND(
                    (IFNULL(c.costo_per_4, 0) / 4) * rc.numero_persone
                    + IFNULL(v.prezzo, 0),
                    2
                ) AS subtotale
            FROM riga_carrello rc
            JOIN ricetta r
                ON r.id_ricetta = rc.id_ricetta
            LEFT JOIN (
                SELECT
                    h.id_ricetta,
                    SUM(h.quantita * i.prezzo_per_unita) AS costo_per_4
                FROM ha h
                JOIN ingrediente i
                    ON i.id_ingrediente = h.id_ingrediente
                GROUP BY h.id_ricetta
            ) c
                ON c.id_ricetta = r.id_ricetta
            LEFT JOIN media m
                ON m.id_ricetta = r.id_ricetta AND m.tipo = 'immagine'
            LEFT JOIN vino v
                ON v.id_vino = rc.id_vino
            LEFT JOIN (
                SELECT a.id_ricetta, MIN(a.id_vino) AS id_vino
                FROM abbina a
                GROUP BY a.id_ricetta
            ) av
                ON av.id_ricetta = r.id_ricetta
            LEFT JOIN vino vr
                ON vr.id_vino = av.id_vino
            WHERE rc.id_carrello = %s
            GROUP BY
                rc.id_riga_carrello,
                rc.numero_persone,
                r.id_ricetta,
                r.titolo,
                v.id_vino,
                v.nome_vino,
                v.prezzo,
                v.url_immagine_web,
                vr.id_vino,
                vr.nome_vino,
                vr.prezzo,
                vr.url_immagine_web
            ORDER BY rc.id_riga_carrello DESC
        """
        cursor.execute(query, (cart_id,))
        items = cast(list[Dict[str, Any]], cursor.fetchall())
        totale = sum((item.get("subtotale") or 0) for item in items)
        return {"items": items, "totale": round(float(totale), 2)}
    finally:
        conn.close()


def checkout_cart(user_id: int) -> Optional[Dict[str, Any]]:
    """Crea ordine e righe ordine dal carrello, poi svuota il carrello."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT id_carrello FROM carrello WHERE id_utente = %s LIMIT 1",
            (user_id,),
        )
        row = cursor.fetchone()
        if not row:
            return None

        cart_id = cast(Dict[str, Any], row)["id_carrello"]

        cursor.execute(
            "SELECT COUNT(*) AS totale_righe FROM riga_carrello WHERE id_carrello = %s",
            (cart_id,),
        )
        count_row = cursor.fetchone()
        if not count_row or cast(Dict[str, Any], count_row)["totale_righe"] == 0:
            return None

        cursor.execute(
            """
            SELECT
                rc.id_riga_carrello,
                rc.id_ricetta,
                rc.id_vino,
                rc.numero_persone,
                ROUND(IFNULL(c.costo_per_4, 0) / 4, 2) AS costo_per_persona,
                v.prezzo AS prezzo_vino
            FROM riga_carrello rc
            JOIN ricetta r
                ON r.id_ricetta = rc.id_ricetta
            LEFT JOIN (
                SELECT
                    h.id_ricetta,
                    SUM(h.quantita * i.prezzo_per_unita) AS costo_per_4
                FROM ha h
                JOIN ingrediente i
                    ON i.id_ingrediente = h.id_ingrediente
                GROUP BY h.id_ricetta
            ) c
                ON c.id_ricetta = r.id_ricetta
            LEFT JOIN vino v
                ON v.id_vino = rc.id_vino
            WHERE rc.id_carrello = %s
            GROUP BY rc.id_riga_carrello, rc.id_ricetta, rc.id_vino, rc.numero_persone, v.prezzo
            """,
            (cart_id,),
        )
        items = cast(list[Dict[str, Any]], cursor.fetchall())

        totale = 0.0
        righe_ordine = []
        for item in items:
            prezzo_unitario = float(item.get("costo_per_persona") or 0)
            prezzo_vino = float(item.get("prezzo_vino") or 0)
            numero_persone = int(item.get("numero_persone") or 0)
            subtotale = prezzo_unitario * numero_persone + prezzo_vino
            totale += subtotale
            righe_ordine.append(
                (
                    item.get("id_ricetta"),
                    item.get("id_vino"),
                    numero_persone,
                    prezzo_unitario,
                    prezzo_vino if item.get("id_vino") else None,
                    subtotale,
                )
            )

        cursor.execute(
            "INSERT INTO ordine (id_utente, totale) VALUES (%s, %s)",
            (user_id, round(totale, 2)),
        )
        ordine_id = cursor.lastrowid

        for riga in righe_ordine:
            cursor.execute(
                """
                INSERT INTO riga_ordine (
                    id_ordine,
                    id_ricetta,
                    id_vino,
                    numero_persone,
                    prezzo_unitario_per_persona,
                    prezzo_vino,
                    subtotale
                ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (ordine_id, *riga),
            )

        cursor.execute("DELETE FROM riga_carrello WHERE id_carrello = %s", (cart_id,))
        conn.commit()

        return {"id_ordine": ordine_id, "totale": round(totale, 2)}
    finally:
        conn.close()


def clear_cart(user_id: int) -> None:
    """Svuota il carrello dell'utente."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id_carrello FROM carrello WHERE id_utente = %s LIMIT 1",
            (user_id,),
        )
        row = cursor.fetchone()
        if not row:
            return

        cart_id = cast(tuple, row)[0]
        cursor.execute("DELETE FROM riga_carrello WHERE id_carrello = %s", (cart_id,))
        conn.commit()
    finally:
        conn.close()


def fetch_orders(user_id: Optional[int]) -> list[Dict[str, Any]]:
    """Ritorna la lista ordini (opzionale filtro per utente)."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        if user_id is None:
            cursor.execute(
                """
                SELECT id_ordine, id_utente, data_ordine, totale, stato
                FROM ordine
                ORDER BY data_ordine DESC
                """
            )
        else:
            cursor.execute(
                """
                SELECT id_ordine, id_utente, data_ordine, totale, stato
                FROM ordine
                WHERE id_utente = %s
                ORDER BY data_ordine DESC
                """,
                (user_id,),
            )
        return cast(list[Dict[str, Any]], cursor.fetchall())
    finally:
        conn.close()


def fetch_order_detail(order_id: int) -> Optional[Dict[str, Any]]:
    """Ritorna dettaglio ordine con righe."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT id_ordine, id_utente, data_ordine, totale, stato
            FROM ordine
            WHERE id_ordine = %s
            LIMIT 1
            """,
            (order_id,),
        )
        ordine = cursor.fetchone()
        if not ordine:
            return None

        cursor.execute(
            """
            SELECT
                ro.id_riga_ordine,
                ro.id_ricetta,
                r.titolo,
                ro.id_vino,
                v.nome_vino,
                ro.numero_persone,
                ro.prezzo_unitario_per_persona,
                ro.prezzo_vino,
                ro.subtotale
            FROM riga_ordine ro
            JOIN ricetta r ON r.id_ricetta = ro.id_ricetta
            LEFT JOIN vino v ON v.id_vino = ro.id_vino
            WHERE ro.id_ordine = %s
            ORDER BY ro.id_riga_ordine
            """,
            (order_id,),
        )
        righe = cursor.fetchall()

        ordine_typed = cast(Dict[str, Any], ordine)
        ordine_typed["righe"] = cast(list[Dict[str, Any]], righe)
        return ordine_typed
    finally:
        conn.close()


def get_db_connection():
    """Apre una connessione al database MySQL."""
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "cucina_italiana"),
    )


def verify_credentials(email: str, password: str) -> Optional[Dict[str, Any]]:
    """
    Verifica se esiste un utente con email e password corrispondenti.
    Ritorna un dict con i dati dell'utente oppure None.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT id_utente, email
            FROM utente
            WHERE email = %s AND password = %s
            LIMIT 1
        """
        cursor.execute(query, (email, password))
        user = cursor.fetchone()
        return cast(Optional[Dict[str, Any]], user)
    finally:
        conn.close()


@app.post(
    "/api/login",
    response_model=LoginResponse,
    summary="Login utente",
    description="Verifica le credenziali e restituisce utente e token.",
    responses={
        401: {
            "description": "Credenziali non valide",
            "content": {"application/json": {"example": {"detail": "Credenziali non valide"}}},
        }
    },
)
def login(data: LoginRequest):
    """Endpoint di login."""
    user = verify_credentials(data.email, data.password)
    if not user:
        raise HTTPException(status_code=401, detail="Credenziali non valide")

    # Token semplice placeholder (per ora non è un vero JWT)
    user_typed = cast(Dict[str, Any], user)
    token = f"fake-token-{user_typed['id_utente']}"

    return {
        "success": True,
        "user": user_typed,
        "token": token,
    }


@app.get(
    "/api/genres",
    response_model=GenresResponse,
    summary="Elenco generi",
    description="Restituisce la lista dei generi disponibili.",
)
def get_genres():
    """Ritorna tutti i generi."""
    return {
        "success": True,
        "genres": fetch_genres(),
    }


@app.get(
    "/api/recipes",
    response_model=RecipesResponse,
    summary="Elenco ricette (legacy)",
    description="Restituisce le ricette con filtro facoltativo per genere.",
)
def get_recipes(genere: Optional[str] = None):
    """Ritorna le ricette con eventuale filtro per genere."""
    return {
        "success": True,
        "recipes": fetch_recipes(genere),
    }


@app.get(
    "/api/ricette",
    response_model=RecipesResponse,
    summary="Elenco ricette",
    description="Restituisce le ricette con filtro facoltativo per genere.",
)
def get_ricette(genere: Optional[str] = None):
    return {
        "success": True,
        "recipes": fetch_recipes(genere),
    }


@app.get(
    "/api/recipes/{id_ricetta}",
    response_model=RecipeDetailResponse,
    summary="Dettaglio ricetta (legacy)",
    description="Restituisce il dettaglio della ricetta con ingredienti e vini.",
    responses={
        404: {
            "description": "Ricetta non trovata",
            "content": {"application/json": {"example": {"detail": "Ricetta non trovata"}}},
        }
    },
)
def get_recipe_details(id_ricetta: int):
    """Ritorna dettagli della ricetta con ingredienti."""
    recipe = fetch_recipe_details(id_ricetta)
    if not recipe:
        raise HTTPException(status_code=404, detail="Ricetta non trovata")

    return {
        "success": True,
        "recipe": recipe,
    }


@app.get(
    "/api/ricette/{id_ricetta}",
    response_model=RecipeDetailResponse,
    summary="Dettaglio ricetta",
    description="Restituisce il dettaglio della ricetta con ingredienti e vini.",
    responses={
        404: {
            "description": "Ricetta non trovata",
            "content": {"application/json": {"example": {"detail": "Ricetta non trovata"}}},
        }
    },
)
def get_ricetta_details(id_ricetta: int):
    recipe = fetch_recipe_details(id_ricetta)
    if not recipe:
        raise HTTPException(status_code=404, detail="Ricetta non trovata")

    return {
        "success": True,
        "recipe": recipe,
    }


@app.post(
    "/api/cart/add",
    response_model=Dict[str, bool],
    summary="Aggiungi al carrello (legacy)",
    description="Aggiunge una ricetta al carrello.",
    status_code=201,
    responses={
        400: {
            "description": "Numero persone non valido",
            "content": {"application/json": {"example": {"detail": "Numero persone non valido"}}},
        }
    },
)
def add_to_cart(data: CartAddRequest):
    """Aggiunge una ricetta al carrello."""
    if data.numero_persone <= 0:
        raise HTTPException(status_code=400, detail="Numero persone non valido")

    add_cart_item(data)
    return {"success": True}


@app.post(
    "/api/carrello/aggiungi",
    response_model=Dict[str, bool],
    summary="Aggiungi al carrello",
    description="Aggiunge una ricetta al carrello.",
    status_code=201,
    responses={
        400: {
            "description": "Numero persone non valido",
            "content": {"application/json": {"example": {"detail": "Numero persone non valido"}}},
        }
    },
)
def add_to_cart_it(data: CartAddRequest):
    if data.numero_persone <= 0:
        raise HTTPException(status_code=400, detail="Numero persone non valido")

    add_cart_item(data)
    return {"success": True}


@app.patch(
    "/api/cart/item/{id_riga_carrello}",
    response_model=Dict[str, bool],
    summary="Aggiorna riga carrello (legacy)",
    description="Aggiorna numero persone o vino per una riga del carrello.",
    responses={
        400: {
            "description": "Numero persone non valido",
            "content": {"application/json": {"example": {"detail": "Numero persone non valido"}}},
        }
    },
)
def update_cart_item(id_riga_carrello: int, data: CartUpdateRequest):
    """Aggiorna numero persone o vino per una riga del carrello."""
    if data.numero_persone <= 0:
        raise HTTPException(status_code=400, detail="Numero persone non valido")

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE riga_carrello
            SET numero_persone = %s, id_vino = %s
            WHERE id_riga_carrello = %s
            """,
            (data.numero_persone, data.id_vino, id_riga_carrello),
        )
        conn.commit()
    finally:
        conn.close()

    return {"success": True}


@app.patch(
    "/api/carrello/riga/{id_riga_carrello}",
    response_model=Dict[str, bool],
    summary="Aggiorna riga carrello",
    description="Aggiorna numero persone o vino per una riga del carrello.",
    responses={
        400: {
            "description": "Numero persone non valido",
            "content": {"application/json": {"example": {"detail": "Numero persone non valido"}}},
        }
    },
)
def update_cart_item_it(id_riga_carrello: int, data: CartUpdateRequest):
    if data.numero_persone <= 0:
        raise HTTPException(status_code=400, detail="Numero persone non valido")

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE riga_carrello
            SET numero_persone = %s, id_vino = %s
            WHERE id_riga_carrello = %s
            """,
            (data.numero_persone, data.id_vino, id_riga_carrello),
        )
        conn.commit()
    finally:
        conn.close()

    return {"success": True}


@app.delete(
    "/api/cart/item/{id_riga_carrello}",
    response_model=Dict[str, bool],
    summary="Rimuovi riga carrello (legacy)",
    description="Rimuove una riga del carrello.",
)
def delete_cart_item(id_riga_carrello: int):
    """Rimuove una riga del carrello."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM riga_carrello WHERE id_riga_carrello = %s",
            (id_riga_carrello,),
        )
        conn.commit()
    finally:
        conn.close()

    return {"success": True}


@app.delete(
    "/api/carrello/riga/{id_riga_carrello}",
    response_model=Dict[str, bool],
    summary="Rimuovi riga carrello",
    description="Rimuove una riga del carrello.",
)
def delete_cart_item_it(id_riga_carrello: int):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM riga_carrello WHERE id_riga_carrello = %s",
            (id_riga_carrello,),
        )
        conn.commit()
    finally:
        conn.close()

    return {"success": True}


@app.get(
    "/api/cart/{id_utente}",
    response_model=CartResponse,
    summary="Carrello utente (legacy)",
    description="Restituisce il carrello dell'utente.",
)
def get_cart(id_utente: int):
    """Ritorna il carrello dell'utente."""
    cart = fetch_cart(id_utente)
    return {
        "success": True,
        **cart,
    }


@app.get(
    "/api/carrello",
    response_model=CartResponse,
    summary="Carrello utente",
    description="Restituisce il carrello dell'utente (id_utente come query).",
)
def get_cart_it(id_utente: int = Query(..., description="ID utente")):
    cart = fetch_cart(id_utente)
    return {
        "success": True,
        **cart,
    }


@app.post(
    "/api/checkout",
    response_model=CheckoutResponse,
    summary="Checkout",
    description="Conferma l'acquisto, crea l'ordine e svuota il carrello.",
    responses={
        400: {
            "description": "Carrello vuoto",
            "content": {"application/json": {"example": {"detail": "Carrello vuoto"}}},
        }
    },
)
def checkout(data: CheckoutRequest):
    """Conferma acquisto: crea ordine e svuota carrello."""
    result = checkout_cart(data.id_utente)
    if not result:
        raise HTTPException(status_code=400, detail="Carrello vuoto")

    return {
        "success": True,
        **result,
    }


@app.post(
    "/api/cart/clear",
    response_model=Dict[str, bool],
    summary="Svuota carrello (legacy)",
    description="Svuota il carrello dell'utente.",
)
def clear_cart_endpoint(data: CheckoutRequest):
    """Svuota il carrello dell'utente."""
    clear_cart(data.id_utente)
    return {"success": True}


@app.get(
    "/api/ordini",
    response_model=OrdersResponse,
    summary="Elenco ordini",
    description="Restituisce gli ordini (opzionale filtro per id_utente).",
)
def get_orders(id_utente: Optional[int] = Query(None, description="ID utente")):
    return {
        "success": True,
        "ordini": fetch_orders(id_utente),
    }


@app.get(
    "/api/ordini/{id_ordine}",
    response_model=OrderDetailResponse,
    summary="Dettaglio ordine",
    description="Restituisce il dettaglio di un ordine e le sue righe.",
    responses={
        404: {
            "description": "Ordine non trovato",
            "content": {"application/json": {"example": {"detail": "Ordine non trovato"}}},
        }
    },
)
def get_order_detail(id_ordine: int):
    ordine = fetch_order_detail(id_ordine)
    if not ordine:
        raise HTTPException(status_code=404, detail="Ordine non trovato")

    ordine_typed = cast(Dict[str, Any], ordine)
    righe = ordine_typed.pop("righe", [])
    return {
        "success": True,
        "ordine": ordine_typed,
        "righe": righe,
    }

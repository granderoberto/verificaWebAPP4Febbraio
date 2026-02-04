/*
const API_BASE = "http://127.0.0.1:8000/api";
const appRoot = document.getElementById("app-root");
const navUser = document.getElementById("navUser");

const state = {
  currentUser: null,
  token: null,
  cart: null,
};

function saveUserToStorage() {
  if (state.currentUser && state.token) {
    localStorage.setItem("user", JSON.stringify(state.currentUser));
    localStorage.setItem("token", state.token);
  }
}

function loadUserFromStorage() {
  const user = localStorage.getItem("user");
  const token = localStorage.getItem("token");
  if (user && token) {
    state.currentUser = JSON.parse(user);
    state.token = token;
  }
}

function clearUser() {
  state.currentUser = null;
  state.token = null;
  localStorage.removeItem("user");
  localStorage.removeItem("token");
  renderNavUser();
}

function setUser(user, token) {
  state.currentUser = user;
  state.token = token;
  saveUserToStorage();
  renderNavUser();
}

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

function renderNavUser() {
  navUser.innerHTML = "";
  if (state.currentUser) {
    const text = document.createElement("span");
    text.textContent = `Ciao, ${state.currentUser.email}`;
    const logoutBtn = document.createElement("button");
    logoutBtn.className = "btn btn-secondary";
    logoutBtn.textContent = "Logout";
    logoutBtn.addEventListener("click", () => {
      clearUser();
      Router.navigate("account");
    });
    navUser.append(text, logoutBtn);
  } else {
    const loginBtn = document.createElement("button");
    loginBtn.className = "btn btn-primary";
    loginBtn.textContent = "Login";
    loginBtn.addEventListener("click", () => Router.navigate("account"));
    navUser.appendChild(loginBtn);
  }
}

const Router = {
  init() {
    window.addEventListener("hashchange", Router.render);
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => Router.navigate(btn.dataset.nav));
    });
    Router.render();
  },
  navigate(view, params = {}) {
    if (view === "recipeDetail") {
      window.location.hash = `#recipe/${params.id}`;
    } else {
      window.location.hash = `#${view}`;
    }
  },
  render() {
    const hash = window.location.hash.replace("#", "") || "recipesList";
    if (hash.startsWith("recipe/")) {
      const id = hash.split("/")[1];
      renderRecipeDetailView(id);
      return;
    }

    switch (hash) {
      case "account":
        renderLoginView();
        break;
      case "cart":
        renderCartView();
        break;
      case "recipesList":
      default:
        renderRecipesListView();
        break;
    }
  },
};

function renderLoginView() {
  if (state.currentUser) {
    appRoot.innerHTML = `
      <section class="card">
        <h2>Account</h2>
        <p>Sei autenticato come <strong>${state.currentUser.email}</strong>.</p>
        <button class="btn btn-primary" id="goRecipes">Vai alle ricette</button>
      </section>
    `;
    document.getElementById("goRecipes").addEventListener("click", () => {
      Router.navigate("recipesList");
    });
    return;
  }

  appRoot.innerHTML = `
    <section class="card" style="max-width:420px;margin:0 auto;">
      <h2>Accedi</h2>
      <div class="form-field">
        <label class="form-label" for="loginEmail">Email</label>
        <input class="input" type="email" id="loginEmail" />
      </div>
      <div class="form-field">
        <label class="form-label" for="loginPassword">Password</label>
        <input class="input" type="password" id="loginPassword" />
      </div>
      <button class="btn btn-primary" id="loginBtn">Accedi</button>
      <div id="loginError" class="form-label" style="color: var(--color-primary);"></div>
    </section>
  `;

  document.getElementById("loginBtn").addEventListener("click", async () => {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const errorBox = document.getElementById("loginError");
    errorBox.textContent = "";

    if (!email || !password) {
      errorBox.textContent = "Inserisci email e password";
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        errorBox.textContent = "Credenziali non valide";
        return;
      }

      const data = await response.json();
      setUser(data.user, data.token);
      showToast("Login riuscito", "success");
      Router.navigate("recipesList");
    } catch (error) {
      errorBox.textContent = "Errore di connessione";
    }
  });
}

function renderRecipesSkeleton(container) {
  container.innerHTML = Array.from({ length: 8 })
    .map(
      () => `
        <div class="card">
          <div class="skeleton skeleton-rect"></div>
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text" style="width:60%;"></div>
        </div>
      `
    )
    .join("");
}

async function renderRecipesListView() {
  appRoot.innerHTML = `
    <section>
      <div class="filter-bar">
        <div class="form-field">
          <label class="form-label" for="genreSelect">Genere</label>
          <select id="genreSelect" class="input"></select>
        </div>
        <div class="form-field">
          <label class="form-label" for="searchInput">Cerca</label>
          <input id="searchInput" class="input" type="text" placeholder="Cerca ricetta" />
        </div>
      </div>
      <div class="recipes-grid" id="recipesGrid"></div>
    </section>
  `;

  const grid = document.getElementById("recipesGrid");
  renderRecipesSkeleton(grid);

  const genreSelect = document.getElementById("genreSelect");
  genreSelect.innerHTML = `<option value="">Tutti</option>`;
  try {
    const genresRes = await fetch(`${API_BASE}/genres`);
    if (genresRes.ok) {
      const data = await genresRes.json();
      data.genres.forEach((g) => {
        const option = document.createElement("option");
        option.value = g.nome_genere;
        option.textContent = g.nome_genere;
        genreSelect.appendChild(option);
      });
    }
  } catch (error) {
    // ignore
  }

  async function loadRecipes() {
    renderRecipesSkeleton(grid);
    const genre = genreSelect.value;
    const url = genre ? `${API_BASE}/recipes?genere=${encodeURIComponent(genre)}` : `${API_BASE}/recipes`;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        grid.innerHTML = "<p>Errore nel caricamento.</p>";
        return;
      }
      const data = await response.json();
      const search = document.getElementById("searchInput").value.trim().toLowerCase();
      const recipes = (data.recipes || []).filter((r) => r.titolo.toLowerCase().includes(search));
      grid.innerHTML = recipes
        .map((recipe) => {
          const badges = recipe.generi
            ? recipe.generi.split(",").map((g) => `<span class="badge">${g.trim()}</span>`).join(" ")
            : "";
          return `
            <div class="card recipe-card">
              <img class="recipe-card__image" src="${recipe.immagine_url || ""}" alt="${recipe.titolo}" />
              <div class="recipe-card__title">${recipe.titolo}</div>
              <div class="recipe-card__badges">${badges}</div>
              <div class="recipe-card__price">${recipe.costo_per_persona} € / persona</div>
              <div class="recipe-card__spacer"></div>
              <button class="btn btn-primary recipe-card__btn" data-detail="${recipe.id_ricetta}">Dettagli</button>
            </div>
          `;
        })
        .join("");

      grid.querySelectorAll("[data-detail]").forEach((btn) => {
        btn.addEventListener("click", () => {
          Router.navigate("recipeDetail", { id: btn.dataset.detail });
        });
      });
    } catch (error) {
      grid.innerHTML = "<p>Errore di connessione.</p>";
    }
  }

  genreSelect.addEventListener("change", loadRecipes);
  document.getElementById("searchInput").addEventListener("input", loadRecipes);
  loadRecipes();
}

function renderRecipeDetailSkeleton() {
  appRoot.innerHTML = `
    <section class="card">
      <div class="skeleton skeleton-rect"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text" style="width:70%;"></div>
    </section>
  `;
}

async function renderRecipeDetailView(id) {
  renderRecipeDetailSkeleton();
  try {
    const response = await fetch(`${API_BASE}/recipes/${id}`);
    if (!response.ok) {
      appRoot.innerHTML = "<p>Ricetta non trovata.</p>";
      return;
    }
    const data = await response.json();
    const recipe = data.recipe;
    const wines = recipe.vini || [];
    let selectedWineId = null;
    appRoot.innerHTML = `
      <section class="card">
        <img class="recipe-card__image recipe-card__image--detail" src="${recipe.immagine_url || ""}" alt="${recipe.titolo}" />
        <h2>${recipe.titolo}</h2>
        <p>${recipe.descrizione_preparazione}</p>
        <h3>Ingredienti (per 1 persona)</h3>
        <ul>
          ${(recipe.ingredienti || [])
            .map((ing) => `<li>${ing.nome_ingrediente} - ${(ing.quantita / 4).toFixed(2)} ${ing.unita_misura}</li>`)
            .join("")}
        </ul>
        <div class="wine-section">
          <h3>Vino consigliato</h3>
          ${wines.length === 0 ? "<p>Nessun vino consigliato.</p>" : wines.map((w) => `
            <div class="wine-card">
              ${w.url_immagine_web ? `<img class="wine-card__img" src="${w.url_immagine_web}" alt="${w.nome_vino}" />` : ""}
              <div class="wine-card__info">
                <div class="wine-card__title">${w.nome_vino}</div>
                <div class="wine-card__meta">${[w.tipo, w.regione].filter(Boolean).join(" · ")}</div>
                <div class="wine-card__desc">${w.descrizione || ""}</div>
                <div class="wine-card__price">${(w.prezzo || 0).toFixed(2)} €</div>
                <button class="btn btn-secondary" data-wine-select="${w.id_vino}">Seleziona vino</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="form-field">
          <label class="form-label" for="peopleInput">Numero persone</label>
          <input id="peopleInput" class="input" type="number" value="1" min="1" />
        </div>
        <div id="detailTotal" class="recipe-card__price"></div>
        <button class="btn btn-primary" id="addToCartBtn">Aggiungi al carrello</button>
      </section>
    `;

    const peopleInput = document.getElementById("peopleInput");
    const detailTotal = document.getElementById("detailTotal");

    function updateTotal() {
      const people = parseInt(peopleInput.value, 10) || 1;
      const base = parseFloat(recipe.costo_per_persona || 0);
      const total = base * people;
      detailTotal.textContent = `Totale ricetta: ${total.toFixed(2)} €`;
    }

    updateTotal();
    peopleInput.addEventListener("input", updateTotal);

    document.querySelectorAll("[data-wine-select]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedWineId = parseInt(btn.dataset.wineSelect, 10);
        showToast("Vino selezionato", "success");
      });
    });
    peopleInput.addEventListener("change", updateTotal);

    document.getElementById("addToCartBtn").addEventListener("click", async () => {
      if (!state.currentUser) {
        showToast("Devi effettuare il login", "error");
        Router.navigate("account");
        return;
      }
      const API_BASE = "http://127.0.0.1:8000/api";
      const appRoot = document.getElementById("app-root");
      const navUser = document.getElementById("navUser");

      const state = {
        currentUser: null,
        token: null,
        cart: null,
      };

      function saveUserToStorage() {
        if (state.currentUser && state.token) {
          localStorage.setItem("user", JSON.stringify(state.currentUser));
          localStorage.setItem("token", state.token);
        }
      }

      function loadUserFromStorage() {
        const user = localStorage.getItem("user");
        const token = localStorage.getItem("token");
        if (user && token) {
          state.currentUser = JSON.parse(user);
          state.token = token;
        }
      }

      function clearUser() {
        state.currentUser = null;
        state.token = null;
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        renderNavUser();
      }

      function setUser(user, token) {
        state.currentUser = user;
        state.token = token;
        saveUserToStorage();
        renderNavUser();
      }

      function showToast(message, type = "success") {
        const container = document.getElementById("toast-container");
        const toast = document.createElement("div");
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => {
          toast.remove();
        }, 3000);
      }

      function renderNavUser() {
        navUser.innerHTML = "";
        if (state.currentUser) {
          const text = document.createElement("span");
          text.textContent = `Ciao, ${state.currentUser.email}`;
          const logoutBtn = document.createElement("button");
          logoutBtn.className = "btn btn-secondary";
          logoutBtn.textContent = "Logout";
          logoutBtn.addEventListener("click", () => {
            clearUser();
            Router.navigate("account");
          });
          navUser.append(text, logoutBtn);
        } else {
          const loginBtn = document.createElement("button");
          loginBtn.className = "btn btn-primary";
          loginBtn.textContent = "Login";
          loginBtn.addEventListener("click", () => Router.navigate("account"));
          navUser.appendChild(loginBtn);
        }
      }

      const Router = {
        init() {
          window.addEventListener("hashchange", Router.render);
          document.querySelectorAll("[data-nav]").forEach((btn) => {
            btn.addEventListener("click", () => Router.navigate(btn.dataset.nav));
          });
          Router.render();
        },
        navigate(view, params = {}) {
          if (view === "recipeDetail") {
            window.location.hash = `#recipe/${params.id}`;
          } else {
            window.location.hash = `#${view}`;
          }
        },
        render() {
          const hash = window.location.hash.replace("#", "") || "recipesList";
          if (hash.startsWith("recipe/")) {
            const id = hash.split("/")[1];
            renderRecipeDetailView(id);
            return;
          }

          switch (hash) {
            case "account":
              renderLoginView();
              break;
            case "cart":
              renderCartView();
              break;
            case "recipesList":
            default:
              renderRecipesListView();
              break;
          }
        },
      };

      function renderLoginView() {
        if (state.currentUser) {
          appRoot.innerHTML = `
            <section class="card">
              <h2>Account</h2>
              <p>Sei autenticato come <strong>${state.currentUser.email}</strong>.</p>
              <button class="btn btn-primary" id="goRecipes">Vai alle ricette</button>
            </section>
          `;
          document.getElementById("goRecipes").addEventListener("click", () => {
            Router.navigate("recipesList");
          });
          return;
        }

        appRoot.innerHTML = `
          <section class="card" style="max-width:420px;margin:0 auto;">
            <h2>Accedi</h2>
            <div class="form-field">
              <label class="form-label" for="loginEmail">Email</label>
              <input class="input" type="email" id="loginEmail" />
            </div>
            <div class="form-field">
              <label class="form-label" for="loginPassword">Password</label>
              <input class="input" type="password" id="loginPassword" />
            </div>
            <button class="btn btn-primary" id="loginBtn">Accedi</button>
            <div id="loginError" class="form-label" style="color: var(--color-primary);"></div>
          </section>
        `;

        document.getElementById("loginBtn").addEventListener("click", async () => {
          const email = document.getElementById("loginEmail").value.trim();
          const password = document.getElementById("loginPassword").value.trim();
          const errorBox = document.getElementById("loginError");
          errorBox.textContent = "";

          if (!email || !password) {
            errorBox.textContent = "Inserisci email e password";
            return;
          }

          try {
            const response = await fetch(`${API_BASE}/login`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
              errorBox.textContent = "Credenziali non valide";
              return;
            }

            const data = await response.json();
            setUser(data.user, data.token);
            showToast("Login riuscito", "success");
            Router.navigate("recipesList");
          } catch (error) {
            errorBox.textContent = "Errore di connessione";
          }
        });
      }

      function renderRecipesSkeleton(container) {
        container.innerHTML = Array.from({ length: 8 })
          .map(
            () => `
              <div class="card">
                <div class="skeleton skeleton-rect"></div>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text" style="width:60%;"></div>
              </div>
            `
          )
          .join("");
      }

      async function renderRecipesListView() {
        appRoot.innerHTML = `
          <section>
            <div class="filter-bar">
              <div class="form-field">
                <label class="form-label" for="genreSelect">Genere</label>
                <select id="genreSelect" class="input"></select>
              </div>
              <div class="form-field">
                <label class="form-label" for="searchInput">Cerca</label>
                <input id="searchInput" class="input" type="text" placeholder="Cerca ricetta" />
              </div>
            </div>
            <div class="recipes-grid" id="recipesGrid"></div>
          </section>
        `;

        const grid = document.getElementById("recipesGrid");
        renderRecipesSkeleton(grid);

        const genreSelect = document.getElementById("genreSelect");
        genreSelect.innerHTML = `<option value="">Tutti</option>`;
        try {
          const genresRes = await fetch(`${API_BASE}/genres`);
          if (genresRes.ok) {
            const data = await genresRes.json();
            data.genres.forEach((g) => {
              const option = document.createElement("option");
              option.value = g.nome_genere;
              option.textContent = g.nome_genere;
              genreSelect.appendChild(option);
            });
          }
        } catch (error) {
          // ignore
        }

        async function loadRecipes() {
          renderRecipesSkeleton(grid);
          const genre = genreSelect.value;
          const url = genre ? `${API_BASE}/recipes?genere=${encodeURIComponent(genre)}` : `${API_BASE}/recipes`;
          try {
            const response = await fetch(url);
            if (!response.ok) {
              grid.innerHTML = "<p>Errore nel caricamento.</p>";
              return;
            }
            const data = await response.json();
            const search = document.getElementById("searchInput").value.trim().toLowerCase();
            const recipes = (data.recipes || []).filter((r) => r.titolo.toLowerCase().includes(search));
            grid.innerHTML = recipes
              .map((recipe) => {
                const badges = recipe.generi
                  ? recipe.generi.split(",").map((g) => `<span class="badge">${g.trim()}</span>`).join(" ")
                  : "";
                return `
                  <div class="card">
                    <img class="recipe-card__image" src="${recipe.immagine_url || ""}" alt="${recipe.titolo}" />
                    <div class="recipe-card__title">${recipe.titolo}</div>
                    <div>${badges}</div>
                    <div class="recipe-card__price">${recipe.costo_per_persona} € / persona</div>
                    <button class="btn btn-primary" data-detail="${recipe.id_ricetta}">Dettagli</button>
                  </div>
                `;
              })
              .join("");

            grid.querySelectorAll("[data-detail]").forEach((btn) => {
              btn.addEventListener("click", () => {
                Router.navigate("recipeDetail", { id: btn.dataset.detail });
              });
            });
          } catch (error) {
            grid.innerHTML = "<p>Errore di connessione.</p>";
          }
        }

        genreSelect.addEventListener("change", loadRecipes);
        document.getElementById("searchInput").addEventListener("input", loadRecipes);
        loadRecipes();
      }

      function renderRecipeDetailSkeleton() {
        appRoot.innerHTML = `
          <section class="card">
            <div class="skeleton skeleton-rect"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text" style="width:70%;"></div>
          </section>
        `;
      }

      async function renderRecipeDetailView(id) {
        renderRecipeDetailSkeleton();
        try {
          const response = await fetch(`${API_BASE}/recipes/${id}`);
          if (!response.ok) {
            appRoot.innerHTML = "<p>Ricetta non trovata.</p>";
            return;
          }
          const data = await response.json();
          const recipe = data.recipe;
          const wines = recipe.vini || [];
          appRoot.innerHTML = `
            <section class="card">
              <img class="recipe-card__image" src="${recipe.immagine_url || ""}" alt="${recipe.titolo}" />
              <h2>${recipe.titolo}</h2>
              <p>${recipe.descrizione_preparazione}</p>
              <h3>Ingredienti (per 1 persona)</h3>
              <ul>
                ${(recipe.ingredienti || [])
                  .map((ing) => `<li>${ing.nome_ingrediente} - ${(ing.quantita / 4).toFixed(2)} ${ing.unita_misura}</li>`)
                  .join("")}
              </ul>
              <div class="form-field">
                <label class="form-label" for="peopleInput">Numero persone</label>
                <input id="peopleInput" class="input" type="number" value="1" min="1" />
              </div>
              <div class="form-field">
                <label class="form-label" for="wineSelect">Vino consigliato</label>
                <select id="wineSelect" class="input">
                  <option value="">Nessun vino</option>
                  ${wines.map((w) => `<option value="${w.id_vino}">${w.nome_vino} (${w.prezzo} €)</option>`).join("")}
                </select>
              </div>
              <div id="detailTotal" class="recipe-card__price"></div>
              <button class="btn btn-primary" id="addToCartBtn">Aggiungi al carrello</button>
            </section>
          `;

          const peopleInput = document.getElementById("peopleInput");
          const detailTotal = document.getElementById("detailTotal");

          function updateTotal() {
            const people = parseInt(peopleInput.value, 10) || 1;
            const total = (recipe.costo_per_persona || 0) * people;
            detailTotal.textContent = `Totale ricetta: ${total.toFixed(2)} €`;
          }

          updateTotal();
          peopleInput.addEventListener("input", updateTotal);

          document.getElementById("addToCartBtn").addEventListener("click", async () => {
            if (!state.currentUser) {
              showToast("Devi effettuare il login", "error");
              Router.navigate("account");
              return;
            }
            const idVino = document.getElementById("wineSelect").value || null;
            const numeroPersone = parseInt(peopleInput.value, 10) || 1;
            try {
              const res = await fetch(`${API_BASE}/cart/add`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id_utente: state.currentUser.id_utente,
                  id_ricetta: parseInt(id, 10),
                  id_vino: idVino ? parseInt(idVino, 10) : null,
                  numero_persone: numeroPersone,
                }),
              });
              if (!res.ok) {
                showToast("Errore nell'aggiunta", "error");
                return;
              }
              showToast("Ricetta aggiunta al carrello", "success");
            } catch (error) {
              showToast("Errore di connessione", "error");
            }
          });
        } catch (error) {
          appRoot.innerHTML = "<p>Errore di connessione.</p>";
        }
      }

      function renderCartSkeleton(container) {
        container.innerHTML = Array.from({ length: 3 })
          .map(
            () => `
              <div class="card">
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text" style="width:60%;"></div>
              </div>
            `
          )
          .join("");
      }

      async function renderCartView() {
        if (!state.currentUser) {
          appRoot.innerHTML = `
            <section class="card">
              <h2>Carrello</h2>
              <p>Per gestire il carrello devi effettuare il login.</p>
              <button class="btn btn-primary" id="goLogin">Vai al login</button>
            </section>
          `;
          document.getElementById("goLogin").addEventListener("click", () => Router.navigate("account"));
          return;
        }

        appRoot.innerHTML = `
          <section class="cart-layout">
            <div>
              <h2>Carrello</h2>
              <div id="cartList"></div>
            </div>
            <aside class="summary-box">
              <h3>Riepilogo</h3>
              <div id="summaryTotals"></div>
              <button class="btn btn-primary" id="checkoutBtn">Procedi al checkout</button>
            </aside>
          </section>
        `;

        const cartList = document.getElementById("cartList");
        renderCartSkeleton(cartList);

        try {
          const response = await fetch(`${API_BASE}/cart/${state.currentUser.id_utente}`);
          if (!response.ok) {
            cartList.innerHTML = "<p>Errore nel carrello.</p>";
            return;
          }
          const data = await response.json();
          const items = data.items || [];
          if (items.length === 0) {
            cartList.innerHTML = `
              <div class="card">
                <p>Il tuo carrello è vuoto.</p>
                <button class="btn btn-primary" id="goRecipes">Vai alle ricette</button>
              </div>
            `;
            document.getElementById("goRecipes").addEventListener("click", () => Router.navigate("recipesList"));
          } else {
            cartList.innerHTML = items
              .map((item) => {
                return `
                  <div class="cart-item">
                    <img class="cart-item__img" src="${item.immagine_url || ""}" alt="${item.titolo}" />
                    <div>
                      <div><strong>${item.titolo}</strong></div>
                      <div class="form-field" style="max-width:140px;">
                        <label class="form-label">Persone</label>
                        <input class="input" type="number" min="1" value="${item.numero_persone}" data-qty="${item.id_riga_carrello}" />
                      </div>
                      <div class="form-label">Vino: ${item.nome_vino || "Nessuno"}</div>
                    </div>
                    <div>
                      <div class="recipe-card__price">${item.subtotale.toFixed(2)} €</div>
                      <button class="btn btn-ghost" data-remove="${item.id_riga_carrello}">Rimuovi</button>
                    </div>
                  </div>
                `;
              })
              .join("");
          }

          document.getElementById("summaryTotals").innerHTML = `
            <p>Totale complessivo: <strong>${(data.totale || 0).toFixed(2)} €</strong></p>
          `;

          cartList.querySelectorAll("[data-qty]").forEach((input) => {
            input.addEventListener("change", async () => {
              const value = parseInt(input.value, 10) || 1;
              const id = input.dataset.qty;
              await fetch(`${API_BASE}/cart/item/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ numero_persone: value, id_vino: null }),
              });
              showToast("Quantità aggiornata", "success");
              renderCartView();
            });
          });

          cartList.querySelectorAll("[data-remove]").forEach((btn) => {
            btn.addEventListener("click", async () => {
              const id = btn.dataset.remove;
              await fetch(`${API_BASE}/cart/item/${id}`, { method: "DELETE" });
              showToast("Riga rimossa", "success");
              renderCartView();
            });
          });

          document.getElementById("checkoutBtn").addEventListener("click", async () => {
            Router.navigate("checkout");
            await renderCheckoutView();
          });
        } catch (error) {
          cartList.innerHTML = "<p>Errore di connessione.</p>";
        }
      }

      async function renderCheckoutView() {
        if (!state.currentUser) {
          Router.navigate("account");
          return;
        }

        appRoot.innerHTML = `
          <section class="card">
            <h2>Checkout</h2>
            <div id="checkoutBody"></div>
            <button class="btn btn-primary" id="confirmCheckout">Conferma acquisto</button>
          </section>
        `;

        const body = document.getElementById("checkoutBody");
        renderCartSkeleton(body);

        try {
          const response = await fetch(`${API_BASE}/cart/${state.currentUser.id_utente}`);
          const data = await response.json();
          body.innerHTML = `
            <p>Totale: <strong>${(data.totale || 0).toFixed(2)} €</strong></p>
            <p>Indirizzo di consegna: Via Roma 1, Italia</p>
          `;
        } catch (error) {
          body.innerHTML = "<p>Errore nel caricamento.</p>";
        }

        document.getElementById("confirmCheckout").addEventListener("click", async () => {
          try {
            const response = await fetch(`${API_BASE}/checkout`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id_utente: state.currentUser.id_utente }),
            });
            if (!response.ok) {
              showToast("Carrello vuoto", "error");
              return;
            }
            const data = await response.json();
            showToast(`Acquisto confermato: ${data.totale.toFixed(2)} €`, "success");
            Router.navigate("cart");
          } catch (error) {
            showToast("Errore di connessione", "error");
          }
        });
      }

      loadUserFromStorage();
      renderNavUser();
      Router.init();
*/

const API_BASE = "http://127.0.0.1:8000/api";
const appRoot = document.getElementById("app-root");
const navUser = document.getElementById("navUser");

const state = {
  currentUser: null,
  token: null,
  cart: null,
};

function saveUserToStorage() {
  if (state.currentUser && state.token) {
    localStorage.setItem("user", JSON.stringify(state.currentUser));
    localStorage.setItem("token", state.token);
  }
}

function loadUserFromStorage() {
  const user = localStorage.getItem("user");
  const token = localStorage.getItem("token");
  if (user && token) {
    state.currentUser = JSON.parse(user);
    state.token = token;
  }
}

function clearUser() {
  state.currentUser = null;
  state.token = null;
  localStorage.removeItem("user");
  localStorage.removeItem("token");
  renderNavUser();
}

function setUser(user, token) {
  state.currentUser = user;
  state.token = token;
  saveUserToStorage();
  renderNavUser();
}

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

function renderNavUser() {
  navUser.innerHTML = "";
  if (state.currentUser) {
    const text = document.createElement("span");
    text.textContent = `Ciao, ${state.currentUser.email}`;
    const logoutBtn = document.createElement("button");
    logoutBtn.className = "btn btn-secondary";
    logoutBtn.textContent = "Logout";
    logoutBtn.addEventListener("click", () => {
      clearUser();
      Router.navigate("account");
    });
    navUser.append(text, logoutBtn);
  } else {
    const loginBtn = document.createElement("button");
    loginBtn.className = "btn btn-primary";
    loginBtn.textContent = "Login";
    loginBtn.addEventListener("click", () => Router.navigate("account"));
    navUser.appendChild(loginBtn);
  }
}

const Router = {
  init() {
    window.addEventListener("hashchange", Router.render);
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => Router.navigate(btn.dataset.nav));
    });
    Router.render();
  },
  navigate(view, params = {}) {
    if (view === "recipeDetail") {
      window.location.hash = `#recipe/${params.id}`;
    } else {
      window.location.hash = `#${view}`;
    }
  },
  render() {
    const hash = window.location.hash.replace("#", "") || "recipesList";
    if (hash.startsWith("recipe/")) {
      const id = hash.split("/")[1];
      renderRecipeDetailView(id);
      return;
    }

    switch (hash) {
      case "account":
        renderLoginView();
        break;
      case "cart":
        renderCartView();
        break;
      case "recipesList":
      default:
        renderRecipesListView();
        break;
    }
  },
};

function renderLoginView() {
  if (state.currentUser) {
    appRoot.innerHTML = `
      <section class="card">
        <h2>Account</h2>
        <p>Sei autenticato come <strong>${state.currentUser.email}</strong>.</p>
        <button class="btn btn-primary" id="goRecipes">Vai alle ricette</button>
      </section>
    `;
    document.getElementById("goRecipes").addEventListener("click", () => {
      Router.navigate("recipesList");
    });
    return;
  }

  appRoot.innerHTML = `
    <section class="card" style="max-width:420px;margin:0 auto;">
      <h2>Accedi</h2>
      <div class="form-field">
        <label class="form-label" for="loginEmail">Email</label>
        <input class="input" type="email" id="loginEmail" />
      </div>
      <div class="form-field">
        <label class="form-label" for="loginPassword">Password</label>
        <input class="input" type="password" id="loginPassword" />
      </div>
      <button class="btn btn-primary" id="loginBtn">Accedi</button>
      <div id="loginError" class="form-label" style="color: var(--color-primary);"></div>
    </section>
  `;

  document.getElementById("loginBtn").addEventListener("click", async () => {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const errorBox = document.getElementById("loginError");
    errorBox.textContent = "";

    if (!email || !password) {
      errorBox.textContent = "Inserisci email e password";
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        errorBox.textContent = "Credenziali non valide";
        return;
      }

      const data = await response.json();
      setUser(data.user, data.token);
      showToast("Login riuscito", "success");
      Router.navigate("recipesList");
    } catch (error) {
      errorBox.textContent = "Errore di connessione";
    }
  });
}

function renderRecipesSkeleton(container) {
  container.innerHTML = Array.from({ length: 8 })
    .map(
      () => `
        <div class="card">
          <div class="skeleton skeleton-rect"></div>
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text" style="width:60%;"></div>
        </div>
      `
    )
    .join("");
}

async function renderRecipesListView() {
  appRoot.innerHTML = `
    <section>
      <div class="filter-bar">
        <div class="form-field">
          <label class="form-label" for="genreSelect">Genere</label>
          <select id="genreSelect" class="input"></select>
        </div>
        <div class="form-field">
          <label class="form-label" for="searchInput">Cerca</label>
          <input id="searchInput" class="input" type="text" placeholder="Cerca ricetta" />
        </div>
      </div>
      <div class="recipes-grid" id="recipesGrid"></div>
    </section>
  `;

  const grid = document.getElementById("recipesGrid");
  renderRecipesSkeleton(grid);

  const genreSelect = document.getElementById("genreSelect");
  genreSelect.innerHTML = `<option value="">Tutti</option>`;
  try {
    const genresRes = await fetch(`${API_BASE}/genres`);
    if (genresRes.ok) {
      const data = await genresRes.json();
      data.genres.forEach((g) => {
        const option = document.createElement("option");
        option.value = g.nome_genere;
        option.textContent = g.nome_genere;
        genreSelect.appendChild(option);
      });
    }
  } catch (error) {
    // ignore
  }

  async function loadRecipes() {
    renderRecipesSkeleton(grid);
    const genre = genreSelect.value;
    const url = genre ? `${API_BASE}/recipes?genere=${encodeURIComponent(genre)}` : `${API_BASE}/recipes`;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        grid.innerHTML = "<p>Errore nel caricamento.</p>";
        return;
      }
      const data = await response.json();
      const search = document.getElementById("searchInput").value.trim().toLowerCase();
      const recipes = (data.recipes || []).filter((r) => r.titolo.toLowerCase().includes(search));
      grid.innerHTML = recipes
        .map((recipe) => {
          const badges = recipe.generi
            ? recipe.generi.split(",").map((g) => `<span class="badge">${g.trim()}</span>`).join(" ")
            : "";
          return `
            <div class="card">
              <img class="recipe-card__image" src="${recipe.immagine_url || ""}" alt="${recipe.titolo}" />
              <div class="recipe-card__title">${recipe.titolo}</div>
              <div>${badges}</div>
              <div class="recipe-card__price">${recipe.costo_per_persona} € / persona</div>
              <button class="btn btn-primary" data-detail="${recipe.id_ricetta}">Dettagli</button>
            </div>
          `;
        })
        .join("");

      grid.querySelectorAll("[data-detail]").forEach((btn) => {
        btn.addEventListener("click", () => {
          Router.navigate("recipeDetail", { id: btn.dataset.detail });
        });
      });
    } catch (error) {
      grid.innerHTML = "<p>Errore di connessione.</p>";
    }
  }

  genreSelect.addEventListener("change", loadRecipes);
  document.getElementById("searchInput").addEventListener("input", loadRecipes);
  loadRecipes();
}

function renderRecipeDetailSkeleton() {
  appRoot.innerHTML = `
    <section class="card">
      <div class="skeleton skeleton-rect"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text" style="width:70%;"></div>
    </section>
  `;
}

async function renderRecipeDetailView(id) {
  renderRecipeDetailSkeleton();
  try {
    const response = await fetch(`${API_BASE}/recipes/${id}`);
    if (!response.ok) {
      appRoot.innerHTML = "<p>Ricetta non trovata.</p>";
      return;
    }
    const data = await response.json();
    const recipe = data.recipe;
    const wines = recipe.vini || [];
    appRoot.innerHTML = `
      <section class="card">
        <img class="recipe-card__image" src="${recipe.immagine_url || ""}" alt="${recipe.titolo}" />
        <h2>${recipe.titolo}</h2>
        <p>${recipe.descrizione_preparazione}</p>
        <h3>Ingredienti (per 1 persona)</h3>
        <ul>
          ${(recipe.ingredienti || [])
            .map((ing) => `<li>${ing.nome_ingrediente} - ${(ing.quantita / 4).toFixed(2)} ${ing.unita_misura}</li>`)
            .join("")}
        </ul>
        <div class="form-field">
          <label class="form-label" for="peopleInput">Numero persone</label>
          <input id="peopleInput" class="input" type="number" value="1" min="1" />
        </div>
        <div class="form-field">
          <label class="form-label" for="wineSelect">Vino consigliato</label>
          <select id="wineSelect" class="input">
            <option value="">Nessun vino</option>
            ${wines.map((w) => `<option value="${w.id_vino}">${w.nome_vino} (${w.prezzo} €)</option>`).join("")}
          </select>
        </div>
        <div id="detailTotal" class="recipe-card__price"></div>
        <button class="btn btn-primary" id="addToCartBtn">Aggiungi al carrello</button>
      </section>
    `;

    const peopleInput = document.getElementById("peopleInput");
    const detailTotal = document.getElementById("detailTotal");

    function updateTotal() {
      const people = parseInt(peopleInput.value, 10) || 1;
      const total = (recipe.costo_per_persona || 0) * people;
      detailTotal.textContent = `Totale ricetta: ${total.toFixed(2)} €`;
    }

    updateTotal();
    peopleInput.addEventListener("input", updateTotal);

    document.getElementById("addToCartBtn").addEventListener("click", async () => {
      if (!state.currentUser) {
        showToast("Devi effettuare il login", "error");
        Router.navigate("account");
        return;
      }
      const idVino = selectedWineId;
      const numeroPersone = parseInt(peopleInput.value, 10) || 1;
      try {
        const res = await fetch(`${API_BASE}/cart/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id_utente: state.currentUser.id_utente,
            id_ricetta: parseInt(id, 10),
            id_vino: idVino ? parseInt(idVino, 10) : null,
            numero_persone: numeroPersone,
          }),
        });
        if (!res.ok) {
          showToast("Errore nell'aggiunta", "error");
          return;
        }
        showToast("Ricetta aggiunta al carrello", "success");
      } catch (error) {
        showToast("Errore di connessione", "error");
      }
    });
  } catch (error) {
    appRoot.innerHTML = "<p>Errore di connessione.</p>";
  }
}

function renderCartSkeleton(container) {
  container.innerHTML = Array.from({ length: 3 })
    .map(
      () => `
        <div class="card">
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text" style="width:60%;"></div>
        </div>
      `
    )
    .join("");
}

async function renderCartView() {
  if (!state.currentUser) {
    appRoot.innerHTML = `
      <section class="card">
        <h2>Carrello</h2>
        <p>Per gestire il carrello devi effettuare il login.</p>
        <button class="btn btn-primary" id="goLogin">Vai al login</button>
      </section>
    `;
    document.getElementById("goLogin").addEventListener("click", () => Router.navigate("account"));
    return;
  }

  appRoot.innerHTML = `
    <section class="cart-layout">
      <div>
        <h2>Carrello</h2>
        <div id="cartList"></div>
      </div>
      <aside class="summary-box">
        <h3>Riepilogo</h3>
        <div id="summaryTotals"></div>
        <button class="btn btn-primary" id="checkoutBtn">Procedi al checkout</button>
      </aside>
    </section>
  `;

  const cartList = document.getElementById("cartList");
  renderCartSkeleton(cartList);

  try {
    const response = await fetch(`${API_BASE}/cart/${state.currentUser.id_utente}`);
    if (!response.ok) {
      cartList.innerHTML = "<p>Errore nel carrello.</p>";
      return;
    }
    const data = await response.json();
    const items = data.items || [];
    if (items.length === 0) {
      cartList.innerHTML = `
        <div class="card">
          <p>Il tuo carrello è vuoto.</p>
          <button class="btn btn-primary" id="goRecipes">Vai alle ricette</button>
        </div>
      `;
      document.getElementById("goRecipes").addEventListener("click", () => Router.navigate("recipesList"));
    } else {
      cartList.innerHTML = items
        .map((item) => {
          const recipeTotal = (item.costo_per_persona || 0) * item.numero_persone;
          const wineCost = item.prezzo_vino || 0;
          const rowTotal = item.subtotale || 0;
          const wineSection = item.id_vino
            ? `
              <div class="cart-wine">
                <div class="cart-wine__title">Vino selezionato</div>
                <div class="cart-wine__row">
                  ${item.vino_url_immagine ? `<img class="cart-wine__img" src="${item.vino_url_immagine}" alt="${item.nome_vino}" />` : ""}
                  <div>
                    <div class="cart-wine__name">${item.nome_vino}</div>
                    <div class="cart-wine__price">${wineCost.toFixed(2)} €</div>
                  </div>
                </div>
                <button class="btn btn-ghost" data-wine-remove="${item.id_riga_carrello}">Rimuovi vino</button>
              </div>
            `
            : item.vino_consigliato_id
              ? `
                <div class="cart-wine">
                  <div class="cart-wine__title">Vino consigliato</div>
                  <div class="cart-wine__row">
                    ${item.vino_consigliato_url ? `<img class="cart-wine__img" src="${item.vino_consigliato_url}" alt="${item.vino_consigliato_nome}" />` : ""}
                    <div>
                      <div class="cart-wine__name">${item.vino_consigliato_nome}</div>
                      <div class="cart-wine__price">${(item.vino_consigliato_prezzo || 0).toFixed(2)} €</div>
                    </div>
                  </div>
                  <button class="btn btn-secondary" data-wine-add="${item.id_riga_carrello}" data-wine-id="${item.vino_consigliato_id}">Aggiungi vino</button>
                </div>
              `
              : `
                <div class="cart-wine">
                  <div class="cart-wine__title">Vino consigliato</div>
                  <div>Nessun vino disponibile</div>
                </div>
              `;

          return `
            <div class="cart-item">
              <img class="cart-item__img" src="${item.immagine_url || ""}" alt="${item.titolo}" />
              <div>
                <div><strong>${item.titolo}</strong></div>
                <div class="form-field" style="max-width:140px;">
                  <label class="form-label">Persone</label>
                  <input class="input" type="number" min="1" value="${item.numero_persone}" data-qty="${item.id_riga_carrello}" data-wine-current="${item.id_vino || ""}" />
                </div>
                ${wineSection}
              </div>
              <div>
                <div class="cart-breakdown">
                  <div>Ricetta: ${recipeTotal.toFixed(2)} €</div>
                  <div>Vino: ${wineCost.toFixed(2)} €</div>
                  <div class="cart-breakdown__total">Totale: ${rowTotal.toFixed(2)} €</div>
                </div>
                <button class="btn btn-ghost" data-remove="${item.id_riga_carrello}">Rimuovi</button>
              </div>
            </div>
          `;
        })
        .join("");
    }

    const recipeSum = items.reduce(
      (sum, item) => sum + (item.costo_per_persona || 0) * item.numero_persone,
      0
    );
    const wineSum = items.reduce(
      (sum, item) => sum + (item.prezzo_vino || 0),
      0
    );

    document.getElementById("summaryTotals").innerHTML = `
      <p>Totale ricette: <strong>${recipeSum.toFixed(2)} €</strong></p>
      <p>Totale vini: <strong>${wineSum.toFixed(2)} €</strong></p>
      <p>Totale complessivo: <strong>${(data.totale || 0).toFixed(2)} €</strong></p>
    `;

    cartList.querySelectorAll("[data-qty]").forEach((input) => {
      input.addEventListener("change", async () => {
        const value = parseInt(input.value, 10) || 1;
        const id = input.dataset.qty;
        const currentWine = input.dataset.wineCurrent ? parseInt(input.dataset.wineCurrent, 10) : null;
        await fetch(`${API_BASE}/cart/item/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ numero_persone: value, id_vino: currentWine }),
        });
        showToast("Quantità aggiornata", "success");
        renderCartView();
      });
    });

    cartList.querySelectorAll("[data-wine-add]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.wineAdd;
        const wineId = parseInt(btn.dataset.wineId, 10);
        await fetch(`${API_BASE}/cart/item/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ numero_persone: 1, id_vino: wineId }),
        });
        showToast("Vino aggiunto", "success");
        renderCartView();
      });
    });

    cartList.querySelectorAll("[data-wine-remove]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.wineRemove;
        await fetch(`${API_BASE}/cart/item/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ numero_persone: 1, id_vino: null }),
        });
        showToast("Vino rimosso", "success");
        renderCartView();
      });
    });

    cartList.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.remove;
        await fetch(`${API_BASE}/cart/item/${id}`, { method: "DELETE" });
        showToast("Riga rimossa", "success");
        renderCartView();
      });
    });

    document.getElementById("checkoutBtn").addEventListener("click", async () => {
      Router.navigate("checkout");
      await renderCheckoutView();
    });
  } catch (error) {
    cartList.innerHTML = "<p>Errore di connessione.</p>";
  }
}

async function renderCheckoutView() {
  if (!state.currentUser) {
    Router.navigate("account");
    return;
  }

  appRoot.innerHTML = `
    <section class="card">
      <h2>Checkout</h2>
      <div id="checkoutBody"></div>
      <button class="btn btn-primary" id="confirmCheckout">Conferma acquisto</button>
    </section>
  `;

  const body = document.getElementById("checkoutBody");
  renderCartSkeleton(body);

  try {
    const response = await fetch(`${API_BASE}/cart/${state.currentUser.id_utente}`);
    const data = await response.json();
    body.innerHTML = `
      <p>Totale: <strong>${(data.totale || 0).toFixed(2)} €</strong></p>
      <p>Indirizzo di consegna: Via Roma 1, Italia</p>
    `;
  } catch (error) {
    body.innerHTML = "<p>Errore nel caricamento.</p>";
  }

  document.getElementById("confirmCheckout").addEventListener("click", async () => {
    try {
      const response = await fetch(`${API_BASE}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_utente: state.currentUser.id_utente }),
      });
      if (!response.ok) {
        showToast("Carrello vuoto", "error");
        return;
      }
      const data = await response.json();
      showToast(`Acquisto confermato: ${data.totale.toFixed(2)} €`, "success");
      Router.navigate("cart");
    } catch (error) {
      showToast("Errore di connessione", "error");
    }
  });
}

loadUserFromStorage();
renderNavUser();
Router.init();

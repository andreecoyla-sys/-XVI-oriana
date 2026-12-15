const STORAGE_KEY = "oriana_invitados_demo";

function getSupabaseClient() {
  return window.orianaDb || window.supabaseClient || window.sb || null;
}

// Referencias de Login (Supabase Auth)
const loginGate = document.getElementById("loginGate");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const btnLoginSubmit = document.getElementById("btnLoginSubmit");
const btnLogout = document.getElementById("btnLogout");

// Referencias principales de la lista
const searchInput = document.getElementById("searchInput");
const guestListEl = document.getElementById("guestList");
const statTotalEl = document.getElementById("statTotal");
const statEnteredEl = document.getElementById("statEntered");
const statPendingEl = document.getElementById("statPending");
const btnAddDoor = document.getElementById("btnAddDoor");
const tabButtons = document.querySelectorAll(".tab-btn");

// Modales de formulario y eliminación
const guestFormModal = document.getElementById("guestFormModal");
const formModalTitle = document.getElementById("formModalTitle");
const formModalDesc = document.getElementById("formModalDesc");
const doorGuestForm = document.getElementById("doorGuestForm");
const doorGuestName = document.getElementById("doorGuestName");
const checkEnteredWrapper = document.getElementById("checkEnteredWrapper");
const doorGuestEntered = document.getElementById("doorGuestEntered");
const doorFormError = document.getElementById("doorFormError");
const btnSubmitFormModal = document.getElementById("btnSubmitFormModal");
const btnCloseFormModal = document.getElementById("btnCloseFormModal");
const btnCancelFormModal = document.getElementById("btnCancelFormModal");

const deleteModal = document.getElementById("deleteModal");
const deleteTargetName = document.getElementById("deleteTargetName");
const btnCloseDeleteModal = document.getElementById("btnCloseDeleteModal");
const btnCancelDelete = document.getElementById("btnCancelDelete");
const btnConfirmDelete = document.getElementById("btnConfirmDelete");

let currentFilter = "all";
let editingGuestId = null;
let deletingGuestId = null;
let guestsCache = [];
let realtimeChannel = null;
let listaIniciada = false;

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function getLocalGuests() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLocalGuests(guests) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(guests));
}

function formatCurrentTime() {
  return new Date().toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Normaliza registros de Supabase al formato visual de la lista
function mapDbRow(row) {
  const isEntered = row.estado_puerta === "ingreso" || Boolean(row.ingreso);
  return {
    id: String(row.id),
    nombre_completo: row.nombre_completo,
    nombre_normalizado: row.nombre_normalizado || normalizeText(row.nombre_completo),
    origen: row.origen || "invitacion",
    ingreso: isEntered,
    hora_ingreso: row.hora_ingreso || null
  };
}

async function fetchGuestsFromDb() {
  const db = getSupabaseClient();
  if (!db) {
    guestsCache = getLocalGuests().map(mapDbRow);
    renderList();
    return;
  }

  const { data, error } = await db
    .from(window.ORIANA_TABLE)
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error("Error cargando invitados de Supabase:", error);
    guestsCache = getLocalGuests().map(mapDbRow);
    renderList();
    return;
  }

  guestsCache = (data || []).map(mapDbRow);
  saveLocalGuests(guestsCache);
  renderList();
}

function subscribeRealtime() {
  const db = getSupabaseClient();
  if (!db || realtimeChannel) return;

  realtimeChannel = db
    .channel("invitados-oriana-puerta")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: window.ORIANA_TABLE },
      () => {
        fetchGuestsFromDb();
      }
    )
    .subscribe();
}

function updateStats(guests) {
  const total = guests.length;
  const entered = guests.filter((g) => g.ingreso).length;
  const pending = total - entered;

  statTotalEl.textContent = String(total);
  statEnteredEl.textContent = String(entered);
  statPendingEl.textContent = String(pending);
}

function renderList() {
  const guests = guestsCache;
  updateStats(guests);

  const termNorm = normalizeText(searchInput.value);

  const filtered = guests
    .filter((guest) => {
      const nameNorm = normalizeText(guest.nombre_completo);
      const matchesName = !termNorm || nameNorm.includes(termNorm);
      if (!matchesName) return false;
      if (currentFilter === "pending") return !guest.ingreso;
      if (currentFilter === "entered") return Boolean(guest.ingreso);
      return true;
    })
    .sort((a, b) =>
      normalizeText(a.nombre_completo).localeCompare(normalizeText(b.nombre_completo), "es")
    );

  if (filtered.length === 0) {
    guestListEl.innerHTML = `
      <div class="empty-state">
        ${guests.length === 0
          ? "Aún no hay invitados registrados. Confirma desde la invitación o usa <strong>+ Puerta</strong>."
          : "No se encontraron invitados con ese filtro."}
      </div>
    `;
    return;
  }

  guestListEl.innerHTML = filtered
    .map((guest) => {
      const isEntered = Boolean(guest.ingreso);
      const enteredClass = isEntered ? "entered" : "";
      const origenLabel = guest.origen === "puerta" ? " · Puerta" : "";
      const statusText = isEntered
        ? `✓ Ingresó${guest.hora_ingreso ? ` (${escapeHtml(guest.hora_ingreso)})` : ""}${origenLabel}`
        : `Pendiente de ingreso${origenLabel}`;

      const ingresoBtn = isEntered
        ? `<button type="button" class="btn-checkin is-done" data-action="toggle-ingreso" data-id="${escapeHtml(guest.id)}" title="Tocar para desmarcar">✓ Ingresó</button>`
        : `<button type="button" class="btn-checkin" data-action="toggle-ingreso" data-id="${escapeHtml(guest.id)}">Ingresó</button>`;

      return `
        <article class="guest-row ${enteredClass}">
          <div class="guest-info">
            <span class="guest-name">${escapeHtml(guest.nombre_completo)}</span>
            <span class="guest-meta">${statusText}</span>
          </div>
          <div class="guest-actions">
            ${ingresoBtn}
            <button type="button" class="btn-edit" data-action="edit" data-id="${escapeHtml(guest.id)}">Editar</button>
            <button type="button" class="btn-delete" data-action="delete" data-id="${escapeHtml(guest.id)}">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function showFormError(msg) {
  doorFormError.textContent = msg;
  doorFormError.classList.add("visible");
}

function clearFormError() {
  doorFormError.textContent = "";
  doorFormError.classList.remove("visible");
}

function openAddModal() {
  editingGuestId = null;
  clearFormError();
  formModalTitle.textContent = "Registrar en puerta";
  formModalDesc.textContent = "Ingresa el nombre y apellido completo del invitado.";
  doorGuestName.value = "";
  doorGuestEntered.checked = false;
  checkEnteredWrapper.style.display = "flex";
  btnSubmitFormModal.textContent = "REGISTRAR";
  guestFormModal.classList.add("open");
  doorGuestName.focus();
}

function openEditModal(guest) {
  editingGuestId = guest.id;
  clearFormError();
  formModalTitle.textContent = "Editar invitado";
  formModalDesc.textContent = "Corrige el nombre o apellido del invitado.";
  doorGuestName.value = guest.nombre_completo;
  checkEnteredWrapper.style.display = "none";
  btnSubmitFormModal.textContent = "GUARDAR CAMBIOS";
  guestFormModal.classList.add("open");
  doorGuestName.focus();
}

function closeFormModal() {
  guestFormModal.classList.remove("open");
  editingGuestId = null;
  clearFormError();
}

function openDeleteModal(guest) {
  deletingGuestId = guest.id;
  deleteTargetName.textContent = guest.nombre_completo;
  deleteModal.classList.add("open");
}

function closeDeleteModal() {
  deleteModal.classList.remove("open");
  deletingGuestId = null;
}

btnAddDoor.addEventListener("click", openAddModal);
btnCloseFormModal.addEventListener("click", closeFormModal);
btnCancelFormModal.addEventListener("click", closeFormModal);
guestFormModal.addEventListener("click", (e) => {
  if (e.target === guestFormModal) closeFormModal();
});

btnCloseDeleteModal.addEventListener("click", closeDeleteModal);
btnCancelDelete.addEventListener("click", closeDeleteModal);
deleteModal.addEventListener("click", (e) => {
  if (e.target === deleteModal) closeDeleteModal();
});

doorGuestForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearFormError();

  const nombre = doorGuestName.value.replace(/\s+/g, " ").trim();
  if (nombre.length < 3) {
    showFormError("Escribe el nombre y apellido completos (mínimo 3 caracteres).");
    return;
  }

  const nombreNorm = normalizeText(nombre);
  const originalText = btnSubmitFormModal.textContent;
  btnSubmitFormModal.disabled = true;
  btnSubmitFormModal.textContent = "GUARDANDO...";

  const db = getSupabaseClient();

  try {
    // MODO EDICIÓN
    if (editingGuestId !== null) {
      const duplicado = guestsCache.some(
        (g) => g.id !== editingGuestId && normalizeText(g.nombre_completo) === nombreNorm
      );
      if (duplicado) {
        showFormError("Ya existe otro invitado con ese nombre en la lista.");
        return;
      }

      if (db) {
        const { error } = await db
          .from(window.ORIANA_TABLE)
          .update({
            nombre_completo: nombre,
            nombre_normalizado: nombreNorm
          })
          .eq("id", editingGuestId);

        if (error) throw error;
        await fetchGuestsFromDb();
      } else {
        const idx = guestsCache.findIndex((g) => g.id === editingGuestId);
        if (idx !== -1) guestsCache[idx].nombre_completo = nombre;
        saveLocalGuests(guestsCache);
        renderList();
      }

      closeFormModal();
      return;
    }

    // MODO REGISTRO NUEVO EN PUERTA
    const duplicado = guestsCache.some(
      (g) => normalizeText(g.nombre_completo) === nombreNorm
    );
    if (duplicado) {
      showFormError(`"${nombre}" ya está registrado en la lista.`);
      return;
    }

    const marcoIngreso = doorGuestEntered.checked;
    const estadoPuerta = marcoIngreso ? "ingreso" : "confirmado";

    if (db) {
      const { error } = await db
        .from(window.ORIANA_TABLE)
        .insert([
          {
            nombre_completo: nombre,
            nombre_normalizado: nombreNorm,
            origen: "puerta",
            estado_puerta: estadoPuerta
          }
        ]);

      if (error) {
        if (error.code === "23505") {
          showFormError(`"${nombre}" ya está registrado en la lista.`);
          return;
        }
        throw error;
      }

      await fetchGuestsFromDb();
    } else {
      guestsCache.unshift({
        id: String(Date.now()),
        nombre_completo: nombre,
        nombre_normalizado: nombreNorm,
        origen: "puerta",
        ingreso: marcoIngreso,
        hora_ingreso: marcoIngreso ? formatCurrentTime() : null
      });
      saveLocalGuests(guestsCache);
      renderList();
    }

    closeFormModal();
  } catch (err) {
    console.error("Error guardando invitado:", err);
    showFormError("No se pudo guardar en Supabase. Revisa tu conexión o permisos.");
  } finally {
    btnSubmitFormModal.disabled = false;
    btnSubmitFormModal.textContent = originalText;
  }
});

btnConfirmDelete.addEventListener("click", async () => {
  if (deletingGuestId === null) return;
  const targetId = deletingGuestId;
  btnConfirmDelete.disabled = true;
  const db = getSupabaseClient();

  try {
    if (db) {
      const { error } = await db
        .from(window.ORIANA_TABLE)
        .delete()
        .eq("id", targetId);

      if (error) throw error;
      await fetchGuestsFromDb();
    } else {
      guestsCache = guestsCache.filter((g) => g.id !== targetId);
      saveLocalGuests(guestsCache);
      renderList();
    }
    closeDeleteModal();
  } catch (err) {
    console.error("Error eliminando invitado:", err);
    alert("No se pudo eliminar el invitado. Verifica tus permisos en Supabase.");
  } finally {
    btnConfirmDelete.disabled = false;
  }
});

guestListEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const id = String(btn.dataset.id);
  const action = btn.dataset.action;
  const guest = guestsCache.find((g) => g.id === id);
  if (!guest) return;

  const db = getSupabaseClient();

  if (action === "toggle-ingreso") {
    const nextIngreso = !guest.ingreso;
    const nextEstado = nextIngreso ? "ingreso" : "confirmado";

    if (db) {
      const { error } = await db
        .from(window.ORIANA_TABLE)
        .update({ estado_puerta: nextEstado })
        .eq("id", id);

      if (error) {
        console.error("Error actualizando ingreso:", error);
        return;
      }
      await fetchGuestsFromDb();
    } else {
      guest.ingreso = nextIngreso;
      guest.hora_ingreso = nextIngreso ? formatCurrentTime() : null;
      saveLocalGuests(guestsCache);
      renderList();
    }
  } else if (action === "edit") {
    openEditModal(guest);
  } else if (action === "delete") {
    openDeleteModal(guest);
  }
});

searchInput.addEventListener("input", renderList);

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderList();
  });
});

// =========================================================
// AUTENTICACIÓN CON SUPABASE AUTH PARA CONTROL EN PUERTA
// =========================================================
async function checkAuthAndInit() {
  const db = getSupabaseClient();
  if (!db) {
    if (loginGate) loginGate.classList.add("hidden");
    await fetchGuestsFromDb();
    return;
  }

  const { data: { session } } = await db.auth.getSession();

  if (session) {
    if (loginGate) loginGate.classList.add("hidden");
    if (btnLogout) btnLogout.style.display = "inline-block";

    if (!listaIniciada) {
      listaIniciada = true;
      await fetchGuestsFromDb();
      subscribeRealtime();
    }
  } else {
    if (loginGate) loginGate.classList.remove("hidden");
    if (btnLogout) btnLogout.style.display = "none";
  }
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.style.display = "none";
    btnLoginSubmit.disabled = true;
    btnLoginSubmit.textContent = "VERIFICANDO...";

    const db = getSupabaseClient();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    btnLoginSubmit.disabled = false;
    btnLoginSubmit.textContent = "INGRESAR A LA LISTA";

    if (error) {
      loginError.textContent = "Correo o contraseña incorrectos.";
      loginError.style.display = "block";
      return;
    }

    await checkAuthAndInit();
  });
}

if (btnLogout) {
  btnLogout.addEventListener("click", async () => {
    btnLogout.disabled = true;
    btnLogout.textContent = "Saliendo...";
    try {
      const db = getSupabaseClient();
      if (db && db.auth) {
        await db.auth.signOut();
      }
      // Limpia cualquier token de sesión de Supabase en localStorage por seguridad
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith("sb-") && key.endsWith("-auth-token")) {
          localStorage.removeItem(key);
        }
      });
    } catch (err) {
      console.error("Error cerrando sesión:", err);
    } finally {
      window.location.replace("./lista.html");
    }
  });
}

checkAuthAndInit();
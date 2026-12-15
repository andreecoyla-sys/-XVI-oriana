const STORAGE_KEY = "oriana_invitados_demo";

const searchInput = document.getElementById("searchInput");
const guestListEl = document.getElementById("guestList");
const statTotalEl = document.getElementById("statTotal");
const statEnteredEl = document.getElementById("statEntered");
const statPendingEl = document.getElementById("statPending");
const btnAddDoor = document.getElementById("btnAddDoor");
const tabButtons = document.querySelectorAll(".tab-btn");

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

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function getGuests() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveGuests(guests) {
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

function updateStats(guests) {
  const total = guests.length;
  const entered = guests.filter((g) => g.ingreso).length;
  const pending = total - entered;

  statTotalEl.textContent = String(total);
  statEnteredEl.textContent = String(entered);
  statPendingEl.textContent = String(pending);
}

function renderList() {
  const guests = getGuests();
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
      const statusText = isEntered
        ? `✓ Ingresó (${guest.hora_ingreso || "registrado"})`
        : "Pendiente de ingreso";

      const ingresoBtn = isEntered
        ? `<button type="button" class="btn-checkin is-done" data-action="toggle-ingreso" data-id="${guest.id}" title="Tocar para desmarcar">✓ Ingresó</button>`
        : `<button type="button" class="btn-checkin" data-action="toggle-ingreso" data-id="${guest.id}">Ingresó</button>`;

      return `
        <article class="guest-row ${enteredClass}">
          <div class="guest-info">
            <span class="guest-name">${escapeHtml(guest.nombre_completo)}</span>
            <span class="guest-meta">${statusText}</span>
          </div>
          <div class="guest-actions">
            ${ingresoBtn}
            <button type="button" class="btn-edit" data-action="edit" data-id="${guest.id}">Editar</button>
            <button type="button" class="btn-delete" data-action="delete" data-id="${guest.id}">Eliminar</button>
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

doorGuestForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearFormError();

  const nombre = doorGuestName.value.replace(/\s+/g, " ").trim();
  if (nombre.length < 3) {
    showFormError("Escribe el nombre y apellido completos (mínimo 3 caracteres).");
    return;
  }

  const nombreNorm = normalizeText(nombre);
  const guests = getGuests();

  if (editingGuestId !== null) {
    const idx = guests.findIndex((g) => g.id === editingGuestId);
    if (idx === -1) {
      closeFormModal();
      return;
    }

    const duplicado = guests.some(
      (g, i) => i !== idx && normalizeText(g.nombre_completo) === nombreNorm
    );
    if (duplicado) {
      showFormError("Ya existe otro invitado con ese nombre en la lista.");
      return;
    }

    guests[idx].nombre_completo = nombre;
    saveGuests(guests);
    closeFormModal();
    renderList();
    return;
  }

  const duplicado = guests.some(
    (g) => normalizeText(g.nombre_completo) === nombreNorm
  );
  if (duplicado) {
    showFormError(`"${nombre}" ya está registrado en la lista.`);
    return;
  }

  const marcoIngreso = doorGuestEntered.checked;
  guests.push({
    id: Date.now(),
    nombre_completo: nombre,
    ingreso: marcoIngreso,
    hora_ingreso: marcoIngreso ? formatCurrentTime() : null
  });

  saveGuests(guests);
  closeFormModal();
  renderList();
});

btnConfirmDelete.addEventListener("click", () => {
  if (deletingGuestId === null) return;
  const guests = getGuests().filter((g) => g.id !== deletingGuestId);
  saveGuests(guests);
  closeDeleteModal();
  renderList();
});

guestListEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;
  const guests = getGuests();
  const idx = guests.findIndex((g) => g.id === id);
  if (idx === -1) return;

  if (action === "toggle-ingreso") {
    if (!guests[idx].ingreso) {
      guests[idx].ingreso = true;
      guests[idx].hora_ingreso = formatCurrentTime();
    } else {
      guests[idx].ingreso = false;
      guests[idx].hora_ingreso = null;
    }
    saveGuests(guests);
    renderList();
  } else if (action === "edit") {
    openEditModal(guests[idx]);
  } else if (action === "delete") {
    openDeleteModal(guests[idx]);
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

window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY) renderList();
});

renderList();
const EVENT_DATA = {
  lugar: "Marbella bungalows Mejia",
  mapsUrl: "https://maps.app.goo.gl/WbkRQ1frBEGucXYg7",
  fecha: "12 de enero",
  hora: "2:00 PM",
  targetIso: "2027-01-12T14:00:00-05:00"
};

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const txtLugar = document.getElementById("txtLugar");
const txtFecha = document.getElementById("txtFecha");
const txtHora = document.getElementById("txtHora");
if (txtLugar) txtLugar.textContent = EVENT_DATA.lugar;
if (txtFecha) txtFecha.textContent = EVENT_DATA.fecha;
if (txtHora) txtHora.textContent = EVENT_DATA.hora;

const mapsLink = document.getElementById("btnMaps");
if (mapsLink) mapsLink.href = EVENT_DATA.mapsUrl;

// Cuenta regresiva dentro del formulario modal
const countdownMessage = document.getElementById("countdownMessage");
const cdDays = document.getElementById("cdDays");
const cdHours = document.getElementById("cdHours");
const cdMins = document.getElementById("cdMins");
const cdSecs = document.getElementById("cdSecs");
let countdownInterval = null;

function padTwo(num) {
  return String(Math.max(0, num)).padStart(2, "0");
}

function updateCountdown() {
  const targetTime = new Date(EVENT_DATA.targetIso).getTime();
  if (Number.isNaN(targetTime)) return;

  const diff = targetTime - Date.now();

  if (diff <= 0) {
    if (cdDays) cdDays.textContent = "00";
    if (cdHours) cdHours.textContent = "00";
    if (cdMins) cdMins.textContent = "00";
    if (cdSecs) cdSecs.textContent = "00";
    if (countdownMessage) {
      countdownMessage.textContent = "¡Hoy es el Pool Party de Oriana Carpio!";
    }
    clearInterval(countdownInterval);
    return;
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (cdDays) cdDays.textContent = String(days);
  if (cdHours) cdHours.textContent = padTwo(hours);
  if (cdMins) cdMins.textContent = padTwo(mins);
  if (cdSecs) cdSecs.textContent = padTwo(secs);
}

updateCountdown();
countdownInterval = setInterval(updateCountdown, 1000);

// Música de fondo (./tema-oriana.mp3)
const bgMusic = document.getElementById("bgMusic");
const btnToggleMusic = document.getElementById("btnToggleMusic");
let musicPlaying = false;

function updateMusicButton() {
  if (!btnToggleMusic) return;
  btnToggleMusic.textContent = musicPlaying ? "🔊 Música" : "🔇 Pausada";
}

async function playInvitationMusic() {
  if (!bgMusic) return;
  try {
    bgMusic.volume = 0.7;
    await bgMusic.play();
    musicPlaying = true;
    updateMusicButton();
  } catch (err) {
    musicPlaying = false;
    updateMusicButton();
  }
}

if (btnToggleMusic && bgMusic) {
  btnToggleMusic.addEventListener("click", async () => {
    if (bgMusic.paused) {
      await playInvitationMusic();
    } else {
      bgMusic.pause();
      musicPlaying = false;
      updateMusicButton();
    }
  });
}

// Transición secuencial del sobre (~2.35s)
const envelopeStage = document.getElementById("envelopeStage");
const envelopeScene = document.getElementById("envelopeScene");
const btnOpenEnvelope = document.getElementById("btnOpenEnvelope");
const invitationStage = document.getElementById("invitationStage");
const btnReplayEnvelope = document.getElementById("btnReplayEnvelope");

let isOpening = false;
let fadeTimer = null;

function openEnvelopeSequence() {
  if (isOpening) return;
  isOpening = true;

  playInvitationMusic();
  if (envelopeScene) envelopeScene.classList.add("opening");
  if (invitationStage) invitationStage.classList.add("revealed");

  fadeTimer = setTimeout(() => {
    if (envelopeStage) envelopeStage.classList.add("fade-out");
  }, 1600);
}

function resetEnvelopeSequence() {
  clearTimeout(fadeTimer);
  isOpening = false;
  if (envelopeStage) envelopeStage.classList.remove("fade-out");
  if (invitationStage) invitationStage.classList.remove("revealed");
  if (envelopeScene) envelopeScene.classList.remove("opening");
}

if (btnOpenEnvelope) {
  btnOpenEnvelope.addEventListener("click", (e) => {
    e.stopPropagation();
    openEnvelopeSequence();
  });
}

if (envelopeScene) {
  envelopeScene.addEventListener("click", openEnvelopeSequence);
  envelopeScene.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openEnvelopeSequence();
    }
  });
}

if (btnReplayEnvelope) {
  btnReplayEnvelope.addEventListener("click", resetEnvelopeSequence);
}

// Modal RSVP y ventana emergente de confirmación
const modal = document.getElementById("rsvpModal");
const btnOpenRsvp = document.getElementById("btnOpenRsvp");
const btnCloseRsvp = document.getElementById("btnCloseRsvp");
const form = document.getElementById("rsvpForm");

const popupModal = document.getElementById("confirmPopupModal");
const popupCard = document.getElementById("confirmPopupCard");
const popupBadge = document.getElementById("popupBadge");
const popupHeading = document.getElementById("popupHeading");
const popupGuestName = document.getElementById("popupGuestName");
const popupMainMessage = document.getElementById("popupMainMessage");
const btnClosePopup = document.getElementById("btnClosePopup");
const btnAcceptPopup = document.getElementById("btnAcceptPopup");

if (btnOpenRsvp && modal) {
  btnOpenRsvp.addEventListener("click", () => {
    modal.classList.add("open");
    const guestInput = document.getElementById("guestName");
    if (guestInput) guestInput.focus();
  });
}

if (btnCloseRsvp && modal) {
  btnCloseRsvp.addEventListener("click", () => modal.classList.remove("open"));
}

if (modal) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });
}

function openConfirmationPopup(nombre, yaEstabaRegistrado) {
  if (!popupModal || !popupCard) return;

  if (popupGuestName) popupGuestName.textContent = nombre;
  popupCard.classList.remove("is-registered", "is-existing");

  if (yaEstabaRegistrado) {
    popupCard.classList.add("is-existing");
    if (popupBadge) popupBadge.textContent = "★ YA ESTÁS EN LA LISTA";
    if (popupHeading) popupHeading.textContent = "¡Ya figurabas registrado!";
    if (popupMainMessage) {
      popupMainMessage.textContent = `¡${nombre}, ya estás en la lista de Oriana Carpio!`;
    }
  } else {
    popupCard.classList.add("is-registered");
    if (popupBadge) popupBadge.textContent = "✓ ASISTENCIA CONFIRMADA";
    if (popupHeading) popupHeading.textContent = "¡Te registraste!";
    if (popupMainMessage) {
      popupMainMessage.textContent = `¡Listo, ${nombre}! Tu asistencia quedó registrada en la lista de Oriana Carpio.`;
    }
  }

  if (modal) modal.classList.remove("open");
  popupModal.classList.add("open");
}

function closeConfirmationPopup() {
  if (!popupModal) return;
  popupModal.classList.remove("open");
}

if (btnClosePopup) btnClosePopup.addEventListener("click", closeConfirmationPopup);
if (btnAcceptPopup) btnAcceptPopup.addEventListener("click", closeConfirmationPopup);
if (popupModal) {
  popupModal.addEventListener("click", (e) => {
    if (e.target === popupModal) closeConfirmationPopup();
  });
}

if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const guestInput = document.getElementById("guestName");
    const nombre = guestInput ? guestInput.value.replace(/\s+/g, " ").trim() : "";

    if (nombre.length < 3) {
      alert("Escribe tu nombre y apellido completos.");
      return;
    }

    const nombreNorm = normalizeText(nombre);
    const invitados = JSON.parse(localStorage.getItem("oriana_invitados_demo") || "[]");
    const existente = invitados.find(
      (g) => normalizeText(g.nombre_completo) === nombreNorm
    );

    if (existente) {
      form.reset();
      openConfirmationPopup(existente.nombre_completo, true);
    } else {
      invitados.push({
        id: Date.now(),
        nombre_completo: nombre,
        ingreso: false,
        hora_ingreso: null
      });
      localStorage.setItem("oriana_invitados_demo", JSON.stringify(invitados));
      form.reset();
      openConfirmationPopup(nombre, false);
    }
  });
}
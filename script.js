const EVENT_DATA = {
  lugar: "Marbella bungalows Mejia",
  mapsUrl: "https://maps.app.goo.gl/WbkRQ1frBEGucXYg7",
  fecha: "12 de enero",
  hora: "2:00 PM - 8:30 PM",
  targetIso: "2027-01-12T14:00:00-05:00"
};

const STORAGE_KEY = "oriana16_rsvp_list_v1";

// Datos del evento y enlace a Google Maps
document.getElementById("txtLugar").textContent = EVENT_DATA.lugar;
document.getElementById("txtFecha").textContent = EVENT_DATA.fecha;
document.getElementById("txtHora").textContent = EVENT_DATA.hora;
document.getElementById("btnMaps").href = EVENT_DATA.mapsUrl;

// Referencias de sobre y música
const envelopeStage = document.getElementById("envelopeStage");
const envelopeScene = document.getElementById("envelopeScene");
const btnOpenEnvelope = document.getElementById("btnOpenEnvelope");
const invitationStage = document.getElementById("invitationStage");
const btnReplayEnvelope = document.getElementById("btnReplayEnvelope");
const btnToggleMusic = document.getElementById("btnToggleMusic");
const bgMusic = document.getElementById("bgMusic");

let envelopeOpened = false;
let musicPlaying = false;

function updateMusicButton() {
  btnToggleMusic.textContent = musicPlaying ? "🔊 Música" : "🔇 Activar música";
}

function playMusic() {
  if (!bgMusic) return;
  bgMusic.volume = 0.65;
  bgMusic.play().then(() => {
    musicPlaying = true;
    updateMusicButton();
  }).catch(() => {
    musicPlaying = false;
    updateMusicButton();
  });
}

function toggleMusic() {
  if (!bgMusic) return;
  if (musicPlaying) {
    bgMusic.pause();
    musicPlaying = false;
    updateMusicButton();
  } else {
    playMusic();
  }
}

function openEnvelope() {
  if (envelopeOpened) return;
  envelopeOpened = true;
  playMusic();
  envelopeScene.classList.add("opening");
  invitationStage.classList.add("revealed");

  setTimeout(() => {
    envelopeStage.classList.add("fade-out");
  }, 1550);
}

function replayEnvelope() {
  envelopeOpened = false;
  envelopeStage.classList.remove("fade-out");
  envelopeScene.classList.remove("opening");
  invitationStage.classList.remove("revealed");
}

btnOpenEnvelope.addEventListener("click", (e) => {
  e.stopPropagation();
  openEnvelope();
});

envelopeScene.addEventListener("click", openEnvelope);
envelopeScene.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    openEnvelope();
  }
});

btnReplayEnvelope.addEventListener("click", replayEnvelope);
btnToggleMusic.addEventListener("click", toggleMusic);

// Cuenta regresiva en tiempo real
const cdDays = document.getElementById("cdDays");
const cdHours = document.getElementById("cdHours");
const cdMins = document.getElementById("cdMins");
const cdSecs = document.getElementById("cdSecs");
const countdownGrid = document.getElementById("countdownGrid");
const countdownMessage = document.getElementById("countdownMessage");

function pad2(num) {
  return String(num).padStart(2, "0");
}

function updateCountdown() {
  const targetTime = new Date(EVENT_DATA.targetIso).getTime();
  const now = Date.now();
  const diff = targetTime - now;

  if (diff <= 0) {
    countdownGrid.style.display = "none";
    countdownMessage.textContent = "¡Hoy es el Pool Party de Oriana Carpio! Te esperamos desde las 2:00 PM.";
    return;
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  cdDays.textContent = pad2(days);
  cdHours.textContent = pad2(hours);
  cdMins.textContent = pad2(mins);
  cdSecs.textContent = pad2(secs);
}

updateCountdown();
setInterval(updateCountdown, 1000);

// Modal RSVP + Registro individual en Supabase (con respaldo local)
const rsvpModal = document.getElementById("rsvpModal");
const btnOpenRsvp = document.getElementById("btnOpenRsvp");
const btnCloseRsvp = document.getElementById("btnCloseRsvp");
const rsvpForm = document.getElementById("rsvpForm");
const guestNameInput = document.getElementById("guestName");
const rsvpStatus = document.getElementById("rsvpStatus");

// Ventana emergente de confirmación
const confirmPopupModal = document.getElementById("confirmPopupModal");
const confirmPopupCard = document.getElementById("confirmPopupCard");
const btnClosePopup = document.getElementById("btnClosePopup");
const btnAcceptPopup = document.getElementById("btnAcceptPopup");
const popupBadge = document.getElementById("popupBadge");
const popupHeading = document.getElementById("popupHeading");
const popupGuestName = document.getElementById("popupGuestName");
const popupMainMessage = document.getElementById("popupMainMessage");

function normalizeName(text) {
  return text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function getLocalGuests() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLocalGuest(entry) {
  const guests = getLocalGuests();
  const exists = guests.some((g) => g.normalizedName === entry.normalizedName);
  if (!exists) {
    guests.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guests));
  }
}

function showConfirmPopup({ type, guestName }) {
  confirmPopupCard.classList.remove("is-registered", "is-existing");

  if (type === "existing") {
    confirmPopupCard.classList.add("is-existing");
    popupBadge.textContent = "⚠ YA ESTABAS REGISTRADO/A";
    popupHeading.textContent = "¡Ya tienes tu lugar!";
    popupGuestName.textContent = guestName;
    popupMainMessage.textContent =
      "Este nombre ya se encuentra registrado en la lista de invitados. No necesitas volver a registrarte.";
  } else {
    confirmPopupCard.classList.add("is-registered");
    popupBadge.textContent = "✓ REGISTRO EXITOSO";
    popupHeading.textContent = "¡Te registraste!";
    popupGuestName.textContent = guestName;
    popupMainMessage.textContent =
      "Tu asistencia quedó confirmada en la lista oficial del Pool Party de Oriana Carpio.";
  }

  rsvpModal.classList.remove("open");
  confirmPopupModal.classList.add("open");
}

function closeConfirmPopup() {
  confirmPopupModal.classList.remove("open");
}

btnOpenRsvp.addEventListener("click", () => {
  rsvpStatus.style.display = "none";
  rsvpModal.classList.add("open");
  guestNameInput.focus();
});

btnCloseRsvp.addEventListener("click", () => {
  rsvpModal.classList.remove("open");
});

rsvpModal.addEventListener("click", (e) => {
  if (e.target === rsvpModal) {
    rsvpModal.classList.remove("open");
  }
});

btnClosePopup.addEventListener("click", closeConfirmPopup);
btnAcceptPopup.addEventListener("click", closeConfirmPopup);
confirmPopupModal.addEventListener("click", (e) => {
  if (e.target === confirmPopupModal) {
    closeConfirmPopup();
  }
});

rsvpForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const rawName = guestNameInput.value.trim().replace(/\s+/g, " ");
  if (rawName.length < 3) return;

  const normalized = normalizeName(rawName);
  const submitBtn = rsvpForm.querySelector(".btn-save");
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = "GUARDANDO...";

  try {
    if (window.orianaDb) {
      const { data: existingRows, error: checkError } = await window.orianaDb
        .from(window.ORIANA_TABLE)
        .select("id, nombre_completo")
        .eq("nombre_normalizado", normalized)
        .limit(1);

      if (checkError) throw checkError;

      if (existingRows && existingRows.length > 0) {
        saveLocalGuest({
          name: existingRows[0].nombre_completo,
          normalizedName: normalized,
          confirmedAt: new Date().toISOString()
        });
        showConfirmPopup({
          type: "existing",
          guestName: existingRows[0].nombre_completo
        });
        rsvpForm.reset();
        return;
      }

      const { error: insertError } = await window.orianaDb
        .from(window.ORIANA_TABLE)
        .insert([
          {
            nombre_completo: rawName,
            nombre_normalizado: normalized,
            origen: "invitacion",
            estado_puerta: "confirmado"
          }
        ]);

      if (insertError) {
        if (insertError.code === "23505") {
          showConfirmPopup({
            type: "existing",
            guestName: rawName
          });
          rsvpForm.reset();
          return;
        }
        throw insertError;
      }

      saveLocalGuest({
        name: rawName,
        normalizedName: normalized,
        confirmedAt: new Date().toISOString()
      });

      showConfirmPopup({
        type: "registered",
        guestName: rawName
      });
      rsvpForm.reset();
    } else {
      // Respaldo local si Supabase aún no está cargado
      const localGuests = getLocalGuests();
      const found = localGuests.find((g) => g.normalizedName === normalized);
      if (found) {
        showConfirmPopup({ type: "existing", guestName: found.name });
      } else {
        saveLocalGuest({
          name: rawName,
          normalizedName: normalized,
          confirmedAt: new Date().toISOString()
        });
        showConfirmPopup({ type: "registered", guestName: rawName });
      }
      rsvpForm.reset();
    }
  } catch (err) {
    console.error("Error guardando invitado:", err);
    alert("Hubo un problema al conectar con la lista. Verifica tu conexión e intenta de nuevo.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
});
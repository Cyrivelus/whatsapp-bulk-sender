const API = "http://localhost:3000/api";

const statusBar = document.getElementById("statusBar");
const qrContainer = document.getElementById("qrContainer");
const qrImage = document.getElementById("qrImage");
const numbersInput = document.getElementById("numbersInput");
const messageInput = document.getElementById("messageInput");
const numbersCounter = document.getElementById("numbersCounter");
const charCounter = document.getElementById("charCounter");
const sendBtn = document.getElementById("sendBtn");
const progressCard = document.getElementById("progressCard");
const progressBar = document.getElementById("progressBar");
const statSent = document.getElementById("statSent");
const statFailed = document.getElementById("statFailed");
const statTotal = document.getElementById("statTotal");
const progressMessage = document.getElementById("progressMessage");

let isConnected = false;
let pollInterval = null;

// Compteurs en temps reel
numbersInput.addEventListener("input", () => {
  const lines = numbersInput.value
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  numbersCounter.textContent = `${lines.length} numero(s)`;
  updateSendBtn();
});

messageInput.addEventListener("input", () => {
  charCounter.textContent = `${messageInput.value.length} caractere(s)`;
  updateSendBtn();
});

function updateSendBtn() {
  const hasNumbers = numbersInput.value.trim().length > 0;
  const hasMessage = messageInput.value.trim().length > 0;
  sendBtn.disabled = !(isConnected && hasNumbers && hasMessage);
}

// Verification connexion WhatsApp
async function checkConnection() {
  try {
    const res = await fetch(`${API}/qr`);
    const data = await res.json();

    if (data.status === "connected") {
      statusBar.className = "status-bar status-connected";
      statusBar.textContent = "WhatsApp connecte et pret";
      qrContainer.style.display = "none";
      isConnected = true;
    } else if (data.status === "qr") {
      statusBar.className = "status-bar status-loading";
      statusBar.textContent = "Scannez le QR code avec votre telephone";
      qrImage.src = data.qrCode;
      qrContainer.style.display = "block";
      isConnected = false;
    } else {
      statusBar.className = "status-bar status-loading";
      statusBar.textContent = "Initialisation WhatsApp...";
      isConnected = false;
    }
  } catch {
    statusBar.className = "status-bar status-error";
    statusBar.textContent =
      "Serveur non accessible - demarrez backend/server.js";
    isConnected = false;
  }
  updateSendBtn();
}

// Polling de la progression
function startProgressPolling(total) {
  progressCard.style.display = "block";
  statTotal.textContent = total;
  progressMessage.textContent = "Envoi en cours, veuillez patienter...";

  pollInterval = setInterval(async () => {
    try {
      const res = await fetch(`${API}/status`);
      const data = await res.json();
      const p = data.progress;

      const done = p.sent + p.failed;
      const percent = total > 0 ? Math.round((done / total) * 100) : 0;

      progressBar.style.width = percent + "%";
      statSent.textContent = p.sent;
      statFailed.textContent = p.failed;

      if (done >= total) {
        clearInterval(pollInterval);
        progressMessage.textContent = `Termine ! ${p.sent} message(s) envoye(s), ${p.failed} echec(s).`;
        sendBtn.disabled = false;
        sendBtn.textContent = "Envoyer";
        updateSendBtn();
      }
    } catch {
      // Silencieux - l'envoi continue cote serveur
    }
  }, 2000);
}

// Envoi
sendBtn.addEventListener("click", async () => {
  const lines = numbersInput.value
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const message = messageInput.value.trim();

  if (lines.length === 0 || !message) return;

  if (!confirm(`Envoyer ce message a ${lines.length} numero(s) ?`)) return;

  sendBtn.disabled = true;
  sendBtn.textContent = "Envoi en cours...";

  try {
    const res = await fetch(`${API}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ numbers: lines, message }),
    });
    const data = await res.json();

    if (!res.ok) {
      alert("Erreur : " + (data.error || "Erreur inconnue"));
      sendBtn.disabled = false;
      sendBtn.textContent = "Envoyer";
      updateSendBtn();
      return;
    }

    startProgressPolling(lines.length);
  } catch {
    alert("Impossible de contacter le serveur.");
    sendBtn.disabled = false;
    sendBtn.textContent = "Envoyer";
    updateSendBtn();
  }
});

// Demarrage
checkConnection();
setInterval(checkConnection, 5000); // Verification toutes les 5s

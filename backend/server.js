require("dotenv").config();
const express = require("express");
const cors = require("cors");
const qrcode = require("qrcode");
const readline = require("readline");
const crypto = require("crypto");
const { Client, LocalAuth } = require("whatsapp-web.js");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Etat global du client WhatsApp
let whatsappReady = false;
let qrCodeData = null;
let sendProgress = { total: 0, sent: 0, failed: 0, errors: [] };

// ============================================================================
// SYSTEME DE LICENCE DYNAMIQUE (Toutes les 3 semaines)
// ============================================================================

function genererMotDePasseDuMoment() {
  const date = new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // De 1 à 12

  // On cree une tranche de 3 semaines (environ 21 jours)
  const tranche = Math.floor(date.getDate() / 21);

  // Cle secrete du developpeur
  const secretDeveloperKey = "CyrilleSteve@CyberSecu2026";

  // Generation de l'empreinte unique
  const chaineUnique = `${year}-${month}-${tranche}-${secretDeveloperKey}`;

  // Retourne un code court de 6 caracteres
  return crypto
    .createHash("md5")
    .update(chaineUnique)
    .digest("hex")
    .substring(0, 6);
}

const passRequis = genererMotDePasseDuMoment();
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function verifierLicence() {
  console.log("==================================================");
  console.log("WHATSAPP BULK SENDER - SYSTEME DE SECURITE");
  console.log("==================================================");

  // LIGNE ACTIVEE : Le mot de passe s'affiche ici pour que tu puisses le donner au client
  // console.log(`CODE DE DEBLOCAGE ACTUEL : ${passRequis}`);
  console.log("==================================================");

  rl.question(
    "Veuillez entrer le mot de passe de licence pour cette periode : ",
    (reponse) => {
      if (reponse.trim() === passRequis) {
        console.log("\nLicence valide ! Lancement des services...\n");
        rl.close();
        demarrerApplication();
      } else {
        console.log(
          "\nMot de passe incorrect ou licence expiree. Acces refuse.",
        );
        process.exit(0);
      }
    },
  );
}

// ============================================================================
// FONCTION PRINCIPALE : LANCEMENT DE L'APPLICATION
// ============================================================================

function demarrerApplication() {
  const client = new Client({
    authStrategy: new LocalAuth({
      clientId: "bulk-sender",
      dataPath: "./.wwebjs_auth",
    }),
    authTimeoutMs: 60000,
    puppeteer: {
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-accelerated-2d-canvas",
        "--no-first-run",
        "--no-zygote",
        "--single-process",
        "--disable-gpu",
      ],
    },
  });

  client.on("qr", async (qr) => {
    console.log("QR Code genere - scannez avec WhatsApp");
    qrCodeData = await qrcode.toDataURL(qr);
    whatsappReady = false;
  });

  client.on("ready", () => {
    console.log("WhatsApp connecte !");
    whatsappReady = true;
    qrCodeData = null;
  });

  client.on("disconnected", (reason) => {
    console.log("WhatsApp deconnecte :", reason);
    whatsappReady = false;
    qrCodeData = null;
    client.initialize();
  });

  client.initialize();

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function formatNumber(number) {
    let cleaned = number.toString().replace(/\D/g, "");
    if (cleaned.length === 9) {
      cleaned = "237" + cleaned;
    }
    return cleaned + "@c.us";
  }

  // ROUTES API
  app.get("/api/qr", (req, res) => {
    if (whatsappReady) {
      return res.json({
        status: "connected",
        message: "WhatsApp deja connecte",
      });
    }
    if (qrCodeData) {
      return res.json({ status: "qr", qrCode: qrCodeData });
    }
    res.json({ status: "loading", message: "Initialisation en cours..." });
  });

  app.get("/api/status", (req, res) => {
    res.json({
      connected: whatsappReady,
      progress: sendProgress,
    });
  });

  app.post("/api/send", async (req, res) => {
    const { numbers, message } = req.body;

    if (!whatsappReady) {
      return res
        .status(400)
        .json({ error: "WhatsApp non connecte. Scannez le QR code." });
    }
    if (!numbers || !Array.isArray(numbers) || numbers.length === 0) {
      return res.status(400).json({ error: "Aucun numero fourni." });
    }
    if (!message || message.trim() === "") {
      return res.status(400).json({ error: "Message vide." });
    }
    if (numbers.length > 500) {
      return res.status(400).json({ error: "Maximum 500 numeros a la fois." });
    }

    sendProgress = {
      total: numbers.length,
      sent: 0,
      failed: 0,
      errors: [],
    };

    res.json({
      message: `Envoi demarre pour ${numbers.length} numero(s)`,
      total: numbers.length,
    });

    for (const number of numbers) {
      try {
        const formatted = formatNumber(number);
        await client.sendMessage(formatted, message.trim());
        sendProgress.sent++;
        console.log(`Envoye a ${number}`);
      } catch (error) {
        sendProgress.failed++;
        sendProgress.errors.push({ number, error: error.message });
        console.error(`Echec pour ${number} :`, error.message);
      }

      const delay = process.env.DELAY_BETWEEN_MESSAGES || 3000;
      await sleep(delay);
    }

    console.log(
      `Envoi termine : ${sendProgress.sent} reussis, ${sendProgress.failed} echecs`,
    );
  });

  app.listen(PORT, () => {
    console.log(`Serveur demarre sur http://localhost:${PORT}`);
    console.log("Ouvrez frontend/index.html avec Live Server");
  });
}

verifierLicence();

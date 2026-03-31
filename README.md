# 📲 WhatsApp Bulk Sender

Un outil puissant et moderne d'envoi de messages WhatsApp groupés, conçu pour aider les entreprises et entrepreneurs en Afrique à communiquer efficacement avec leurs clients en un clic.

Ce projet adopte une architecture découplée avec un **Frontend** dynamique et un **Backend** d'automatisation robuste.

---

## 🏗️ Architecture du Projet

Le projet est structuré de manière à séparer strictement les responsabilités :

```text
whatsapp-bulk-sender/
├── frontend/               # Interface Utilisateur (UI)
│   ├── index.html          # Structure de l'application
│   ├── style.css           # Design moderne & Responsive
│   └── app.js              # Logique d'interaction sans émojis & appels API
├── backend/                # Serveur & Automatisation WhatsApp
│   ├── server.js           # API REST (Node.js & Express) avec forçage Chrome
│   ├── package.json        # Dépendances du serveur et scripts de compilation
│   └── .env                # Variables d'environnement (Sécurisé)
├── dist/                   # Dossier contenant l'exécutable généré (.exe)
├── DEMARRER.bat            # Script de lancement automatique pour l'utilisateur
├── INSTRUCTIONS.txt        # Notice d'utilisation pour le client
└── README.md               # Documentation du projet
```

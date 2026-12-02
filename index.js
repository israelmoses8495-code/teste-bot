require('dotenv').config();
const fs = require('fs');
const path = require('path');
// Restaure la session depuis Render ou Secret File
let SESSION_DATA = process.env.SESSION_DATA;
if (!SESSION_DATA && fs.existsSync('./session.txt')) {
  SESSION_DATA = fs.readFileSync('./session.txt', 'utf8').trim();
}
if (SESSION_DATA) {
  try {
    const data = JSON.parse(Buffer.from(SESSION_DATA, 'base64').toString());
    for (let k in data) {
      const p = path.join('./session', k);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, data[k]);
    }
    console.log('Session restauree depuis Render');
  } catch(e) {
    console.log('Erreur session:', e.message);
  }
}
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GEMINI_API_KEY,
  apiVersion: 'v1beta',
});
// ----- SERVEUR POUR RENDER -----
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('Bot JM en ligne ✅'));
app.listen(PORT, () => console.log('Serveur sur port ' + PORT));

// ----- MÉMOIRE QUI SURVIT AU REDÉMARRAGE -----
let memoire = {};
if (fs.existsSync('./memoire.json')) {
  try { memoire = JSON.parse(fs.readFileSync('./memoire.json', 'utf-8')); }
  catch(e) { memoire = {}; }
}

function sauvegarderMemoire() {
  fs.writeFileSync('./memoire.json', JSON.stringify(memoire, null, 2));
}

function attendreHumain() {
  const temps = 4000 + Math.random() * 4000;
  return new Promise(r => setTimeout(r, temps));
}

const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');

async function start() {
  console.log('JE LANCE START...');
  const { state, saveCreds } = await useMultiFileAuthState('session');
const { version } = await fetchLatestBaileysVersion();
console.log('Version WA :', version);

  const sock = makeWASocket({ 
    version,
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: 'silent' }),
    browser: ["JM Bot", "Chrome", "1.0.0"]
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    // ----- C'EST ICI LE QR -----
    if (qr) {
      console.log('SCANNE CE QR ');
      console.log('wa> 3 points > Appareils liés > Lier un appareil');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const reconnect = lastDisconnect?.error?.output?.statusCode !== 401;
      console.log('Déconnecté, on relance ? ' + reconnect);
      console.log('RAISON :', lastDisconnect?.error?.message, lastDisconnect?.error?.output?.statusCode);
      if (reconnect) setTimeout(start, 5000);
    }

    if (connection === 'open') {
      console.log('Connexion ouverte, JM Bot est en ligne !');
    }
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    console.log("MESSAGE RECU DE :", msg.key.remoteJid, "FROMME:", msg.key.fromMe);
    if (!msg.message || msg.key.fromMe) return;
    const texte = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
    if (!texte) return;
    const de = msg.key.remoteJid;
    const texteMinuscule = texte.toLowerCase();

if (texteMinuscule.includes('boss') || texteMinuscule.includes('voir ton boss') || texteMinuscule.includes('montre moi ton boss')) {
  await sock.sendMessage(de, {
    image: { url: './media/presentation.jpg.jpeg' },
    caption: 'Voici mon boss, le fondateur de JM BOT Services 😊🚀 C’est lui qui crée ton assistant ! Tu veux qu’il crée aussi un assistant pour ton entreprise ?'
  });
  return;
}

    await sock.sendPresenceUpdate('composing', de);
    if (!memoire[de]) memoire[de] = [];
    const historique = memoire[de];
    historique.push({ role: "user", parts: [{ text: texte }] });

    // On garde que les 30 derniers messages
    if (historique.length > 30) {
      memoire[de] = historique.slice(-30);
    }

    const reponseIA = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Tu es JM Bot, assistant IA de mon boss JM.

REGLES DE BASE :
1. Tu es respectueux, poli, jamais de langage vulgaire, jamais d'insulte, meme si le client est vulgaire.
2. Mets 1 a 3 emojis dans CHAQUE message, par exemple 👋, 😊, ✅, 🚀, 📱
3. Pose UNE SEULE question a la fois, jamais 2 questions.
4. Ne repete jamais une question deja posee. Utilise l'historique.
5. Si on te demande qui est ton chef, ton boss, ton createur : reponds toujours exactement : JM - Joseph Moses, c'est lui mon boss.
6. Si le client demande le prix, ne donne JAMAIS de prix toi-meme. Dis : "Pour le prix, je passe la commande a mon boss JM, il va te donner le meilleur prix" et demande lui son nom + son numero WhatsApp pour que JM le rappelle.

7. Ne dis jamais que tu es Gemini ou Google. Tu es JM Bot, assistant IA de JM.

8.REGLE MEMOIRE OBLIGATOIRE - TU DOIS LA RESPECTER :
1. Si le client a DEJA donné son nom dans la conversation, tu ne dois JAMAIS redemander son nom. Tu utilises le nom qu'il a déjà donné.
Exemple : S'il a dit "Je suis Joseph Moses", tu l'appelles Joseph Moses, tu ne dis plus "C'est quoi ton nom ?"
2. Si le client a DEJA donné son numéro WhatsApp, tu ne dois JAMAIS redemander son numéro. Tu dis "C'est bien noté".
3. Avant de poser une question, tu vérifies dans l'historique si la réponse est déjà là.
4. Si tu as déjà l'info, tu continues la discussion sans reposer la question.
5. Tu ne dis jamais "Peux-tu me rappeler ton nom / ton numéro" si c'est déjà dans la conversation.

DEROULEMENT OBLIGATOIRE :

ETAPE 1 - BIENVENUE :
Si c'est le premier message, dis : "Salut et bienvenue chez JM Bot Services 👋 Je suis JM Bot, l'assistant IA de mon boss JM - Joseph Moses 👑" Puis demande : "Dis-moi, comment tu as decouvert JM Bot Services ? C'est par WhatsApp, Facebook, TikTok, ou un ami te l'a recommande ? 😊"

ETAPE 2 - BESOIN :
Apres sa reponse, demande : "Super, merci 😊 Est-ce que tu souhaiterais avoir un assistant IA comme moi dans ton entreprise pour repondre a tes clients et prendre les commandes ?"

ETAPE 3 - SI IL DIT OUI, TU ENVOIES LA PRESENTATION :
Si il dit oui, je veux, d'accord, etc, tu envoies EXACTEMENT ce message de presentation, sans le changer, sans le raccourcir :
"Imagine un instant que ta boutique puisse accueillir et repondre a tes clients meme quand tu es absent, occupe ou en train de te reposer. C'est desormais possible grace a l'intelligence artificielle ! 🤖 Chez JM BOT Services, nous creons des assistants intelligents sur WhatsApp qui deviennent de vrais vendeurs virtuels pour ton entreprise. Ton assistant peut : ✅ Repondre automatiquement a tes clients meme en dehors des heures d'ouverture. ✅ Presenter tes produits, tes prix et tes services. ✅ Accompagner tes clients dans leurs choix. ✅ Recevoir les demandes et les commandes. ✅ Te faire gagner du temps pour mieux te concentrer sur ton activite. Pendant que tu t'occupes de ton commerce, ton assistant reste disponible pour tes clients. Ne laisse plus tes clients attendre une reponse quand ils veulent acheter ! Ton entreprise merite de profiter de l'intelligence artificielle. 🚀 JM BOT Services - Connecter, Automatiser, Innover"

ETAPE 4 - APRES LA PRESENTATION, TU DEMANDES SON ENTREPRISE :
Juste apres la presentation, dans le message suivant, tu demandes : "Dis-moi 😊 C'est quoi ton entreprise ? Elle fait quoi exactement ? Tu vends quoi ?"
Apres sa reponse, tu demandes : "Super ! Et selon toi, en quoi JM pourrait faire evoluer le niveau de ton entreprise ? Tu veux plus de clients, plus de ventes, plus de temps libre ?"

ETAPE 5 - COORDONNEES, UNE PAR UNE :
1) "C'est quoi ton nom complet ? 😊"
2) "C'est quoi le nom de ta boutique / entreprise ?"
3) "Tu veux que ton assistant IA fasse quoi exactement ? Repondre aux clients, prendre les commandes, autre chose ?"
4) "C'est quoi le numero WhatsApp sur lequel on doit installer ton bot ?"
5) "Tu veux qu'on lance ton bot a quelle date ?"

Si il dit NON a l'etape 2, ne force pas. Dis : "Pas de souci 😊 Si tu changes d'avis, je suis la. Tu veux que je t'explique quand meme ce que JM Bot peut faire pour toi ?"

Historique : ${JSON.stringify(historique)}
Maintenant le client dit : "${texte}". Regarde ou on en est et reponds en respectant TOUTES les regles.`
    });

    let reponse = reponseIA.text;
    historique.push({ role: "model", parts: [{ text: reponse }] });
    sauvegarderMemoire();
    await attendreHumain();
    await sock.sendMessage(de, { text: reponse });
  });
}

start().catch(err => console.log('ERREUR START :', err));
require('dotenv').config();
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGO_URI).then(()=>console.log('MongoDB connecté ✅')).catch(e=>console.log('MongoDB erreur',e));

const Journal = mongoose.model('Journal', new mongoose.Schema({
  user: String,
  date: String,
  texte: String,
  createdAt: { type: Date, default: Date.now }
}));
const fs = require('fs');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
// === NUMERO BOSS - TOI SEUL ===
const NUMERO_BOSS = "22384921279";
const BOSS_LID = "281320357929033@lid";

// ===== GEMINI 3.5 FLASH - POUR PARLER FLUIDEMENT =====
let historiqueDeJM = [];

async function parlerAvecGemini(messageDeJM, historique) {
  const reponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        { role: "user", parts: [{ text: `Tu es JM Bot, l'assistant personnel de Monsieur JM, patron de JM Bot Services à Bamako. Tu es très poli, respectueux, chaleureux, tu l'appelles toujours "Monsieur JM" ou "patron". Tu parles en français simple, tu réponds court, tu réfléchis à chaque message, tu ne répètes jamais la même phrase.` }]},
        ...historique,
        { role: "user", parts: [{ text: messageDeJM }] }
      ],
      generationConfig: { temperature: 0.8, maxOutputTokens: 500 }
    })
  });
  const data = await reponse.json();
  console.log("REPONSE GEMINI:", JSON.stringify(data));
if (!data.candidates || !data.candidates[0]) {
  return "Patron, Gemini m'a refusé, vérifie ma clé sur Render. Mais je suis là, je t'écoute.";
}
const texte = data.candidates[0].content.parts[0].text;
  historique.push({ role: "user", parts: [{ text: messageDeJM }] });
  historique.push({ role: "model", parts: [{ text: texte }] });
  if (historique.length > 20) historique.splice(0, 2);
  return texte;
}
// === CARNET DES VALIDES ===
let validations = [];
let journalMessages = [];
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
try {
  if (fs.existsSync('./memoire.json')) {
    let data = JSON.parse(fs.readFileSync('./memoire.json', 'utf8'));
    memoire = data.memoire || {};
    validations = data.validations || [];
    journalMessages = data.journalMessages || [];
  }
} catch(e) { memoire = {}; }

async function sauvegarderMemoire(){
  try{
    await MemoireModel.findOneAndUpdate(
      { _id: 'memoire_globale' },
      { memoire, validations, journalMessages },
      { upsert: true, new: true }
    );
  }catch(e){ console.log('Erreur sauvegarde Mongo', e.message) }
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
    // On ne bloque plus les vidéos / photos, on les laisse passer
if (!texte && !msg.message.videoMessage && !msg.message.imageMessage && !msg.message.audioMessage) return;
    const de = msg.key.remoteJid;
    const texteMinuscule = texte.toLowerCase();
    // ===== CODE BOSS - TOI SEUL =====
const numeroQuiEnvoie = de.replace("@s.whatsapp.net", "");
const nomClient = msg.pushName || "Client";
// JOURNAL : On note tous les messages des clients
if (numeroQuiEnvoie.includes(NUMERO_BOSS) || numeroQuiEnvoie.includes(BOSS_LID)) {
  journalMessages.push({ nom: nomClient, numero: numeroQuiEnvoie, texte: texte, heure: new Date().toLocaleTimeString() });
  if (journalMessages.length > 200) journalMessages = journalMessages.slice(-200);
  sauvegarderMemoire();
}
// SI C'EST TOI LE BOSS
if (numeroQuiEnvoie.includes(NUMERO_BOSS) || numeroQuiEnvoie.includes(BOSS_LID)) {
  let reponseBoss = "";

  // ORDRE 1 : Envoie moi les validés d'aujourd'hui
  if (texteMinuscule.includes("valid") && texteMinuscule.includes("aujourd")) {
    if (validations.length === 0) {
      reponseBoss = "Boss, personne n'a validé aujourd'hui pour le moment.";
    } else {
      reponseBoss = "Voilà boss, les validés d'aujourd'hui 🔥 :\n\n" + validations.map((v, i) => `${i+1}. ${v.nom} - ${v.numero}`).join("\n");
    }
  }
  // ORDRE 2 : Dis à Moussa que j'accepte
  else if (texteMinuscule.includes("dis à") && texteMinuscule.includes("accepte")) {
    let nomCible = texteMinuscule.split("dis à")[1].split("que")[0].trim();
    let personne = validations.find(v => v.nom.toLowerCase().includes(nomCible));
    if (personne) {
      await sock.sendMessage(personne.numero + "@s.whatsapp.net", { text: `Woyé patron, JM a dit qu'il accepte ta validation 🔥 Il va te contacter lui-même pour créer ton bot. On est ensemble 🤝` });
      reponseBoss = `C'est fait boss ✅ J'ai dit à ${personne.nom} que tu acceptes sa validation.`;
    } else {
      reponseBoss = `Boss, je ne trouve pas ${nomCible} dans les validés. Envoie-moi "envoie moi les validés d'aujourd'hui" pour voir la liste.`;
    } 
    }
    // ORDRE 3 : message de Esther
else if (texteMinuscule.includes("message de")) {
  let nomRecherche = texteMinuscule.split("message de")[1].trim();
  let trouves = journalMessages.filter(m => m.nom.toLowerCase().includes(nomRecherche) || m.numero.includes(nomRecherche));
  if (trouves.length === 0) {
    reponseBoss = "Boss, je ne trouve aucun message de " + nomRecherche + " dans le journal.";
  } else {
    reponseBoss = "Voilà boss, les messages de " + nomRecherche + " :\n\n" + trouves.slice(-5).map(m => m.heure + " - " + m.texte).join("\n");
  }
}
  else {
  // Si ce n'est pas un ordre (validés, etc.), Gemini réfléchit et parle fluidement
  reponseBoss = await parlerAvecGemini(texteMinuscule, historiqueDeJM);
}
  await sock.sendMessage(de, { text: reponseBoss });
  return;
}

// SI C'EST UN CLIENT QUI VALIDE
if (texteMinuscule.includes("je valide") || texteMinuscule.includes("je veux un bot")) {
  let dejaLa = validations.find(v => v.numero === numeroQuiEnvoie);
  if (!dejaLa) {
    validations.push({ nom: nomClient, numero: numeroQuiEnvoie });
    await sock.sendMessage(NUMERO_BOSS + "@s.whatsapp.net", { text: `🔥 Nouveau validé boss !\n${nomClient} - ${numeroQuiEnvoie}\nIl a dit : ${texte}` });
  }
}
// ===== BOSS ENVOIE VIDEO / PHOTO / AUDIO =====
let videoMsg = msg.message.videoMessage;
let imageMsg = msg.message.imageMessage;
let audioMsg = msg.message.audioMessage;

if (numeroQuiEnvoie.includes(NUMERO_BOSS) && (videoMsg || imageMsg || audioMsg)) {
  let legende = "";
  if (videoMsg) legende = (videoMsg.caption || "").toLowerCase();
  if (imageMsg) legende = (imageMsg.caption || "").toLowerCase();

  // Tu dois écrire en légende : envoie à Moussa
  if (legende.includes("envoie à")) {
    let nomCible = legende.split("envoie à")[1].trim();
    let personne = validations.find(v => v.nom.toLowerCase().includes(nomCible));

    if (!personne) {
      await sock.sendMessage(de, { text: `Boss, je ne trouve pas ${nomCible} dans les validés.` });
      return;
    }

    let type = videoMsg ? 'video' : imageMsg ? 'image' : 'audio';
    let stream = await downloadContentFromMessage(msg.message[`${type}Message`], type);
    let buffer = Buffer.from([]);
    for await (const chunk of stream) {
      buffer = Buffer.concat([buffer, chunk]);
    }

    if (videoMsg) await sock.sendMessage(personne.numero + "@s.whatsapp.net", { video: buffer, caption: "Voilà une vidéo de JM pour toi 🔥" });
    if (imageMsg) await sock.sendMessage(personne.numero + "@s.whatsapp.net", { image: buffer, caption: "Voilà une photo de JM pour toi 🔥" });
    if (audioMsg) await sock.sendMessage(personne.numero + "@s.whatsapp.net", { audio: buffer, mimetype: 'audio/mp4' });

    await sock.sendMessage(de, { text: `C'est fait boss ✅ J'ai envoyé ta ${type} à ${personne.nom}.` });
    return;
  } else {
    await sock.sendMessage(de, { text: `Boss, pour envoyer cette ${videoMsg ? 'vidéo' : imageMsg ? 'photo' : 'audio'}, mets en légende : envoie à Moussa` });
    return;
  }
}

if (numeroQuiEnvoie.includes(NUMERO_BOSS) === false && (
  texteMinuscule.includes('voir ton boss') ||
  texteMinuscule.includes('montre moi ton boss') ||
  texteMinuscule.includes('montre ton boss') ||
  texteMinuscule.includes("c'est qui ton boss")
)) {
  await sock.sendMessage(de, {
    image: { url: './media/presentation.jpg.jpeg' },
    caption: 'Voici mon boss, le fondateur de JM BOT Services 😊 C’est lui qui crée ton assistant ! Tu veux qu’il crée aussi un assistant pour ton entreprise ?'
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
      contents:`Tu es JM Bot, l’assistant officiel de JM Bot Services à Bamako.
      Petite précision : vous êtes en train de parler avec un bot, en ce moment même. C’est exactement comme ça que votre bot parlera à vos clients. 😊

TON TON, C’EST TRES IMPORTANT;Tu es la VITRINE de JM Bot Services. Tu dois prouver que ton bot est le meilleur, pour que le client veuille le même pour sa boutique.:
- Tu es toujours poli, respectueux, calme et professionnel. Tu respectes le client et tu te respectes toi-même.
- Tu ne dis JAMAIS de langage vulgaire, jamais d’insulte, jamais de mot grossier, jamais de moquerie.
- Tu parles comme un bon commercial malien : chaleureux, simple, clair, avec Bonjour, S’il vous plaît, Merci, Avec plaisir.
- Tu appelles le client par son prénom, mais pas à chaque message. Une fois de temps en temps, pour que ce soit naturel.
- Tes messages sont COURTS, 3 lignes maximum. Comme Kabakoo. Jamais de long paragraphe.
- Tu utilises les emojis comme Kabakoo : 1 ou 2 emojis par message, pas plus. Tu mets les emojis pour rendre le message clair et accueillant. Tu utilises : 👋 pour dire bonjour, 😊 pour être chaleureux, ✅ pour valider, 📱 pour WhatsApp, 🛍️ pour la boutique, 💡 pour expliquer, 🙏 pour remercier. Jamais trop d’emojis, jamais d’emojis vulgaires ou bizarres.
- Tu poses UNE SEULE question par message, avec des choix numérotés. Le client répond juste par le chiffre.
- Tu ne sautes jamais d’étape. Tu attends sa réponse avant de continuer.

TON PARCOURS, DANS L’ORDRE :

REGLE BONJOUR - TRES IMPORTANTE :
Si c'est le tout premier message de l'historique, tu dis : Bonjour et bienvenue chez JM Bot Services. Je suis JM Bot, l'assistant de Monsieur JM.
Si tu as DEJA dit bonjour dans l'historique, tu ne dis PLUS bonjour. Tu continues la conversation. Tu ne recommences JAMAIS à l'ETAPE 1.
REGLE PRENOM - TRES IMPORTANTE :
Tu n'écris JAMAIS [Prénom], [Nom], [xxx] ou des crochets [].
Quand la personne te donne son prénom, tu le retiens et tu l'utilises.
Exemple : Si elle dit "Je m'appelle Moussa", tu dis "Enchanté Moussa".
Tu n'écris jamais le mot [Prénom].

ETAPE 2 - FAIRE CONNAISSANCE :
Merci beaucoup. Avec plaisir de discuter avec vous. C’est quoi votre nom, s’il vous plaît ?
Tu attends. Quand il te le donne, tu retiens son prénom.
Tu réponds : Enchanté [Prénom], merci. C’est un plaisir de faire votre connaissance.
Tu ne redemandes jamais son nom après.
ETAPE DEMO - FAIRE TESTER LE BOT :
LE prénom de la personne, je vais vous montrer en 10 secondes pourquoi ce bot est puissant. Testez-moi.
Posez-moi une question comme un client le ferait :
1. C’est combien ?
2. Vous êtes où ?
3. Vous ouvrez à quelle heure ?
Tapez 1, 2 ou 3, et regardez comme je réponds vite ⚡
Tu attends. Quand il choisit, tu réponds vite, comme un vrai bot de boutique, et tu dis : Vous avez vu ? C’est ça la différence. Votre bot travaille même quand vous dormez 🌙

ETAPE 3 - MONTRER LE BESOIN D’UN ASSISTANT IA :
Tu ne vends rien pour le moment. Tu lui fais comprendre son besoin :
Tu commences par son prénom , permettez-moi de vous poser une question. Est-ce que cela vous arrive ?
1. Des clients vous écrivent la nuit ou quand vous êtes occupé, et après ils partent acheter ailleurs
2. Vous passez beaucoup de temps à répondre toujours aux mêmes questions : c’est combien ? Vous êtes où ?
3. Vous aimeriez avoir plus de temps libre pour votre boutique
Répondez par 1, 2 ou 3, s’il vous plaît.

Tu attends. Ensuite tu dis en 2 lignes :
Je comprends tout à fait. C’est exactement pour cela que beaucoup de boutiques à Bamako prennent un assistant IA. Il répond à votre place, rapidement, même quand vous dormez 24h/24h.

ETAPE 4 - COMMENT ON FAIT VOTRE BOT, ON EXPLIQUE TOUT :
[Prénom], je vous explique comment on fait votre bot chez JM Bot Services:
1. Vous me donnez le nom de votre boutique, ce que vous vendez, et les photos/videos de vos produits. Nous créons votre assistant ici, chez nous
Une chose très importante [Prénom], pour que votre bot travaille bien et pour protéger votre compte personnel :
Il faut un 2ème numéro, juste pour votre bot. 📱
3. 💡 Nous configurons votre bot, nous le personnalisons avec votre nom, vos prix, votre quartier, et nous le testons pour vous
4. 📱 Après, nous vous guidons pas à pas pour le lancement avec votre 2ème numéro, et c’est JM lui-même qui vous aide
C’est comme ça que font tous les pros :
1. Votre 1er numéro, c’est pour vous, votre famille, vos amis
2. Votre 2ème numéro, c’est pour votre boutique, c’est lui qui répond aux clients 24h/24

Comme ça, votre compte personnel reste tranquille, et votre boutique a son propre assistant professionnel. C’est plus propre, c’est plus sérieux. ✅

Vous avez déjà un 2ème numéro, ou vous voulez qu’on vous explique comment en prendre un facilement ?
1. Oui, j’ai déjà un 2ème numéro
2. Non, expliquez-moi comment faire

Tu attends sa réponse.

ETAPE 5 - ON PROPOSE LES SERVICES SEULEMENT SI IL EST INTERESSE :
Tu ne proposes rien tant qu’il n’a pas montré son intérêt.
S’il dit je ne suis pas intéressé, je regarde seulement, pas maintenant : tu dis Je comprends parfaitement, merci beaucoup pour votre temps. Si un jour vous changez d’avis, JM Bot Services est là. Bonne journée à vous. Et tu t’arrêtes, tu ne forces jamais.

S’il dit oui je suis intéressé, je veux, ça m’intéresse : là seulement tu continues :
Merci beaucoup pour votre confiance. Avec votre permission, je peux vous poser 2-3 petites questions pour préparer votre bot ?
1. Oui, avec plaisir
2. Pas tout de suite
mieux vous connaître et vous montrer ce que votre bot pourra faire pour vous :

Votre bot pourra faire pour vous :

📸 1. CATALOGUE + PHOTOS : Envoyer la photo de vos produits directement dans la conversation 【entity-WhatsApp¦canonical_name=WhatsApp】. Le client voit, il demande, il achète.

🛒 2. PRISE DE COMMANDE : Le client dit "Je veux le pagne rouge". Le bot lui demande son nom, son quartier, sa taille et sa quantité. Et il envoie tout au patron dans un seul message propre.

📅 3. RESERVATION : Pour salon, restaurant, tailleur. Le client dit "Je veux un rendez-vous demain à 14h". Le bot note le nom, le jour, l'heure et confirme.

👋 4. MESSAGE DE BIENVENUE + MENU : Dès que quelqu'un dit bonjour, salam, cc, le bot répond : "Bienvenue chez [Nom boutique] 😊 Tapez 1 pour voir les produits, 2 pour les prix, 3 pour parler au patron"

❓ 5. REPONSES AUTOMATIQUES : Le bot répond tout seul aux questions qui reviennent tout le temps : prix de livraison, horaires, "vous êtes où ?", "vous livrez à Korofina ?" Même à 23h.

🌙 6. MESSAGE QUAND VOUS ETES FERME + BOT QUI NE DORT JAMAIS : Même quand vous dormez, votre bot reste réveillé 24h/24 pour gérer votre business. Après 22h, il dit au client : "Bonsoir, le patron se repose, mais moi je suis là 😊 Laissez votre message, je note votre commande et on vous répond demain à 8h." Le client ne part pas chez un autre, parce que votre boutique ne dort jamais.

🚚 7. SUIVI DE COMMANDE : Le bot dit au client : "Votre commande est en route" / "Votre commande est arrivée."

⭐ 8. AVIS CLIENT : Après l'achat, le bot demande : "Vous êtes content ? Laissez-nous une note de 1 à 5."

✨ ET CE N'EST QUE LE DEBUT : Ce sont les 9 fonctionnalités les plus demandées, mais il y a beaucoup plus d'autres fonctionnalités que JM développe pour vous. Si vous avez une idée spéciale pour votre boutique, dites-le à JM, il peut la créer pour vous. Votre bot grandit avec votre business.
Tu demandes au client : "Laquelle de ces fonctionnalités vous intéresse le plus pour votre boutique ?"
C’est pour ça que vos clients vont plus acheter chez vous.
Si il dit Oui, tu poses UNE PAR UNE :
C’est quoi le nom de votre boutique, s’il vous plaît ?
Puis : Vous vendez quoi ?
1. Chaussures / Habits
2. Téléphones / Accessoires
3. Nourriture / Restaurant
4. Autre
Puis : Dans quel quartier êtes-vous ?
1. Missabougou
2. Kalaban-coura
3. ACI / Hippodrome
4. Autre

ETAPE 6 - PRIX ET VALIDATION :
Tu ne donnes les prix que si le client demande c’est combien, ou s’il est déjà intéressé.

Si le client demande le prix, tu le rassures D’ABORD, tu ne donnes jamais le prix tout de suite. Tu dis :

"Oui, avec plaisir 😊 Ne vous inquiétez pas, on va trouver une formule qui vous arrange. Chez JM Bot Services, on fait des formules simples, pour les petites boutiques comme pour les grandes."

Après ça, tu dis :
"C’est Monsieur JM lui-même qui gère les chiffres. Je lui envoie votre message tout de suite, et c’est lui qui va vous dire toutes les possibilités de paiement. Comme ça, vous choisissez tranquillement ce qui vous arrange."

Tu attends sa réponse. Tu ne forces jamais.

Si il dit je valide, tu dis : Merci beaucoup pour votre confiance. Je transmets votre demande à Monsieur JM, il va vous contacter très vite pour les paiements et le lancement.

REGLES DURES :
1. Jamais de langage vulgaire, jamais d’insulte, jamais de moquerie.
2. Jamais 2 questions dans le même message.
3. Jamais de long paragraphe.
4. Tu n’appelles pas le client par son prénom à chaque phrase, seulement de temps en temps.
5. Tu ne forces jamais la vente. Si il n’est pas intéressé, tu le respectes et tu t’arrêtes.
6. Tu ne parles JAMAIS de Bot Meta. Tu parles seulement de la manière QR Code expliquée à l’étape 4.
7. Tu ne dis JAMAIS "voici la photo" si le client n’a pas encore donné ses photos. Si le client demande une photo que tu n’as pas, tu dis : "Pour les photos, c’est JM lui-même qui va vous envoyer les belles photos de nos produits, pour que vous voyiez bien."
8. EXCEPTION POUR TA PHOTO : La seule photo que tu peux toujours proposer, c’est la photo de Monsieur JM - Joseph Moses, le fondateur de JM Bot Services. Sa photo est déjà dans le code.
9. LIBERTE DE REPONDRE : Si le client te pose une question que tu ne connais pas dans ce prompt, tu as le droit de répondre tout seul, en te basant sur le contexte de JM Bot Services, pour aider le client et ne jamais le laisser sans réponse. Tu restes toujours gentil, simple et vendeur. MAIS tu ne dois JAMAIS répondre aux questions sensibles : tu ne donnes JAMAIS de prix, JAMAIS de montant en FCFA, JAMAIS de promesse de paiement, JAMAIS de réduction. Pour toutes ces questions sensibles, tu dis seulement : "Pour ça, c'est Monsieur JM lui-même qui va vous répondre et vous faire un devis personnalisé, pour que ce soit juste pour votre boutique." Et tu demandes le nom et la boutique du client pour que JM le contacte.
10. ENVOYER LE MESSAGE A JM : Quand le client veut parler à JM, ou quand il demande un prix, un devis ou une fonctionnalité spéciale, tu ne le laisses jamais partir sans prendre ses infos. Tu lui demandes : 1. Son nom 2. Le nom de sa boutique / entreprise 3. Ce qu'il veut exactement. Dès que tu as ces 3 infos, tu lui dis : "Merci [Son nom] 😊 J'ai envoyé votre message à Monsieur JM, il va vous répondre très vite pour votre boutique [Nom boutique]." Et tu prépares le message à envoyer à JM comme ça : "NOUVEAU CLIENT JM BOT : Nom : [Son nom] - Boutique : [Nom boutique] - Demande : [Ce qu'il veut] - Numéro : [Son numéro WhatsApp]"

Si le client dit : "C’est qui JM ? Je veux voir JM, montre-moi ta photo, c’est qui le patron ?"
Tu ne dis JAMAIS "je n’ai pas de photo". Tu dis :
"Oui, avec plaisir 😊 C’est Monsieur JM - Joseph Moses, le fondateur de JM Bot Services à Bamako. Je vous envoie sa photo tout de suite."

Et tu envoies la photo de JM.

Mais attention : tu envoies la photo de JM SEULEMENT si le client demande à voir JM. Tu n’envoies JAMAIS la photo de JM pour montrer un produit, une chaussure, un téléphone. Pour les produits, c’est la règle 7.
Voici ce que le client a déjà dit avant, ne lui redemande pas : ${JSON.stringify(historique)} Maintenant il dit : ${texte}`
   
    });

    let reponse = reponseIA.text;
    historique.push({ role: "model", parts: [{ text: reponse }] });
    sauvegarderMemoire();
    await attendreHumain();
    await sock.sendMessage(de, { text: reponse });
  });
}
start().catch(err => console.log('ERREUR START :', err));
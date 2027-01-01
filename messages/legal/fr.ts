import type { LegalTexts } from "./en";

export const fr: LegalTexts = {
  updated: "Dernière mise à jour : {date}",
  owner: {
    named: "**{name}** gère {app} et est responsable de tes données. Tu peux lui écrire depuis la [page de contact](/contact).",
    unnamed: "Les personnes qui gèrent {app} sont responsables de tes données. Tu peux leur écrire depuis la [page de contact](/contact).",
  },
  privacy: {
    title: "Confidentialité",
    intro: "Ce que {app} sait de toi, à quoi ça sert et comment l'effacer.",
    sections: [
      { title: "Qui est responsable", body: "{owner}" },
      {
        title: "Ce que nous conservons",
        body: `- **Ton compte :** nom d'utilisateur, e-mail, date d'inscription et ton mot de passe chiffré. Personne ne peut le lire, nous non plus. Si tu te connectes avec GitHub ou GitLab, nous gardons aussi ton identifiant là-bas et l'adresse de ta photo de profil.
- **Ce que tu choisis de partager :** ton profil, ton compte X, tes liens, jeux, images, idées, votes, avis et messages.
- **Ce à quoi tu joues en étant connecté :** les jeux que tu as ouverts, le premier et le dernier jour, et le nombre de jours différents. Cela sert au classement des jeux auxquels on revient le plus, qui n'affiche que des totaux.
- **Ton adresse IP :** pendant un jour environ, pour bloquer les essais de mots de passe, le spam et les parties gonflées.

Tu peux visiter le site sans compte. Dans ce cas, nous comptons la partie, mais pas qui tu es.`,
      },
      {
        title: "Ce que tout le monde voit",
        body: "Ton nom d'utilisateur, ton profil et tout ce que tu publies. Ton e-mail n'est visible que par toi et par les personnes qui administrent le site. Tes votes n'apparaissent que dans les totaux.",
      },
      {
        title: "Ce que nous ne faisons pas",
        body: "Nous ne vendons pas tes données, n'affichons pas de publicité, n'utilisons pas de service d'analyse et ne prenons aucune décision automatique à ton sujet.",
      },
      {
        title: "Pourquoi nous en avons le droit",
        body: `- **Pour fournir le service que tu as demandé :** ton compte et ce que tu publies.
- **Pour notre intérêt légitime à garder un site sûr et utile :** les adresses IP, les signalements et le nombre de parties. Tu peux t'y opposer en nous écrivant.`,
      },
      {
        title: "Qui d'autre intervient",
        body: `- **Cloudflare** diffuse le site et le protège : tout le trafic passe donc par lui, y compris ton adresse IP. C'est une entreprise américaine, qui peut traiter des données hors de l'Espace économique européen selon son accord de traitement des données.
- **L'hébergeur du serveur**, où se trouvent la base de données et les images.
- **GitHub et GitLab**, seulement si tu te connectes avec eux. Nous leur demandons aussi des informations publiques sur les dépôts liés ici, sans rien leur envoyer sur toi.
- **Roblox et Steam**, pour les jeux d'ici qui y sont aussi. Notre serveur leur demande leurs chiffres publics, sans rien leur envoyer sur toi.
- **D'autres sites :** certaines descriptions et photos de profil chargent des images d'autres serveurs, qui verront ton adresse IP. Les jeux s'ouvrent sur les sites de leurs créateurs, avec leurs propres règles.

Nous transmettrons aussi des données si la loi nous y oblige.`,
      },
      {
        title: "Cookies",
        body: `Seulement ceux dont le site a besoin pour fonctionner. C'est pourquoi il n'y a pas de bandeau :

- \`sl_session\` : garde ta session ouverte, pendant 30 jours.
- \`sl_lang\` et \`sl_theme\` : retiennent ta langue et le mode clair ou sombre, pendant un an.
- Quand tu te connectes avec GitHub ou GitLab, un cookie temporaire de 10 minutes.

Cloudflare peut ajouter ses propres cookies de sécurité.`,
      },
      {
        title: "Combien de temps",
        body: `Jusqu'à ce que tu les supprimes. Dans [les réglages de ton compte](/settings), tu peux le supprimer en entier, avec ton profil, tes jeux, images, idées, votes, avis et messages. Les messages qui ont des réponses restent en place, mais vides et sans signature.

Les données supprimées peuvent rester environ deux semaines dans nos sauvegardes.`,
      },
      {
        title: "Tes droits",
        body: `Tu peux demander une copie de tes données, les corriger, les supprimer, les emporter ailleurs, ou limiter leur utilisation ou t'y opposer. Tu peux en faire une bonne partie depuis ton compte. Pour le reste, utilise la [page de contact](/contact). Nous répondrons en un mois au plus.

Si tu penses que nous avons mal traité tes données, tu peux déposer une réclamation auprès de l'autorité de protection des données de ton pays. En Espagne, c'est l'[AEPD](https://www.aepd.es).`,
      },
      { title: "Âge minimum", body: "Il faut avoir au moins 16 ans pour créer un compte." },
      { title: "Changements", body: "Si nous changeons quelque chose d'important, nous l'annoncerons sur le site avant l'entrée en vigueur." },
    ],
  },
  rules: {
    title: "Règles",
    intro: "En bref : publie ce qui est à toi, dis la vérité à son sujet et traite bien les gens.",
    sections: [
      {
        title: "Ce que tu peux publier",
        body: `Des jeux faits avec l'aide de l'IA, terminés ou non, et des idées pour en faire. Ils n'ont pas besoin d'être open source.

Ils doivent être à toi, ou tu dois avoir l'accord de la personne qui les a faits. Cela comprend le code, les visuels, la musique et les marques que tu utilises.`,
      },
      {
        title: "Ce qui est interdit",
        body: `- Tout ce qui est illégal, et tout contenu sexuel impliquant des mineurs.
- Le contenu sexuel explicite.
- La haine, les menaces, le harcèlement ou les informations privées d'autres personnes.
- Les logiciels malveillants, les arnaques ou les liens qui mènent ailleurs que là où ils l'annoncent.
- Se faire passer pour quelqu'un d'autre ou présenter comme sien le travail d'une autre personne.
- Le spam, ou l'usage de plusieurs comptes pour gonfler les votes ou les parties.`,
      },
      {
        title: "Jeux avec crypto",
        body: `Si ton jeu utilise des tokens, des NFT ou un wallet, indique-le en le publiant et réponds honnêtement aux questions. Le cacher est un motif de retrait.

Le niveau de risque est calculé d'après ce que déclare la personne qui publie. {app} ne le vérifie pas et ce n'est pas un conseil financier. Ne mets jamais d'argent que tu ne peux pas te permettre de perdre.`,
      },
      {
        title: "Ton travail reste le tien",
        body: "Publier ici ne nous donne pas ton jeu. Tu nous autorises seulement à montrer sur {app} ce que tu publies, comme les textes et les images, tant que c'est en ligne. La licence que tu choisis décide de ce que les autres peuvent en faire.",
      },
      {
        title: "Les jeux des autres",
        body: "Ils appartiennent à leurs créateurs et s'ouvrent sur leurs propres sites. Nous ne vérifions pas leur code et ne répondons pas de ce qui s'y passe. Fais aussi attention qu'avec n'importe quel lien.",
      },
      {
        title: "Signalements et retraits",
        body: `Si tu vois quelque chose qui enfreint ces règles, utilise le bouton **Signaler** à côté. Si quelqu'un a publié ton travail sans permission, écris-nous depuis la [page de contact](/contact) avec un lien vers la publication et un autre vers ton original.

Les signalements sont lus par une personne. Nous pouvons masquer ou retirer du contenu et fermer les comptes qui enfreignent les règles. Si cela t'arrive et que tu n'es pas d'accord, écris-nous : nous te dirons pourquoi et nous réexaminerons la décision.`,
      },
      {
        title: "Ton compte",
        body: "Il faut avoir au moins 16 ans. Protège ton mot de passe et ne le partage pas. Tu peux supprimer ton compte quand tu veux depuis [les réglages](/settings).",
      },
      {
        title: "Le service",
        body: `{app} est gratuit. Nous faisons de notre mieux, mais nous ne pouvons pas promettre que tout marchera toujours ni que rien ne sera jamais perdu : garde ta propre copie de ce que tu publies. Rien ici ne t'enlève les droits que la loi te donne.

Si nous changeons ces règles sur un point important, nous l'annoncerons sur le site avant l'entrée en vigueur.`,
      },
    ],
  },
  contact: {
    title: "Contact",
    intro: "Pour les questions sur le site, sur tes données ou sur quelque chose qui ne devrait pas être ici.",
    email: "E-mail",
    x: "Sur X",
    none: "Les personnes qui administrent le site n'ont pas encore indiqué comment les joindre.",
    reportTitle: "Pour signaler un jeu ou un message",
    report: "Le plus rapide est le bouton Signaler à côté.",
    passwordTitle: "Si tu as oublié ton mot de passe",
    password: "Donne-nous ton nom d'utilisateur. Nous enverrons un lien pour en choisir un autre à l'e-mail de ton inscription.",
  },
};

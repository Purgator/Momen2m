// What the in-app "what changed" notes show (after a new version, and on demand in Setup). Per release, a
// few lines, one emoji + one short sentence per feature — glanceable, not
// exhaustive (the detailed notes live on the GitHub release). Both languages.
export const CHANGELOG = {
  en: {
    '1.40.0': [
      '🧹 No more update button or “new version ready” banner: you simply get the latest version when you open the app.',
      '📝 Setup → About → What’s new lists the recent changes whenever you like.',
      '💌 Sharing your progress or inviting a friend now links to the install guide.',
    ],
    '1.39.1': [
      '🗣️ Onboarding questions now display in your selected language.',
    ],
    '1.39.0': [
      '🎁 Rewards, take two: the tab crashed and treats could not be edited; fixed.',
      '🪙 Each completion now says what it paid in coins, and a toast tells you when a treat comes within reach.',
      '📈 The purse shows how far you are from your next treat and keeps a list of what you bought.',
      '💡 Adding a treat offers ready-made ideas to tap.',
    ],
    '1.38.0': [
      '🐛 The rewards shop toggle no longer appears in Setup before unlocking it with the secret gesture.',
    ],
    '1.37.0': [
      '🏪 Rewards shop: earn coins by completing moments, spend them on treats you choose. Unlock it by tapping the version 7 times in Setup.',
    ],
    '1.36.1': [
      '🔧 The “what changed” note of 1.36.0 showed garbled characters; fixed, with a check so it cannot ship again.',
    ],
    '1.36.0': [
      '👉 Every tip in Progress is now tappable: turn notifications on, back up, edit the moment, jump to the right tab…',
      '💬 A tip with nothing automatic behind it says so, with links to ask for a change or discuss the app on GitHub.',
    ],
    '1.35.0': [
      '🕒 A timing advice in Progress is now tappable: it proposes the moved window and applies it in one tap, or opens the editor prefilled.',
    ],
    '1.34.1': [
      '🔧 The “what changed” note of the last update showed garbled characters; fixed.',
    ],
    '1.34.0': [
      '📄 New button in Progress → Share (French): send the welcome page to someone new to Momen2m.',
    ],
    '1.33.0': [
      '💌 A welcome page in French to share with someone new to Momen2m: purgator.github.io/Momen2m/bienvenue.html — a warm intro, the install steps and a QR code.',
    ],
    '1.32.0': [
      '🧭 A quest question is asked as soon as every task of its step is done — no need to wait for the step’s last day.',
      '📅 Answer a question late and what follows starts the day you answer, instead of being backdated and already late.',
      '🔔 The daily quest reminder also mentions a question you have not answered yet.',
    ],
    '1.31.0': [
      '🩺 New Share / Copy diagnostics buttons in Setup: one tap gives a report to send when a reminder goes missing.',
    ],
    '1.30.0': [
      '🧹 Under the hood: the interface code was reorganised into smaller modules — nothing changes on screen, updates will come faster.',
      '💬 Delete and give-up confirmations use the app\'s own dialog instead of the browser pop-up.',
      '♿ Switches and lists have proper names for screen readers; tappable rows can be reached with a keyboard.',
      '🌙 Every tab refreshes at midnight, not only Now and Quests.',
      '🕑 A moment set in the hour the clocks skip in spring keeps its length instead of vanishing.',
    ],
    '1.29.0': [
      '📅 A late quest task says since when ("late since Thu 1 Oct"), so two runs of the same quest are no longer a puzzle.',
      '🧽 The spring-clean example quest names its steps "Clear out" and "Finish up" instead of Saturday / Sunday — steps follow the day you start, not the calendar.',
    ],
    '1.28.0': [
      '🔓 A running quest\'s current step can be edited: slide the lock to add or remove tasks.',
      '📱 The tab bar stays at the bottom on iPhone (the page can no longer be pinch-zoomed).',
    ],
    '1.27.1': [
      '🏁 A quest ends as soon as the last task of its last step is done — no more waiting for the step\'s remaining days.',
    ],
    '1.27.0': [
      '◀️ The phone\'s back button closes the step editor and returns to the quest — it no longer leaves the app.',
      '⌨️ Editing a step or a premade shows the sheet whole; no keyboard pops up first.',
      '🌅 Setup: "Your day" shows both times with their minutes; the quest reminder shows its hour, with a ↺ to go back to an hour after getting up.',
    ],
    '1.26.0': [
      '🗺️ Four example quests (moving flat, exam week, race prep, spring-clean weekend) appear in "Ready to start" the first time you open Quests.',
      '🌅 Your wake and bed times from the setup are kept and shown in Setup ("Your day"); the quest reminder follows your real morning.',
      '🐛 Edit and Share from a running quest\'s sheet open again instead of closing everything.',
    ],
    '1.25.0': [
      '🔔 A daily quest reminder, an hour after your day starts (or the hour you pick in Setup), on days when tasks or a question wait — through the relay too.',
      '🔴 A dot on the Quests tab when something waits today; the active tab is highlighted.',
      '◀️ The phone\'s back button closes a sheet or returns to the previous tab instead of leaving the app.',
      '📌 The app reopens on the tab you left.',
    ],
    '1.24.0': [
      '💎 The quest sheet shows a progress bar with what the quest is worth right now and at most.',
      '🗺️ Lifetime quest points on the Progress tab.',
      '🔒 Once a step has started, its task list is set (names can still be fixed).',
      '📱 Share a quest as a QR code for the phone next to you; import pastes from the clipboard in one tap.',
    ],
    '1.23.0': [
      '🔁 A quest step walked twice (a question answering "again") is fresh each time and pays in full.',
      '🛌 Rest steps (no task) no longer count in a quest\'s completion; a quest must have a way to its end to be saved.',
      '↩️ Undoing a moment gives back exactly what it earned — pause progress included; a late completion can no longer be undone.',
      '🐛 Fixes: premade delete button, quest start toast for a later day, Escape in the step editor, paused days in the history chart, light-theme colours.',
    ],
    '1.22.0': [
      '🗺️ The Agenda is now called Quests.',
      '📤 Share a quest as a link — no file: whoever opens it gets a preview and adds it in one tap. Import also takes a pasted link or code.',
      '▶️ Starting a quest runs a copy: the saved one stays in "Ready to start". A running quest can be edited without touching it.',
      '🏳️ A running quest can be given up (no points) but not finished early; it pays when it ends.',
      '🔭 The quest sheet shows everything: steps done, the one running, the ones ahead with dates, and the next question. A "Coming up" list covers the week.',
      '↩️ A quest task just ticked can be taken back for 5 minutes.',
      '✨ Task emojis fill in as you type; the question editor is clearer.',
    ],
    '1.21.0': [
      '🗓️ New Agenda tab: plan a goal in steps of one or more days, each with its tasks, then start it on the day you choose.',
      '🧭 A step can end with a question whose answer decides the next step — your goal can branch.',
      '🏁 Points only there: +5 a task (+1 late), +10 a flawless step, and a big payoff when the goal ends. No boost, no pause, no penalty.',
      '🏅 Six new badges. The tab can be hidden from Setup.',
    ],
    '1.20.0': [
      '⏸️ Pauses: stop your moments for a few hours when the routine shifts — the ones inside are left out, at no cost.',
      '🎁 Earn one pause every 150 points, keep up to three, spend one to three at once (3 h each). Count and details in the top bar.',
    ],
    '1.19.0': [
      '💙 After three misses in a row, a warm little card greets you in the timeline — no advice, just kindness.',
      '⚡ A new boost now announces itself in a popup that explains it; tap OK or anywhere outside to close.',
    ],
    '1.18.0': [
      '📌 A one-time moment can be added as many times as you like, even while another copy is pending.',
      '💾 Saving a premade over one with the same emoji and name now asks before replacing it.',
    ],
    '1.17.2': ['🐛 A completed one-time moment no longer blocks re-adding it later; only a still-pending one does.'],
    '1.17.1': ['🐛 The rough-patch boost now triggers even if the app was closed when the misses happened.'],
    '1.17.0': [
      '⚡ The boost announcement is now hard to miss: a colored, sound-and-vibration toast with a "See" shortcut to the rules.',
      '👉 The "boost on" banner is now tappable and shows the rules.',
    ],
    '1.16.2': ['👉 Swipe left or right on the badges to change page.'],
    '1.16.1': ['💨 The "Quick hands" badge is now called "Flash" in French.'],
    '1.16.0': [
      '⚡ After three misses in a row, a 12-hour boost: every point earned is worth +50%.',
      '🩹 "Done late" now only gives back a quarter of the points; the miss still counts.',
      '💨 The "early" badges are about finishing quickly, and are named so.',
    ],
    '1.15.0': [
      '📋 New Moments tab: your moments, suggestions and premades live there; Setup keeps the settings.',
      '📅 One-time moments set for tomorrow now show under "Coming up".',
      '🩹 Missed a moment? "Done late" within a day lifts the penalty for a quarter of the points.',
      '🏅 Ten new badges, on pages.',
      '🕰️ Tips can now suggest moving a moment to the time you actually do it — only once the pattern is clear.',
      '💙 A word of encouragement after three misses in a row.',
    ],
    '1.14.0': [
      '✏️ Premade moments can now be edited or created straight from Setup, not only saved from quick-add.',
      '➕💾 The Add button shows a save icon too when "Save as premade" is ticked, making clear it does both.',
    ],
    '1.13.0': [
      '⭐ Save a one-time moment as premade and add it again in one tap; manage them in Setup.',
      '🔒 Two moments can no longer share the same emoji and name — except a repeating one and a one-time one, which now count as one in Progress.',
    ],
    '1.12.0': [
      '💾 Backups overwrite one file by default; dated files are a tick away next to the button.',
      '↩️ A just-added one-off moment can be undone for 10 seconds, at no cost.',
    ],
    '1.11.0': [
      '📋 Update notes now list every version you skipped, and can be hidden from the note itself.',
      '🎨 Re-running the setup shows what changes: green new, orange moved, red removed.',
      '✅ The setup only takes effect when you tap "Start my day".',
    ],
    '1.10.1': ['🎯 The guided setup only suggests moments that match your answers.'],
    '1.10.0': ['🧭 New guided setup: a few questions, and your first moments are placed around your day.'],
    '1.9.0': ['🔄 Smoother update check.', '📝 This "what changed" note after each update.'],
    '1.8.4': ['🔔 Background reminders can hold a full week again.'],
    '1.8.3': ['🐛 Fixed the time-slot mode switch not saving.'],
    '1.8.2': ['📌 One-off moments for later today or tomorrow.', '⏱️ Time slots as start + duration.'],
    '1.8.1': ['🔔 More reliable background reminders.'],
  },
  fr: {
    '1.40.0': [
      '🧹 Plus de bouton de mise à jour ni de bandeau « nouvelle version prête » : tu as simplement la dernière version en ouvrant l’appli.',
      '📝 Réglages → À propos → Nouveautés liste les changements récents quand tu veux.',
      '💌 Partager tes progrès ou inviter un ami renvoie maintenant vers la page de bienvenue.',
    ],
    '1.39.1': [
      '🗣️ Les questions de démarrage s’affichent dans la langue choisie.',
    ],
    '1.39.0': [
      '🎁 Récompenses, deuxième essai : l’onglet plantait et les plaisirs ne se modifiaient pas ; corrigé.',
      '🪙 Chaque moment fait dit ce qu’il rapporte en pièces, et un message te prévient quand un plaisir devient accessible.',
      '📈 La bourse montre ce qu’il te manque pour le prochain plaisir et garde la liste de tes achats.',
      '💡 Ajouter un plaisir propose des idées toutes prêtes à toucher.',
    ],
    '1.38.0': [
      '🐛 Le bouton de la boutique n\'apparaît plus dans Réglages avant de la déverrouiller avec le geste secret.',
    ],
    '1.37.0': [
      '🏪 Boutique de récompenses : gagnez des pièces en complétant des moments, dépensez-les pour des récompenses de votre choix. Déverrouillez-la en appuyant 7 fois sur la version dans Réglages.',
    ],
    '1.36.1': [
      '🔧 La note « quoi de neuf » de la 1.36.0 affichait des caractères bizarres ; corrigé, avec un contrôle pour que ça ne reparte plus.',
    ],
    '1.36.0': [
      '👉 Chaque conseil dans Progrès se touche : activer les notifications, sauvegarder, modifier le moment, aller au bon onglet…',
      '💬 Un conseil sans action automatique le dit, avec des liens pour demander un changement ou discuter de l’appli sur GitHub.',
    ],
    '1.35.0': [
      '🕒 Un conseil d’horaire dans Progrès se touche : il propose le créneau déplacé et l’applique en un geste, ou ouvre l’éditeur prérempli.',
    ],
    '1.34.1': [
      '🔧 La note « ce qui a changé » de la dernière mise à jour affichait des caractères illisibles ; corrigé.',
    ],
    '1.34.0': [
      '📄 Nouveau bouton dans Progrès → Partager : envoyer la page de bienvenue à quelqu’un qui découvre Momen2m.',
    ],
    '1.33.0': [
      '💌 Une page de bienvenue en français à partager avec quelqu’un qui découvre Momen2m : purgator.github.io/Momen2m/bienvenue.html — une présentation chaleureuse, les étapes d’installation et un QR code.',
    ],
    '1.32.0': [
      '🧭 La question d’une quête est posée dès que toutes les tâches de son étape sont faites — sans attendre le dernier jour de l’étape.',
      '📅 Réponds en retard et la suite commence le jour de ta réponse, au lieu d’être antidatée et déjà en retard.',
      '🔔 Le rappel quotidien des quêtes mentionne aussi une question restée sans réponse.',
    ],
    '1.31.0': [
      '🩺 Nouveaux boutons Partager / Copier le diagnostic dans Réglages : un appui donne un rapport à envoyer quand un rappel n’arrive pas.',
    ],
    '1.30.0': [
      '🧹 Sous le capot : le code de l’interface est réorganisé en modules plus petits — rien ne change à l’écran, les mises à jour viendront plus vite.',
      '💬 Les confirmations de suppression et d’abandon utilisent la boîte de dialogue de l’app, plus celle du navigateur.',
      '♿ Interrupteurs et listes ont un vrai nom pour les lecteurs d’écran ; les lignes tactiles sont accessibles au clavier.',
      '🌙 Chaque onglet se rafraîchit à minuit, pas seulement Maintenant et Quêtes.',
      '🕑 Un moment placé dans l’heure sautée au changement d’heure de printemps garde sa durée au lieu de disparaître.',
    ],
    '1.29.0': [
      '📅 Une tâche de quête en retard dit depuis quand (« en retard depuis le jeu. 1 oct. ») : deux lancements de la même quête ne se confondent plus.',
      '🧽 La quête d’exemple du grand ménage nomme ses étapes « Désencombrer » et « Finitions » au lieu de Samedi / Dimanche — les étapes suivent le jour où tu démarres, pas le calendrier.',
    ],
    '1.28.0': [
      '🔓 L’étape en cours d’une quête lancée se modifie : glisse le verrou pour ajouter ou retirer des tâches.',
      '📱 La barre d’onglets reste en bas sur iPhone (la page ne se zoome plus au pincement).',
    ],
    '1.27.1': [
      '🏁 Une quête se termine dès que la dernière tâche de sa dernière étape est faite — plus d’attente jusqu’à la fin des jours de l’étape.',
    ],
    '1.27.0': [
      '◀️ Le bouton retour du téléphone ferme l’éditeur d’étape et revient à la quête — il ne quitte plus l’app.',
      '⌨️ Modifier une étape ou un moment prêt affiche la fiche entière ; plus de clavier qui surgit.',
      '🌅 Configuration : « Ta journée » affiche les deux heures avec leurs minutes ; le rappel des quêtes affiche son heure, avec un ↺ pour revenir à une heure après le lever.',
    ],
    '1.26.0': [
      '🗺️ Quatre quêtes d’exemple (déménager, semaine d’examen, préparer une course, week-end grand ménage) apparaissent dans « Prêtes à démarrer » à la première ouverture des Quêtes.',
      '🌅 Tes heures de lever et de coucher de la configuration sont gardées et visibles dans les Réglages (« Ta journée ») ; le rappel des quêtes suit ton vrai matin.',
      '🐛 Modifier et Partager depuis la fiche d’une quête en cours s’ouvrent de nouveau au lieu de tout fermer.',
    ],
    '1.25.0': [
      '🔔 Un rappel de quêtes par jour, une heure après le début de ta journée (ou à l’heure choisie dans les Réglages), les jours où des tâches ou une question attendent — via le relais aussi.',
      '🔴 Un point sur l’onglet Quêtes quand quelque chose attend aujourd’hui ; l’onglet actif est mis en évidence.',
      '◀️ Le bouton retour du téléphone ferme une fenêtre ou revient à l’onglet précédent au lieu de quitter l’appli.',
      '📌 L’appli se rouvre sur l’onglet que tu as quitté.',
    ],
    '1.24.0': [
      '💎 La fiche d’une quête montre une barre d’avancement avec ce qu’elle vaut maintenant et au mieux.',
      '🗺️ Les points de quêtes cumulés dans l’onglet Progrès.',
      '🔒 Une fois une étape commencée, sa liste de tâches est figée (les noms se corrigent encore).',
      '📱 Partage une quête en QR code pour le téléphone d’à côté ; l’import colle le presse-papiers d’un geste.',
    ],
    '1.23.0': [
      '🔁 Une étape de quête parcourue deux fois (une question qui répond « encore ») repart de zéro et paie en entier.',
      '🛌 Les étapes de repos (sans tâche) ne comptent plus dans l’avancement ; une quête doit avoir une issue pour être enregistrée.',
      '↩️ Annuler un moment rend exactement ce qu’il avait rapporté — progression des pauses comprise ; un moment fait en retard ne s’annule plus.',
      '🐛 Corrections : bouton de suppression des prédéfinis, message de départ d’une quête pour un autre jour, Échap dans l’éditeur d’étape, jours en pause dans l’historique, couleurs du thème clair.',
    ],
    '1.22.0': [
      '🗺️ L’Agenda s’appelle maintenant Quêtes.',
      '📤 Partage une quête par un lien — sans fichier : qui l’ouvre en voit l’aperçu et l’ajoute d’un geste. L’import accepte aussi un lien ou un code collé.',
      '▶️ Démarrer une quête en lance une copie : celle enregistrée reste dans « Prêtes à démarrer ». Une quête en cours se modifie sans y toucher.',
      '🏳️ Une quête en cours peut être abandonnée (aucun point) mais pas terminée en avance ; elle paie à sa fin.',
      '🔭 La fiche d’une quête montre tout : étapes faites, celle en cours, celles à venir avec leurs dates, et la prochaine question. Une liste « À venir » couvre la semaine.',
      '↩️ Une tâche de quête tout juste cochée peut être annulée pendant 5 minutes.',
      '✨ L’emoji des tâches se remplit pendant la saisie ; l’éditeur de question est plus clair.',
    ],
    '1.21.0': [
      '🗓️ Nouvel onglet Agenda : planifie un objectif par étapes d’un ou plusieurs jours, chacune avec ses tâches, puis lance-le le jour de ton choix.',
      '🧭 Une étape peut se terminer par une question dont la réponse décide de la suite — ton objectif peut se ramifier.',
      '🏁 Des points seulement : +5 la tâche (+1 en retard), +10 l’étape sans faute, et une grosse récompense à la fin de l’objectif. Ni boost, ni pause, ni pénalité.',
      '🏅 Six nouveaux badges. L’onglet se masque depuis les Réglages.',
    ],
    '1.20.0': [
      '⏸️ Pauses : arrête tes moments quelques heures quand la routine change — ceux qui tombent dedans sont laissés de côté, sans rien coûter.',
      '🎁 Gagne une pause tous les 150 points, garde-en trois au plus, utilise une à trois d’un coup (3 h chacune). Le compte et les détails sont dans la barre du haut.',
    ],
    '1.19.0': [
      '💙 Après trois ratés d’affilée, une petite carte chaleureuse t’accueille dans la journée — pas de conseil, juste de la douceur.',
      '⚡ Un nouveau boost s’annonce dans une fenêtre qui l’explique ; touche OK ou n’importe où à côté pour fermer.',
    ],
    '1.18.0': [
      '📌 Un moment ponctuel peut être ajouté autant de fois que tu veux, même si une autre copie est en attente.',
      '💾 Enregistrer un prédéfini par-dessus un autre de même emoji et nom demande confirmation avant de le remplacer.',
    ],
    '1.17.2': ['🐛 Un moment ponctuel déjà fait ne bloque plus son ajout plus tard ; seul un moment encore en attente le fait.'],
    '1.17.1': ['🐛 Le boost « passage difficile » se déclenche maintenant même si l’appli était fermée au moment des ratés.'],
    '1.17.0': [
      '⚡ L’annonce du boost est plus visible : notification colorée avec son et vibration, et un raccourci « Voir » vers les règles.',
      '👉 Le bandeau « boost actif » est maintenant cliquable et montre les règles.',
    ],
    '1.16.2': ['👉 Glisse à gauche ou à droite sur les badges pour changer de page.'],
    '1.16.1': ['💨 Le badge « Mains rapides » devient « Flash ».'],
    '1.16.0': [
      '⚡ Après trois ratés d’affilée, un boost de 12 h : chaque point gagné vaut +50 %.',
      '🩹 « Fait en retard » ne rend plus qu’un quart des points ; le raté compte toujours.',
      '💨 Les badges « en avance » parlent de rapidité, et sont renommés en ce sens.',
    ],
    '1.15.0': [
      '📋 Nouvel onglet Moments : tes moments, suggestions et prédéfinis y vivent ; Réglages garde les réglages.',
      '📅 Les moments ponctuels prévus demain apparaissent sous « À venir ».',
      '🩹 Moment raté ? « Fait en retard » dans la journée lève la pénalité pour un quart des points.',
      '🏅 Dix nouveaux badges, par pages.',
      '🕰️ Les conseils peuvent proposer de déplacer un moment à l’heure où tu le fais vraiment — seulement quand le schéma est net.',
      '💙 Un mot d’encouragement après trois ratés d’affilée.',
    ],
    '1.14.0': [
      '✏️ Les moments prédéfinis peuvent maintenant être modifiés ou créés depuis Réglages, pas seulement enregistrés depuis l’ajout rapide.',
      '➕💾 Le bouton Ajouter montre aussi une icône d’enregistrement quand « Enregistrer comme prédéfini » est cochée.',
    ],
    '1.13.0': [
      '⭐ Enregistre un moment ponctuel comme prédéfini et rajoute-le en un geste ; gère-les dans Réglages.',
      '🔒 Deux moments ne peuvent plus partager le même emoji et nom — sauf un récurrent et un ponctuel, désormais comptés ensemble dans Progrès.',
    ],
    '1.12.0': [
      '💾 Les sauvegardes écrasent un seul fichier par défaut ; les fichiers datés sont à une case du bouton.',
      '↩️ Un moment ponctuel tout juste ajouté peut être annulé pendant 10 secondes, sans coût.',
    ],
    '1.11.0': [
      '📋 La note de mise à jour liste toutes les versions passées, et peut être masquée depuis la note.',
      '🎨 Relancer la configuration montre ce qui change : vert nouveau, orange déplacé, rouge retiré.',
      '✅ La configuration ne s’applique qu’en touchant « Commencer ma journée ».',
    ],
    '1.10.1': ['🎯 La configuration guidée ne suggère que les moments qui correspondent à tes réponses.'],
    '1.10.0': ['🧭 Nouvelle configuration guidée : quelques questions, et tes premiers moments sont placés dans ta journée.'],
    '1.9.0': ['🔄 Vérification des mises à jour plus fluide.', '📝 Cette note « nouveautés » après chaque mise à jour.'],
    '1.8.4': ['🔔 Les rappels en arrière-plan tiennent de nouveau une semaine entière.'],
    '1.8.3': ['🐛 Correction du mode des créneaux horaires qui ne s’enregistrait pas.'],
    '1.8.2': ['📌 Moments ponctuels pour plus tard aujourd’hui ou demain.', '⏱️ Créneaux en début + durée.'],
    '1.8.1': ['🔔 Rappels en arrière-plan plus fiables.'],
  },
};

export function compareVersions(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}

// Notes for every release after `from` up to and including `to`, newest
// first, so a user who skipped versions sees them all. `to` is always
// listed, with an empty line list if it has no entry.
export function versionsSince(from, to, lang) {
  const notes = CHANGELOG[lang] || CHANGELOG.en;
  const known = Object.keys(CHANGELOG.en)
    .filter((v) => compareVersions(v, to) <= 0 && (!from || compareVersions(v, from) > 0))
    .sort(compareVersions).reverse();
  if (!known.includes(to)) known.unshift(to);
  return known.map((v) => ({ v, lines: notes[v] || CHANGELOG.en[v] || [] }));
}

// The `n` latest releases up to and including `to`, newest first: the
// "What's new" list in Setup.
export function recentVersions(to, lang, n) {
  return versionsSince('', to, lang).slice(0, n);
}

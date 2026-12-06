(function () {
  "use strict";

  const LANGUAGE_KEY = "edu-ebook-reader:language";
  const TRANSLATIONS = {
    en: {
      languageLabel: "Language",
      installTitle: "Install the application on your device",
      installSubtitle: "Open educational books and notes locally, with basic safety, an offline app shell and support for mobile, tablet and desktop use.",
      installButton: "Install application",
      openWithoutInstall: "Open without installing",
      installInfo: "Installation information",
      androidStep1: "Press “Install application”.",
      androidStep2: "In the prompt, press Install.",
      androidStep3: "Open Edu Ebook Reader from the new icon on the home screen.",
      androidStep4: "If no prompt appears, open the Chrome menu and choose Add to Home screen or Install app.",
      iosStep1: "Open the page in Safari.",
      iosStep2: "Tap the Share button.",
      iosStep3: "Choose Add to Home Screen.",
      iosStep4: "Tap Add to place the icon on the home screen.",
      desktopTitle: "Desktop",
      desktopStep1: "Open the page with Chrome or Edge.",
      desktopStep2: "Press “Install application”.",
      desktopStep3: "If no prompt appears, use the install icon in the address bar or the browser menu.",
      desktopStep4: "After installation, open the app from the Start Menu, Dock or desktop.",
      authorTitle: "Author",
      swError: "The offline app shell could not be enabled in this environment.",
      installedButton: "Application installed",
      installedStatus: "You can open Edu Ebook Reader from the device icon.",
      iosButton: "iPhone / iPad instructions",
      iosStatus: "Safari: Share → Add to Home Screen. Then it opens like an app from the home screen.",
      fileButton: "Requires local server",
      fileStatus: "Installing as an app requires the optional local server. Double-click start-windows.cmd (requires Node.js 22 or newer), then choose Install. You can already read books from index.html.",
      insecureButton: "Use local server or HTTPS",
      insecureStatus: "Installation requires a secure origin (http://127.0.0.1 via start-windows.cmd, or HTTPS). It does not work over ordinary insecure HTTP.",
      defaultStatus: "Press the install button. If no prompt appears, use the instructions for your device.",
      promptReadyButton: "Install application",
      promptReadyStatus: "The app is ready to install on this device.",
      appInstalledButton: "Installed",
      appInstalledStatus: "Installation completed.",
      acceptedStatus: "Installation started.",
      dismissedStatus: "Installation cancelled.",
      iosClickStatus: "On iPhone/iPad: tap Share, then Add to Home Screen.",
      fileClickStatus: "Start the optional local server with start-windows.cmd (Node.js 22 or newer), then open Install again. You can already use index.html without installing.",
      insecureClickStatus: "Open the app from start-windows.cmd (127.0.0.1) or HTTPS, then press install again.",
      fallbackStatus: "Android/Chrome: menu → Add to Home screen. Desktop/Chrome or Edge: menu → Install app."
    },
    el: {
      languageLabel: "Γλώσσα",
      installTitle: "Εγκατάσταση της εφαρμογής στη συσκευή",
      installSubtitle: "Ανοίγει εκπαιδευτικά βιβλία και σημειώσεις τοπικά, με βασική ασφάλεια, offline app shell και υποστήριξη για κινητό, tablet και υπολογιστή.",
      installButton: "Εγκατάσταση εφαρμογής",
      openWithoutInstall: "Άνοιγμα χωρίς εγκατάσταση",
      installInfo: "Πληροφορίες εγκατάστασης",
      androidStep1: "Πάτησε “Εγκατάσταση εφαρμογής”.",
      androidStep2: "Στο παράθυρο που θα εμφανιστεί, πάτησε Install ή Εγκατάσταση.",
      androidStep3: "Άνοιξε το Edu Ebook Reader από το νέο εικονίδιο στην αρχική οθόνη.",
      androidStep4: "Αν δεν εμφανιστεί παράθυρο, άνοιξε το μενού του Chrome και πάτησε Add to Home screen ή Install app.",
      iosStep1: "Άνοιξε τη σελίδα με Safari.",
      iosStep2: "Πάτησε το κουμπί Share.",
      iosStep3: "Διάλεξε Add to Home Screen.",
      iosStep4: "Πάτησε Add για να εμφανιστεί το εικονίδιο στην αρχική οθόνη.",
      desktopTitle: "Υπολογιστής",
      desktopStep1: "Άνοιξε τη σελίδα με Chrome ή Edge.",
      desktopStep2: "Πάτησε “Εγκατάσταση εφαρμογής”.",
      desktopStep3: "Αν δεν εμφανιστεί παράθυρο, πάτησε το εικονίδιο εγκατάστασης στη γραμμή διεύθυνσης ή το μενού του browser.",
      desktopStep4: "Μετά την εγκατάσταση, άνοιξε την εφαρμογή από το Start Menu, το Dock ή την επιφάνεια εργασίας.",
      authorTitle: "Δημιουργός",
      swError: "Το offline app shell δεν ενεργοποιήθηκε σε αυτό το περιβάλλον.",
      installedButton: "Η εφαρμογή είναι εγκατεστημένη",
      installedStatus: "Μπορείς να ανοίγεις το Edu Ebook Reader από το εικονίδιο της συσκευής.",
      iosButton: "Οδηγίες για iPhone / iPad",
      iosStatus: "Safari: Share → Add to Home Screen. Μετά ανοίγει σαν εφαρμογή από την αρχική οθόνη.",
      fileButton: "Απαιτεί τοπικό διακομιστή",
      fileStatus: "Η εγκατάσταση ως εφαρμογή απαιτεί τον προαιρετικό τοπικό διακομιστή. Κάντε διπλό κλικ στο start-windows.cmd (χρειάζεται Node.js 22 ή νεότερο) και επιλέξτε Εγκατάσταση. Μπορείτε ήδη να διαβάζετε βιβλία από το index.html.",
      insecureButton: "Χρήση τοπικού διακομιστή ή HTTPS",
      insecureStatus: "Η εγκατάσταση απαιτεί ασφαλή προέλευση (http://127.0.0.1 μέσω start-windows.cmd, ή HTTPS). Δεν λειτουργεί από απλό μη ασφαλές HTTP.",
      defaultStatus: "Πάτησε το κουμπί εγκατάστασης. Αν δεν εμφανιστεί παράθυρο, χρησιμοποίησε τις οδηγίες για τη συσκευή σου.",
      promptReadyButton: "Εγκατάσταση εφαρμογής",
      promptReadyStatus: "Η εφαρμογή είναι έτοιμη για εγκατάσταση σε αυτή τη συσκευή.",
      appInstalledButton: "Εγκαταστάθηκε",
      appInstalledStatus: "Η εγκατάσταση ολοκληρώθηκε.",
      acceptedStatus: "Η εγκατάσταση ξεκίνησε.",
      dismissedStatus: "Η εγκατάσταση ακυρώθηκε.",
      iosClickStatus: "Σε iPhone/iPad: πάτησε Share και μετά Add to Home Screen.",
      fileClickStatus: "Ξεκινήστε τον προαιρετικό τοπικό διακομιστή με το start-windows.cmd (Node.js 22 ή νεότερο) και ανοίξτε ξανά την Εγκατάσταση. Μπορείτε ήδη να χρησιμοποιείτε το index.html χωρίς εγκατάσταση.",
      insecureClickStatus: "Άνοιξε την εφαρμογή από το start-windows.cmd (127.0.0.1) ή από HTTPS και ξαναπάτησε εγκατάσταση.",
      fallbackStatus: "Android/Chrome: μενού → Add to Home screen. Υπολογιστής/Chrome ή Edge: μενού → Install app."
    }
  };

  let deferredInstallPrompt = null;
  let language = loadLanguage();

  const installButton = document.getElementById("installAppButton");
  const languageSelect = document.getElementById("installLanguageSelect");
  const status = document.getElementById("installStatus");

  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (location.protocol !== 'file:') { const link=document.createElement('link'); link.rel='manifest'; link.href='./manifest.webmanifest'; document.head.append(link); }
  const isFileMode = location.protocol === "file:";
  const isInstallContext = window.isSecureContext && !isFileMode;
  if (location.protocol === 'file:') {
    const note = document.createElement('div'); note.setAttribute('role', 'note'); note.dataset.fileModeNotice = 'install';
    const texts = {
      en: 'Installing as an app needs the optional local server. Double-click start-windows.cmd (requires Node.js 22 or newer), then choose Install. You can already read books from index.html.',
      el: 'Η εγκατάσταση ως εφαρμογή χρειάζεται τον προαιρετικό τοπικό διακομιστή. Κάντε διπλό κλικ στο start-windows.cmd (χρειάζεται Node.js 22 ή νεότερο) και επιλέξτε Εγκατάσταση. Μπορείτε ήδη να διαβάζετε βιβλία από το index.html.'
    };
    for (const lang of ['en', 'el']) { const p = document.createElement('p'); p.lang = lang; p.textContent = texts[lang]; note.append(p); }
    document.body.prepend(note);
  }

  languageSelect.addEventListener("change", () => {
    language = languageSelect.value === "el" ? "el" : "en";
    saveLanguage();
    applyTranslations();
    setInitialInstallState();
  });

  applyTranslations();

  if ("serviceWorker" in navigator && isInstallContext) {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {
      setStatus(t("swError"));
    });
  }

  setInitialInstallState();

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installButton.disabled = false;
    installButton.textContent = t("promptReadyButton");
    setStatus(t("promptReadyStatus"));
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installButton.disabled = true;
    installButton.textContent = t("appInstalledButton");
    setStatus(t("appInstalledStatus"));
  });

  installButton.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const result = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      setStatus(result.outcome === "accepted" ? t("acceptedStatus") : t("dismissedStatus"));
      return;
    }

    if (isIos) {
      setStatus(t("iosClickStatus"));
      return;
    }

    if (isFileMode) {
      setStatus(t("fileClickStatus"));
      return;
    }

    if (!isInstallContext) {
      setStatus(t("insecureClickStatus"));
      return;
    }

    setStatus(t("fallbackStatus"));
  });

  function setInitialInstallState() {
    if (isStandalone) {
      installButton.textContent = t("installedButton");
      installButton.disabled = true;
      setStatus(t("installedStatus"));
    } else if (isIos) {
      installButton.textContent = t("iosButton");
      installButton.disabled = false;
      setStatus(t("iosStatus"));
    } else if (isFileMode) {
      installButton.textContent = t("fileButton");
      installButton.disabled = true;
      setStatus(t("fileStatus"));
    } else if (!isInstallContext) {
      installButton.textContent = t("insecureButton");
      installButton.disabled = false;
      setStatus(t("insecureStatus"));
    } else {
      installButton.textContent = t("installButton");
      installButton.disabled = false;
      setStatus(t("defaultStatus"));
    }
  }

  function loadLanguage() {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      return saved === "el" ? "el" : "en";
    } catch (_) {
      return "en";
    }
  }

  function saveLanguage() {
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch (_) {
      // Language still applies for this session.
    }
  }

  function t(key) {
    return (TRANSLATIONS[language] && TRANSLATIONS[language][key]) || TRANSLATIONS.en[key] || key;
  }

  function applyTranslations() {
    languageSelect.value = language;
    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((node) => {
      node.setAttribute("aria-label", t(node.dataset.i18nAria));
    });
  }

  function setStatus(message) {
    status.textContent = message;
  }
})();

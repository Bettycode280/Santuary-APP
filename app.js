import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2UkQFOBFBa40L2WjrCgCYcIt2TYACJs4",
  authDomain: "santuary-app.firebaseapp.com",
  projectId: "santuary-app",
  storageBucket: "santuary-app.firebasestorage.app",
  messagingSenderId: "237324961926",
  appId: "1:237324961926:web:e842c4d073d5b682722907",
  measurementId: "G-HR49HZJH4P"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const prayerForm = document.getElementById("prayer-form");
const prayerText = document.getElementById("prayer-text");
const prayerPrivate = document.getElementById("prayer-private");
const prayerStatus = document.getElementById("prayer-status");

const appointmentForm = document.getElementById("appointment-form");
const apptName = document.getElementById("appt-name");
const apptEmail = document.getElementById("appt-email");
const apptStart = document.getElementById("appt-start");
const apptTz = document.getElementById("appt-tz");
const appointmentStatus = document.getElementById("appointment-status");

const loginForm = document.getElementById("login-form");
const leaderEmail = document.getElementById("leader-email");
const leaderPassword = document.getElementById("leader-password");
const logoutBtn = document.getElementById("logout-btn");
const leaderDashboard = document.getElementById("leader-dashboard");
const leaderStatus = document.getElementById("leader-status");
const prayerList = document.getElementById("prayer-list");
const appointmentList = document.getElementById("appointment-list");

prayerForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  prayerStatus.textContent = "Submitting...";
  try {
    await addDoc(collection(db, "prayerRequests"), {
      requestText: prayerText.value.trim(),
      isPrivate: Boolean(prayerPrivate.checked),
      status: "new",
      createdAt: serverTimestamp()
    });
    prayerForm.reset();
    prayerStatus.textContent = "Prayer request received.";
  } catch (err) {
    prayerStatus.textContent = `Could not submit request: ${err.message}`;
  }
});

appointmentForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  appointmentStatus.textContent = "Booking...";
  try {
    await addDoc(collection(db, "appointments"), {
      requesterName: apptName.value.trim(),
      requesterEmail: apptEmail.value.trim(),
      requestedStart: apptStart.value,
      timeZone: apptTz.value.trim() || "UTC",
      status: "pending",
      createdAt: serverTimestamp()
    });
    appointmentForm.reset();
    appointmentStatus.textContent = "Appointment request sent.";
  } catch (err) {
    appointmentStatus.textContent = `Could not book appointment: ${err.message}`;
  }
});

loginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  leaderStatus.textContent = "Signing in...";
  try {
    await signInWithEmailAndPassword(auth, leaderEmail.value.trim(), leaderPassword.value);
    loginForm.reset();
  } catch (err) {
    leaderStatus.textContent = `Sign-in failed: ${err.message}`;
  }
});

logoutBtn?.addEventListener("click", async () => {
  await signOut(auth);
});

async function checkIsAdmin(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() && snap.data().role === "admin";
}

async function loadLeaderQueues() {
  prayerList.innerHTML = "";
  appointmentList.innerHTML = "";

  const prayersSnap = await getDocs(collection(db, "prayerRequests"));
  prayersSnap.forEach((docSnap) => {
    const data = docSnap.data();
    const li = document.createElement("li");
    li.textContent = `[${data.status}] ${data.requestText}${data.isPrivate ? " (Private)" : ""}`;
    prayerList.appendChild(li);
  });

  const apptsSnap = await getDocs(collection(db, "appointments"));
  apptsSnap.forEach((docSnap) => {
    const data = docSnap.data();
    const li = document.createElement("li");
    li.textContent = `${data.requesterName} (${data.requesterEmail}) — ${data.requestedStart} [${data.status}] `;

    const approveBtn = document.createElement("button");
    approveBtn.textContent = "Confirm";
    approveBtn.addEventListener("click", async () => {
      await updateDoc(doc(db, "appointments", docSnap.id), { status: "confirmed" });
      await loadLeaderQueues();
    });

    li.appendChild(approveBtn);
    appointmentList.appendChild(li);
  });
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    leaderDashboard.hidden = true;
    loginForm.hidden = false;
    leaderStatus.textContent = "Signed out.";
    return;
  }

  const admin = await checkIsAdmin(user.uid);
  if (!admin) {
    leaderDashboard.hidden = true;
    loginForm.hidden = false;
    leaderStatus.textContent = "Signed in, but this account does not have admin role in Firestore.";
    return;
  }

  loginForm.hidden = true;
  leaderDashboard.hidden = false;
  leaderStatus.textContent = `Signed in as leader (${user.email}).`;
  await loadLeaderQueues();
});

const BIBLE_BOOKS = [
    { id: "genesis", name: "Genesis", chapters: 50 },
    { id: "exodus", name: "Exodus", chapters: 40 },
    { id: "leviticus", name: "Leviticus", chapters: 27 },
    { id: "numbers", name: "Numbers", chapters: 36 },
    { id: "deuteronomy", name: "Deuteronomy", chapters: 34 },
    { id: "joshua", name: "Joshua", chapters: 24 },
    { id: "judges", name: "Judges", chapters: 21 },
    { id: "ruth", name: "Ruth", chapters: 4 },
    { id: "1samuel", name: "1 Samuel", chapters: 31 },
    { id: "2samuel", name: "2 Samuel", chapters: 24 },
    { id: "1kings", name: "1 Kings", chapters: 22 },
    { id: "2kings", name: "2 Kings", chapters: 25 },
    { id: "1chronicles", name: "1 Chronicles", chapters: 29 },
    { id: "2chronicles", name: "2 Chronicles", chapters: 36 },
    { id: "ezra", name: "Ezra", chapters: 10 },
    { id: "nehemiah", name: "Nehemiah", chapters: 13 },
    { id: "esther", name: "Esther", chapters: 10 },
    { id: "job", name: "Job", chapters: 42 },
    { id: "psalms", name: "Psalms", chapters: 150 },
    { id: "proverbs", name: "Proverbs", chapters: 31 },
    { id: "ecclesiastes", name: "Ecclesiastes", chapters: 12 },
    { id: "songofsolomon", name: "Song of Solomon", chapters: 8 },
    { id: "isaiah", name: "Isaiah", chapters: 66 },
    { id: "jeremiah", name: "Jeremiah", chapters: 52 },
    { id: "lamentations", name: "Lamentations", chapters: 5 },
    { id: "ezekiel", name: "Ezekiel", chapters: 48 },
    { id: "daniel", name: "Daniel", chapters: 12 },
    { id: "hosea", name: "Hosea", chapters: 14 },
    { id: "joel", name: "Joel", chapters: 3 },
    { id: "amos", name: "Amos", chapters: 9 },
    { id: "obadiah", name: "Obadiah", chapters: 1 },
    { id: "jonah", name: "Jonah", chapters: 4 },
    { id: "micah", name: "Micah", chapters: 7 },
    { id: "nahum", name: "Nahum", chapters: 3 },
    { id: "habakkuk", name: "Habakkuk", chapters: 3 },
    { id: "zephaniah", name: "Zephaniah", chapters: 3 },
    { id: "haggai", name: "Haggai", chapters: 2 },
    { id: "zechariah", name: "Zechariah", chapters: 14 },
    { id: "malachi", name: "Malachi", chapters: 4 },
    { id: "matthew", name: "Matthew", chapters: 28 },
    { id: "mark", name: "Mark", chapters: 16 },
    { id: "luke", name: "Luke", chapters: 24 },
    { id: "john", name: "John", chapters: 21 },
    { id: "acts", name: "Acts", chapters: 28 },
    { id: "romans", name: "Romans", chapters: 16 },
    { id: "1corinthians", name: "1 Corinthians", chapters: 16 },
    { id: "2corinthians", name: "2 Corinthians", chapters: 13 },
    { id: "galatians", name: "Galatians", chapters: 6 },
    { id: "ephesians", name: "Ephesians", chapters: 6 },
    { id: "philippians", name: "Philippians", chapters: 4 },
    { id: "colossians", name: "Colossians", chapters: 4 },
    { id: "1thessalonians", name: "1 Thessalonians", chapters: 5 },
    { id: "2thessalonians", name: "2 Thessalonians", chapters: 3 },
    { id: "1timothy", name: "1 Timothy", chapters: 6 },
    { id: "2timothy", name: "2 Timothy", chapters: 4 },
    { id: "titus", name: "Titus", chapters: 3 },
    { id: "philemon", name: "Philemon", chapters: 1 },
    { id: "hebrews", name: "Hebrews", chapters: 13 },
    { id: "james", name: "James", chapters: 5 },
    { id: "1peter", name: "1 Peter", chapters: 5 },
    { id: "2peter", name: "2 Peter", chapters: 3 },
    { id: "1john", name: "1 John", chapters: 5 },
    { id: "2john", name: "2 John", chapters: 1 },
    { id: "3john", name: "3 John", chapters: 1 },
    { id: "jude", name: "Jude", chapters: 1 },
    { id: "revelation", name: "Revelation", chapters: 22 }
];

const FALLBACK_REFLECTIONS = [
    {
        en: {
            verse: "He sent his word, and healed them, and delivered them from their destructions.",
            ref: "Psalm 107:20 (KJV)",
            message: "God's Word brings restoration, strength, and peace even in seasons of waiting. Hold fast to His promises today.",
            prayer: "Lord, speak Your healing Word into every weary place in my heart, mind, and body, and fill me with Your peace. Amen."
        },
        es: {
            verse: "Envió su palabra, y los sanó, y los libró de su ruina.",
            ref: "Salmo 107:20 (RVR1909)",
            message: "La Palabra de Dios trae restauración, fortaleza y paz aun en tiempos de espera.",
            prayer: "Señor, envía Tu Palabra de sanidad a mi corazón y a mi vida, y lléname de Tu paz. Amén."
        },
        fr: {
            verse: "Il envoya sa parole et les guérit, il les fit échapper de la fosse.",
            ref: "Psaume 107:20 (LSG)",
            message: "La Parole de Dieu apporte la guérison, la force et la paix au cœur de chaque épreuve.",
            prayer: "Seigneur, envoie Ta Parole de guérison dans mon âme et mon corps, et remplis-moi de Ta paix. Amen."
        }
    }
];

const PANEL_TITLES = {
    wordsPanel: "Words & Bible",
    "panel-prayer-request": "Prayer Request",
    sermonsPanel: "Sermons",
    "panel-testimonies": "Testimonies",
    "panel-donations": "Global Evangelism",
    "panel-kids-corner": "Kids Corner"
};

const WORD_TAB_ORDER = ["bible", "message", "prayer"];
let appData = { reflections: [], songs: [] };
let currentIndex = 0;

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function getCurrentDateTimeStamp() {
    const now = new Date();
    const date = now.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
    const time = now.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
    });
    return { date, time };
}

function syncPanelGoldTitles() {
    Object.entries(PANEL_TITLES).forEach(([panelId, title]) => {
        const panel = document.getElementById(panelId);
        if (!panel) return;
        const heading = panel.querySelector(".panel-header h2") || panel.querySelector("h2");
        if (heading) {
            heading.textContent = title;
            heading.classList.add("panel-title-sole", "glitter-gold-title");
        }
    });
}

function getMergedContent() {
    let customReflections = [];
    let customSongs = [];

    try {
        const saved = JSON.parse(localStorage.getItem("sanctuaryAdminData") || "{}");
        if (Array.isArray(saved.reflections)) customReflections = saved.reflections;
        if (Array.isArray(saved.songs)) customSongs = saved.songs;
    } catch {}

    const baseReflections = Array.isArray(appData.reflections) && appData.reflections.length
        ? appData.reflections
        : FALLBACK_REFLECTIONS;

    return {
        reflections: [...baseReflections, ...customReflections],
        songs: [...(appData.songs || []), ...customSongs]
    };
}

function setMenuOpen(open) {
    const menu = document.getElementById("mainNavMenu");
    const btn = document.getElementById("mainMenuBtn");
    if (!menu || !btn) return;
    menu.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
}

function selectMainPanel(panelId) {
    document.querySelectorAll(".menu-choice[data-panel]").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.panel === panelId);
    });

    document.querySelectorAll(".panels-layout > .glass-panel").forEach(panel => {
        const isMatch = panel.id === panelId;
        panel.classList.toggle("active", isMatch);
        if (isMatch) {
            panel.removeAttribute("hidden");
            panel.hidden = false;
        } else {
            panel.setAttribute("hidden", "");
            panel.hidden = true;
        }
    });

    const indicator = document.getElementById("activePanelIndicator");
    if (indicator && PANEL_TITLES[panelId]) {
        indicator.textContent = PANEL_TITLES[panelId];
    }

    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function selectWordTab(tabName) {
    selectMainPanel("wordsPanel");

    document.querySelectorAll(".sub-tab").forEach(btn => {
        const active = btn.dataset.wordTab === tabName;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
    });

    document.querySelectorAll(".word-view").forEach(view => {
        const isMatch = view.id === tabName;
        view.classList.toggle("active", isMatch);
        if (isMatch) {
            view.removeAttribute("hidden");
            view.hidden = false;
        } else {
            view.setAttribute("hidden", "");
            view.hidden = true;
        }
    });
}

function stepWordTab(delta) {
    const activeBtn = document.querySelector(".sub-tab.active");
    const currentTab = activeBtn?.dataset.wordTab || "bible";
    const idx = WORD_TAB_ORDER.indexOf(currentTab);
    const nextIdx = (idx + delta + WORD_TAB_ORDER.length) % WORD_TAB_ORDER.length;
    selectWordTab(WORD_TAB_ORDER[nextIdx]);
}

function renderReflection() {
    const { reflections } = getMergedContent();
    const lang = document.getElementById("langSelect")?.value || "en";

    const verseText = document.getElementById("verseText");
    const verseRef = document.getElementById("verseRef");
    const messageText = document.getElementById("messageText");
    const prayerText = document.getElementById("prayerText");

    if (!reflections.length) return;

    if (currentIndex >= reflections.length) currentIndex = 0;
    const item = reflections[currentIndex];
    const entry = item[lang] || item.en || Object.values(item)[0];
    if (!entry) return;

    if (verseText) verseText.textContent = entry.verse || "";
    if (verseRef) verseRef.textContent = entry.ref || "";
    if (messageText) messageText.textContent = entry.message || "";
    if (prayerText) prayerText.textContent = entry.prayer || "";
}

function getBibleVersionCode() {
    const bibleLang = document.getElementById("bibleLangSelect")?.value;
    const globalLang = document.getElementById("langSelect")?.value || "en";
    const lang = bibleLang || globalLang;

    if (lang === "es") return "es-rvr1909";
    if (lang === "fr") return "fr-lsg";
    return "en-kjv";
}const GATEWAY_LANG_DEFAULTS = {
    en: "KJV",
    es: "RVR1909",
    fr: "LSG",
    de: "LUT",
    pt: "ARA",
    ru: "RUSV",
    cs: "B21",
    ar: "ERV-AR",
    zh: "CUV",
    ja: "JLB",
    ko: "KLB",
    tl: "ASND"
};

function syncGatewayVersionWithLang() {
    const bibleLangSelect = document.getElementById("bibleLangSelect");
    const gatewayVersionSelect = document.getElementById("bibleGatewayVersionSelect");
    if (!bibleLangSelect || !gatewayVersionSelect) return;

    const mappedVersion = GATEWAY_LANG_DEFAULTS[bibleLangSelect.value];
    if (mappedVersion) {
        gatewayVersionSelect.value = mappedVersion;
    }
}

function updateBibleGatewayLink() {
    const bookSelect = document.getElementById("bookSelect");
    const chapterSelect = document.getElementById("chapterSelect");
    const gatewayVersionSelect = document.getElementById("bibleGatewayVersionSelect");
    const linkEl = document.getElementById("bibleGatewayLink");
    if (!bookSelect || !chapterSelect || !linkEl) return;

    const bookName = bookSelect.selectedOptions[0]?.dataset.name || "Genesis";
    const chapter = chapterSelect.value || "1";
    const fallbackVersion = (typeof getBibleVersionCode === "function"
        ? getBibleVersionCode().split("-")[1]
        : "kjv") || "kjv";
    const versionCode = (gatewayVersionSelect?.value || fallbackVersion).toUpperCase();

    linkEl.href = `https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${bookName} ${chapter}`)}&version=${encodeURIComponent(versionCode)}`;
    linkEl.textContent = "Read on Bible Gateway ↗";
}

function normalizeVerses(data) {
    if (!data) return [];
    if (Array.isArray(data)) {
        return data.map((item, idx) => ({
            verse: item.verse ?? item.verseNumber ?? idx + 1,
            text: (item.text ?? item.value ?? "").trim()
        })).filter(v => v.text);
    }
    if (Array.isArray(data.verses)) {
        return data.verses.map((item, idx) => ({
            verse: item.verse ?? item.verse_number ?? idx + 1,
            text: (item.text ?? "").trim()
        })).filter(v => v.text);
    }
    if (typeof data === "object") {
        return Object.entries(data)
            .filter(([key, val]) => !Number.isNaN(Number(key)) && val)
            .map(([key, val]) => typeof val === "string"
                ? { verse: key, text: val.trim() }
                : { verse: val.verse ?? key, text: (val.text ?? val.content ?? "").trim() }
            ).filter(v => v.text);
    }
    return [];
}

async function fetchFromJsDelivr(version, book, chapter) {
    const res = await fetch(`https://cdn.jsdelivr.net/gh/wldeh/bible-api/bibles/${version}/books/${book}/chapters/${chapter}.json`);
    if (!res.ok) return [];
    return normalizeVerses(await res.json());
}

async function fetchFromBibleApiCom(bookName, chapter, translation = "kjv") {
    const query = encodeURIComponent(`${bookName} ${chapter}`);
    const res = await fetch(`https://bible-api.com/${query}?translation=${translation}&single_chapter_book_matching=indifferent`);
    if (!res.ok) return [];
    return normalizeVerses(await res.json());
}
function renderVersesList(container, verses, noteText = "") {
    const note = noteText ? `<p style="margin-bottom: 12px;"><small>${escapeHtml(noteText)}</small></p>` : "";
    container.innerHTML = note + verses.map(v =>
        `<p style="margin-bottom: 10px;"><strong>${escapeHtml(v.verse)}.</strong> ${escapeHtml(v.text)}</p>`
    ).join("");
}
function updateBibleGatewayLink() {
    const bookSelect = document.getElementById("bookSelect");
    const chapterSelect = document.getElementById("chapterSelect");
    const gatewayVersionSelect = document.getElementById("bibleGatewayVersionSelect");
    const linkEl = document.getElementById("bibleGatewayLink");
    if (!bookSelect || !chapterSelect || !linkEl) return;

    const bookName = bookSelect.selectedOptions[0]?.dataset.name || "Genesis";
    const chapter = chapterSelect.value || "1";
    const fallbackVersion = (getBibleVersionCode().split("-")[1] || "kjv").toUpperCase();
    const versionCode = (gatewayVersionSelect?.value || fallbackVersion).toUpperCase();

    linkEl.href = `https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${bookName} ${chapter}`)}&version=${encodeURIComponent(versionCode)}`;
    linkEl.textContent = "Read on Bible Gateway ↗";
}

async function translateTextWithAI(text, targetLang, endpointUrl = "/api/translate") {
    const clean = String(text || "").trim();
    if (!clean || !targetLang || targetLang === "en") return clean;

    try {
        const res = await fetch(endpointUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: clean, targetLang })
        });
        if (!res.ok) throw new Error("Translation request failed");
        const data = await res.json();
        return data.translatedText || clean;
    } catch {
        return clean;
    }
}

function initBibleReader() {
    const bookSelect = document.getElementById("bookSelect");
    const chapterSelect = document.getElementById("chapterSelect");
    const bibleLangSelect = document.getElementById("bibleLangSelect");
    const gatewayVersionSelect = document.getElementById("bibleGatewayVersionSelect");
    const chapterContent = document.getElementById("chapterContent");
    if (!bookSelect || !chapterSelect || !chapterContent) return;

    bookSelect.innerHTML = BIBLE_BOOKS.map(b =>
        `<option value="${b.id}" data-name="${b.name}" data-chapters="${b.chapters}">${b.name}</option>`
    ).join("");

    gatewayVersionSelect?.addEventListener("change", updateBibleGatewayLink);

    function populateChapters() {
        const count = Number(bookSelect.selectedOptions[0]?.dataset.chapters || 1);
        chapterSelect.innerHTML = Array.from({ length: count }, (_, i) =>
            `<option value="${i + 1}">Chapter ${i + 1}</option>`
        ).join("");
        updateBibleGatewayLink();
        loadChapter();
    }
    bookSelect.addEventListener("change", () => {
        populateChapters();
    });

    chapterSelect.addEventListener("change", () => {
        loadChapter();
        updateBibleGatewayLink();
    });

    bibleLangSelect?.addEventListener("change", () => {
        loadChapter();
        updateBibleGatewayLink();
    });

    gatewayVersionSelect?.addEventListener("change", () => {
        updateBibleGatewayLink();
    });
    async function loadChapter() {
        const preferredVersion = getBibleVersionCode();
        const book = bookSelect.value;
        const bookName = bookSelect.selectedOptions[0]?.dataset.name || book;
        const chapter = chapterSelect.value;
        chapterContent.innerHTML = "<p>Loading chapter...</p>";

        try {
            let verses = await fetchFromJsDelivr(preferredVersion, book, chapter);
            if (verses.length) return renderVersesList(chapterContent, verses);

            if (preferredVersion !== "en-kjv") {
                verses = await fetchFromJsDelivr("en-kjv", book, chapter);
                if (verses.length) return renderVersesList(chapterContent, verses, "Showing KJV fallback for this chapter.");
            }

            const fallbackTranslation = preferredVersion === "en-kjv" ? "kjv" : "web";
            verses = await fetchFromBibleApiCom(bookName, chapter, fallbackTranslation);
            if (verses.length) return renderVersesList(chapterContent, verses, `Loaded via fallback (${fallbackTranslation.toUpperCase()}).`);

            chapterContent.innerHTML = "<p>No verses found for this chapter right now.</p>";
        } catch {
            chapterContent.innerHTML = "<p>Could not load this chapter right now.</p>";
        }
    }

    bookSelect.addEventListener("change", populateChapters);
    chapterSelect.addEventListener("change", loadChapter);
    bibleLangSelect?.addEventListener("change", loadChapter);
    populateChapters();
}

async function initApp() {
    syncPanelGoldTitles();

    const wordsPanel = document.getElementById("wordsPanel");
    if (wordsPanel) {
        wordsPanel.classList.add("active");
        wordsPanel.removeAttribute("hidden");
    }

    const mainMenuBtn = document.getElementById("mainMenuBtn");
    const mainNavMenu = document.getElementById("mainNavMenu");

    mainMenuBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = mainNavMenu?.classList.contains("open");
        setMenuOpen(!isOpen);
    });

    document.addEventListener("click", (e) => {
        if (!e.target.closest(".menu-anchor")) {
            setMenuOpen(false);
        }
    });

    document.querySelectorAll(".menu-choice[data-panel]").forEach(btn => {
        btn.addEventListener("click", () => selectMainPanel(btn.dataset.panel));
    });

    document.querySelectorAll(".sub-tab[data-word-tab]").forEach(btn => {
        btn.addEventListener("click", () => selectWordTab(btn.dataset.wordTab));
    });

    document.getElementById("prevNavBtn")?.addEventListener("click", () => stepWordTab(-1));
    document.getElementById("nextNavBtn")?.addEventListener("click", () => stepWordTab(1));

    document.getElementById("langSelect")?.addEventListener("change", () => {
        renderReflection();
        const bibleLang = document.getElementById("bibleLangSelect");
        const globalLang = document.getElementById("langSelect");
        if (bibleLang && globalLang) {
            bibleLang.value = globalLang.value;
            bibleLang.dispatchEvent(new Event("change"));
        }
    });

    initBibleReader();

    try {
        const res = await fetch("data.json");
        if (res.ok) {
            appData = await res.json();
        }
    } catch {
        // Fallback reflections used automatically
    }

    renderReflection();
}

function initSanctuaryPanels() {
    const PRIVATE_PRAYER_KEY = "sanctuary_private_prayers";
    const PUBLIC_TESTIMONY_KEY = "sanctuary_public_testimonies_v2";

    // 1. PRIVATE PRAYER REQUESTS
    const prayerForm = document.getElementById("prayer-form");
    const prayerList = document.getElementById("prayer-list");
    const togglePrayersBtn = document.getElementById("toggle-prayers-btn");
    const prayerDrawer = document.getElementById("prayer-drawer");
    const prayerCountBadge = document.getElementById("prayer-count-badge");

    let prayers = [];
    try {
        const parsed = JSON.parse(localStorage.getItem(PRIVATE_PRAYER_KEY));
        if (Array.isArray(parsed)) {
            prayers = parsed;
        } else {
            prayers = [
                { id: 1, name: "Private Request", text: "Praying for guidance, strength, and peace for my household.", count: 1 }
            ];
            localStorage.setItem(PRIVATE_PRAYER_KEY, JSON.stringify(prayers));
        }
    } catch {
        prayers = [];
    }

    function setPrayerDrawerOpen(open) {
        if (!prayerDrawer || !togglePrayersBtn) return;
        prayerDrawer.hidden = !open;
        togglePrayersBtn.setAttribute("aria-expanded", String(open));
        const labelSpan = togglePrayersBtn.querySelector("span:first-child");
        if (labelSpan) {
            labelSpan.textContent = open ? "Hide Saved Prayers" : "View Saved Prayers";
        }
    }

    if (togglePrayersBtn && prayerDrawer) {
        togglePrayersBtn.addEventListener("click", () => {
            const isOpen = !prayerDrawer.hidden;
            setPrayerDrawerOpen(!isOpen);
        });
    }

    function renderPrayers() {
        if (prayerCountBadge) {
            prayerCountBadge.textContent = String(prayers.length);
        }
        if (!prayerList) return;

        if (!prayers.length) {
            prayerList.innerHTML = `<p class="panel-subtitle" style="margin-bottom: 0;">No private prayer requests saved yet. Submit one above to view it here.</p>`;
            return;
        }

        prayerList.innerHTML = prayers.map((item, idx) => `
            <div class="feed-card">
                <div class="feed-card-header">
                    <strong>${escapeHtml(item.name || "Anonymous")}</strong>
                    <span>Private · This Device</span>
                </div>
                <p class="feed-card-body">${escapeHtml(item.text)}</p>
                <div class="card-actions">
                    <button type="button" class="pray-count-btn" data-index="${idx}">🙏 Prayed (${Number(item.count) || 1})</button>
                    <button type="button" class="remove-item-btn" data-remove-index="${idx}">Remove</button>
                </div>
            </div>
        `).join("");

        prayerList.querySelectorAll(".pray-count-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const i = Number(btn.getAttribute("data-index"));
                if (prayers[i]) {
                    prayers[i].count = (Number(prayers[i].count) || 0) + 1;
                    localStorage.setItem(PRIVATE_PRAYER_KEY, JSON.stringify(prayers));
                    renderPrayers();
                }
            });
        });

        prayerList.querySelectorAll(".remove-item-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const i = Number(btn.getAttribute("data-remove-index"));
                if (i >= 0 && i < prayers.length) {
                    prayers.splice(i, 1);
                    localStorage.setItem(PRIVATE_PRAYER_KEY, JSON.stringify(prayers));
                    renderPrayers();
                }
            });
        });
    }

    if (prayerForm) {
        prayerForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const nameInput = document.getElementById("prayer-name");
            const textInput = document.getElementById("prayer-text");
            const name = nameInput?.value.trim() || "Anonymous";
            const text = textInput?.value.trim() || "";
            if (!text) return;

            prayers.unshift({ id: Date.now(), name, text, count: 1 });
            localStorage.setItem(PRIVATE_PRAYER_KEY, JSON.stringify(prayers));
            prayerForm.reset();
            renderPrayers();
            setPrayerDrawerOpen(true);
            prayerDrawer?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
        renderPrayers();
    }

    // 2. PUBLIC TESTIMONIES
    const testimonyForm = document.getElementById("testimony-form");
    const testimonyList = document.getElementById("testimony-list");
    const testimonyCountBadge = document.getElementById("testimony-count-badge");

    const starterTestimonies = [
        {
            name: "David O.",
            title: "Restored Health & Strength",
            date: "Dec 5, 2026",
            time: "9:42 AM",
            text: "After weeks of steadfast prayer and standing on Psalm 107:20, my medical report came back completely clear. Thank You Jesus for total restoration!"
        },
        {
            name: "Grace O.",
            title: "Peace & Provision in Transition",
            date: "Dec 2, 2026",
            time: "4:15 PM",
            text: "God provided safe shelter, peace of mind, and timely help right when our household needed a fresh start."
        },
        {
            name: "Samuel M.",
            title: "Answered Prayer for Family",
            date: "Nov 28, 2026",
            time: "7:20 PM",
            text: "What seemed impossible for months turned around in a single week as we trusted the Word of God together."
        }
    ];

    let testimonies = [];
    try {
        const parsed = JSON.parse(localStorage.getItem(PUBLIC_TESTIMONY_KEY));
        testimonies = Array.isArray(parsed) && parsed.length ? parsed : starterTestimonies;
    } catch {
        testimonies = starterTestimonies;
    }

    function renderTestimonies() {
        if (testimonyCountBadge) {
            testimonyCountBadge.textContent = String(testimonies.length);
        }
        if (!testimonyList) return;

        testimonyList.innerHTML = testimonies.map(item => `
            <article class="testimony-glass-card">
                <div class="testimony-card-top">
                    <h3 class="testimony-card-title">${escapeHtml(item.title)}</h3>
                </div>
                <div class="testimony-meta-row">
                    <span class="meta-pill">👤 ${escapeHtml(item.name)}</span>
                    <span class="meta-pill meta-pill-blue">📅 ${escapeHtml(item.date || "Dec 5, 2026")}</span>
                    <span class="meta-pill meta-pill-blue">⏰ ${escapeHtml(item.time || "12:00 PM")}</span>
                </div>
                <div class="testimony-glass-scroll">${escapeHtml(item.text)}</div>
            </article>
        `).join("");
    }

    if (testimonyForm) {
        testimonyForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("testimony-name")?.value.trim() || "";
            const title = document.getElementById("testimony-title")?.value.trim() || "";
            const text = document.getElementById("testimony-text")?.value.trim() || "";
            if (!name || !title || !text) return;

            const { date, time } = getCurrentDateTimeStamp();
            testimonies.unshift({ name, title, date, time, text });
            localStorage.setItem(PUBLIC_TESTIMONY_KEY, JSON.stringify(testimonies));
            testimonyForm.reset();
            testimonyForm.scrollTop = 0;
            renderTestimonies();
            testimonyList?.scrollTo({ top: 0, behavior: "smooth" });
        });
        renderTestimonies();
    }

    // 3. GLOBAL EVANGELISM
    const evTabs = document.querySelectorAll(".evangelism-tab[data-ev-tab]");
    const evViews = document.querySelectorAll(".evangelism-view[id^='ev-']");
    const evJumpBtns = document.querySelectorAll("[data-jump-tab]");
    const customInput = document.getElementById("custom-donation");
    const donateBtn = document.getElementById("donate-btn");

    function activateEvangelismTab(tabId) {
        if (!tabId) return;

        evTabs.forEach(tab => {
            const isSelected = tab.getAttribute("data-ev-tab") === tabId;
            tab.classList.toggle("active", isSelected);
            tab.setAttribute("aria-selected", String(isSelected));
        });

        evViews.forEach(view => {
            const isMatch = view.id === tabId;
            view.classList.toggle("active", isMatch);
            if (isMatch) {
                view.removeAttribute("hidden");
                view.hidden = false;
            } else {
                view.setAttribute("hidden", "");
                view.hidden = true;
            }
        });
    }

    evTabs.forEach(tab => {
        tab.addEventListener("click", (e) => {
            e.preventDefault();
            activateEvangelismTab(tab.getAttribute("data-ev-tab"));
        });
    });

    evJumpBtns.forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            activateEvangelismTab(btn.getAttribute("data-jump-tab"));
        });
    });

    if (customInput && donateBtn) {
        customInput.addEventListener("input", () => {
            const raw = customInput.value.trim();
            const numeric = Number(raw);
            if (raw && !Number.isNaN(numeric) && numeric > 0) {
                donateBtn.textContent = `Give ${raw} (Voluntary)`;
            } else {
                donateBtn.textContent = "Submit Voluntary Donation";
            }
        });
    }

    // 3B. KIDS CORNER TOGGLE DRAWER & MOBILE YOUTUBE HANDLER
    function toggleKidsDrawer() {
        const toggleKidsBtn = document.getElementById("toggle-kids-dramas-btn");
        const kidsDrawer = document.getElementById("kids-dramas-drawer");
        const kidsStatus = document.getElementById("kids-drawer-status");
        if (!toggleKidsBtn || !kidsDrawer) return;

        const willOpen = kidsDrawer.hasAttribute("hidden");
        if (willOpen) {
            kidsDrawer.removeAttribute("hidden");
            kidsDrawer.hidden = false;
        } else {
            kidsDrawer.setAttribute("hidden", "");
            kidsDrawer.hidden = true;
        }

        toggleKidsBtn.setAttribute("aria-expanded", String(willOpen));
        const labelSpan = toggleKidsBtn.querySelector("span:first-child");
        if (labelSpan) {
            labelSpan.textContent = willOpen ? "▼ Hide Kids Bible Dramas" : "▶ Watch Free Kids Bible Dramas";
        }
        if (kidsStatus) {
            kidsStatus.textContent = willOpen ? "Open" : "3 Shows";
        }
        if (willOpen) {
            kidsDrawer.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }

    document.addEventListener("click", (e) => {
        const kidsBtn = e.target.closest("#toggle-kids-dramas-btn");
        if (kidsBtn) {
            e.preventDefault();
            toggleKidsDrawer();
            return;
        }

        const ytLink = e.target.closest(".kids-link-chip");
        if (ytLink) {
            const url = ytLink.getAttribute("href");
            if (url) {
                e.preventDefault();
                const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
                if (isMobile) {
                    window.location.href = url;
                } else {
                    const popup = window.open(url, "_blank", "noopener,noreferrer");
                    if (!popup) window.location.href = url;
                }
            }
        }
    });
}

// 4. PREACHED SERMONS
const SERMONS = [
    {
        id: "jesus-son-of-god",
        title: "Jesus Is the Son of God",
        date: "November 15, 2026",
        speaker: "Sanctuary Pulpit",
        scriptures: ["Matthew 16:13–17", "John 1:1–14", "John 20:30–31", "Colossians 1:15–20", "Hebrews 1:1–3"],
        sections: [
            {
                heading: "1. Eternal Deity Revealed, Not Merely Perceived",
                ref: "John 1:1–14 & Matthew 16:16–17",
                summary: "Scripture presents Jesus not as a late arrival or a mere teacher among prophets, but as the eternal Word through whom all things were made. Recognizing His true identity as the Messiah and Son of the living God comes by divine revelation rather than human guessing."
            },
            {
                heading: "2. The Express Image of the Father's Glory",
                ref: "Hebrews 1:1–3 & Colossians 1:15–20",
                summary: "In Christ we see the exact character of God—full of truth, grace, authority, and reconciling power. Everything in creation holds together in Him, and His supremacy calls our allegiance away from lesser loyalties."
            },
            {
                heading: "3. Living Faith That Bears Fruit",
                ref: "John 20:30–31",
                summary: "The Gospel records are written so that believing Jesus is the Christ, the Son of God, brings true life in His name. Confessing His lordship is not just an intellectual label; it anchors our hope, obedience, and witness."
            }
        ],
        closing: "Prayer & Call to Response: Lord Jesus, Son of the living God, open our eyes to behold Your glory, anchor our faith in Your Word, and lead us to walk in the life You give. Amen."
    },
    {
        id: "word-that-heals-restores",
        title: "The Word That Heals and Restores",
        date: "November 22, 2026",
        speaker: "Sanctuary Pulpit",
        scriptures: ["Psalm 107:20", "Isaiah 53:4–5", "Matthew 8:8–13", "Romans 10:17", "3 John 1:2"],
        sections: [
            {
                heading: "1. God Sends His Word Into Broken Places",
                ref: "Psalm 107:20",
                summary: "When distress, weariness, or spiritual heaviness sets in, God's Word acts as living rescue—bringing clarity, healing, and deliverance out of ruin."
            },
            {
                heading: "2. Faith That Trusts the Authority of Christ's Word",
                ref: "Matthew 8:8–10 & Romans 10:17",
                summary: "The centurion understood spiritual authority: a single spoken word from Jesus is enough. Hearing and receiving Scripture builds steady faith even when circumstances look daunting."
            },
            {
                heading: "3. Wholeness of Spirit, Soul, and Body",
                ref: "Isaiah 53:4–5 & 3 John 1:2",
                summary: "Scripture points us to Christ's redeeming work and invites us to bring our whole life—inner wounds, anxious thoughts, and physical needs—before a compassionate Father."
            }
        ],
        closing: "Prayer & Call to Response: Father, send Your healing Word into every hurting and weary place today, and steady our hearts in unshakeable trust. Amen."
    },
    {
        id: "walking-in-unshakeable-peace",
        title: "Walking in Unshakeable Peace",
        date: "November 29, 2026",
        speaker: "Sanctuary Pulpit",
        scriptures: ["John 14:27", "Philippians 4:6–7", "Isaiah 26:3", "Colossians 3:15", "1 Peter 5:7"],
        sections: [
            {
                heading: "1. A Peace the World Cannot Manufacture",
                ref: "John 14:27",
                summary: "Human calm often depends on everything going smoothly, but Christ gives a deep inner peace that external storms cannot take away."
            },
            {
                heading: "2. Trading Anxiety for Supplication and Gratitude",
                ref: "Philippians 4:6–7 & 1 Peter 5:7",
                summary: "Instead of carrying heavy cares alone, believers are invited to bring every request to God with thanksgiving, allowing His peace to guard mind and heart like a watchman."
            },
            {
                heading: "3. Keeping the Mind Fixed on God",
                ref: "Isaiah 26:3 & Colossians 3:15",
                summary: "Perfect peace grows when our thoughts stay anchored in God's faithfulness and when His peace rules as umpire in our relationships and decisions."
            }
        ],
        closing: "Prayer & Call to Response: Prince of Peace, quiet every anxious thought within us and guard our hearts and minds in Your care today. Amen."
    },
    {
        id: "light-to-the-nations",
        title: "A Light to the Nations: Living on Mission",
        date: "December 6, 2026",
        speaker: "Sanctuary Pulpit",
        scriptures: ["Matthew 28:18–20", "Acts 1:8", "Isaiah 49:6", "Matthew 5:14–16", "2 Corinthians 5:18–20"],
        sections: [
            {
                heading: "1. Sent Under Christ's Sovereign Authority",
                ref: "Matthew 28:18–20",
                summary: "The call to make disciples across nations rests on the risen Christ's complete authority and His promise to remain with His people always."
            },
            {
                heading: "2. Empowered as Witnesses Across Boundaries",
                ref: "Acts 1:8 & Isaiah 49:6",
                summary: "God's redemptive purpose reaches beyond one local circle to the ends of the earth, carried by believers strengthened by the Holy Spirit."
            },
            {
                heading: "3. Everyday Witness in Word and Compassion",
                ref: "Matthew 5:14–16 & 2 Corinthians 5:18–20",
                summary: "Faithful ministry shines through truthful proclamation and tangible care for others—reflecting Christ's reconciling grace in daily life."
            }
        ],
        closing: "Prayer & Call to Response: Lord of the harvest, make us faithful witnesses of Your grace in our homes, our city, and the nations. Amen."
    }
];

function initSermonsPanel() {
    const listEl = document.getElementById("sermon-list");
    const stageEl = document.getElementById("sermon-stage");
    if (!listEl || !stageEl || !SERMONS.length) return;

    let activeId = SERMONS[0].id;

    function renderStage(sermon) {
        stageEl.innerHTML = `
            <div class="sermon-stage-head">
                <span class="sermon-date-pill">${escapeHtml(sermon.date)}</span>
                <span class="sermon-speaker-pill">${escapeHtml(sermon.speaker)}</span>
            </div>
            <h3 class="sermon-stage-title">${escapeHtml(sermon.title)}</h3>
            <div class="sermon-scriptures">
                ${sermon.scriptures.map(ref => `<span class="scripture-chip">${escapeHtml(ref)}</span>`).join("")}
            </div>
            <div class="sermon-sections">
                ${sermon.sections.map(sec => `
                    <section class="sermon-point">
                        <h4>${escapeHtml(sec.heading)}</h4>
                        <div class="sermon-point-ref">${escapeHtml(sec.ref)}</div>
                        <p>${escapeHtml(sec.summary)}</p>
                    </section>
                `).join("")}
            </div>
            <div class="sermon-closing">${escapeHtml(sermon.closing)}</div>
        `;
        stageEl.scrollTop = 0;
    }

    function renderList() {
        listEl.innerHTML = SERMONS.map(sermon => {
            const isSelected = sermon.id === activeId;
            return `
                <button
                    type="button"
                    class="sermon-nav-card ${isSelected ? "active" : ""}"
                    data-sermon-id="${escapeHtml(sermon.id)}"
                    aria-pressed="${isSelected}"
                >
                    <span class="sermon-nav-date">${escapeHtml(sermon.date)}</span>
                    <strong class="sermon-nav-title">${escapeHtml(sermon.title)}</strong>
                    <span class="sermon-nav-refs">${escapeHtml(sermon.scriptures.slice(0, 2).join(" · "))}</span>
                </button>
            `;
        }).join("");

        listEl.querySelectorAll(".sermon-nav-card").forEach(btn => {
            btn.addEventListener("click", () => {
                const chosenId = btn.getAttribute("data-sermon-id");
                const found = SERMONS.find(s => s.id === chosenId);
                if (!found) return;
                activeId = found.id;
                renderList();
                renderStage(found);
            });
        });
    }

    renderList();
    renderStage(SERMONS[0]);
}

const AUTH_USERS_KEY = "glorywheel_demo_users_v1";
const AUTH_SESSION_KEY = "glorywheel_active_user_v1";

function initAuthModal() {
    const modal = document.getElementById("authModal");
    const form = document.getElementById("authForm");
    const tabLogin = document.getElementById("tabLoginBtn");
    const tabSignup = document.getElementById("tabSignupBtn");
    const nameWrap = document.getElementById("authNameFieldWrap");
    const nameInput = document.getElementById("authNameInput");
    const emailInput = document.getElementById("authEmailInput");
    const passwordInput = document.getElementById("authPasswordInput");
    const submitBtn = document.getElementById("authSubmitBtn");
    const subtitle = document.getElementById("authSubtitle");
    const feedback = document.getElementById("authFeedback");
    const menuAuthBtn = document.getElementById("openAuthMenuBtn");

    if (!modal || !form) return;

    let mode = "login";

    function syncSessionLabel() {
        if (!menuAuthBtn) return;
        try {
            const session = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || "null");
            menuAuthBtn.textContent = session?.name
                ? `Signed in · ${session.name}`
                : "Log In / Create Account";
        } catch {
            menuAuthBtn.textContent = "Log In / Create Account";
        }
    }

    function setFeedback(msg) {
        if (!feedback) return;
        if (!msg) {
            feedback.textContent = "";
            feedback.hidden = true;
            feedback.setAttribute("hidden", "");
        } else {
            feedback.textContent = msg;
            feedback.hidden = false;
            feedback.removeAttribute("hidden");
        }
    }

    function setMode(nextMode) {
        mode = nextMode === "signup" ? "signup" : "login";
        const isSignup = mode === "signup";

        tabLogin?.classList.toggle("active", !isSignup);
        tabLogin?.setAttribute("aria-selected", String(!isSignup));
        tabSignup?.classList.toggle("active", isSignup);
        tabSignup?.setAttribute("aria-selected", String(isSignup));

        if (nameWrap) {
            nameWrap.hidden = !isSignup;
            if (isSignup) nameWrap.removeAttribute("hidden");
            else nameWrap.setAttribute("hidden", "");
        }

        if (passwordInput) {
            passwordInput.setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
        }
        if (submitBtn) {
            submitBtn.textContent = isSignup ? "Create Account" : "Log In";
        }
        if (subtitle) {
            subtitle.textContent = isSignup
                ? "Create a new Glorywheel profile to save your preferences."
                : "Sign in to access your Glorywheel profile.";
        }
        setFeedback("");
    }

    function openModal(initialMode = "login") {
        setMode(initialMode);
        modal.hidden = false;
        modal.removeAttribute("hidden");
        modal.setAttribute("aria-hidden", "false");
        setMenuOpen(false);
    }

    function closeModal() {
        modal.hidden = true;
        modal.setAttribute("hidden", "");
        modal.setAttribute("aria-hidden", "true");
        setFeedback("");
    }

    tabLogin?.addEventListener("click", () => setMode("login"));
    tabSignup?.addEventListener("click", () => setMode("signup"));

    document.addEventListener("click", (e) => {
        if (e.target.closest("#openAuthMenuBtn")) {
            e.preventDefault();
            openModal("login");
        } else if (e.target.closest("#closeAuthModalBtn") || e.target.closest("#authGuestBtn")) {
            e.preventDefault();
            closeModal();
        } else if (e.target === modal) {
            closeModal();
        }
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = emailInput?.value.trim().toLowerCase() || "";
        const password = passwordInput?.value || "";
        const name = nameInput?.value.trim() || "";

        if (!email || !email.includes("@")) {
            setFeedback("Please enter a valid email address.");
            return;
        }
        if (password.length < 6) {
            setFeedback("Password must be at least 6 characters.");
            return;
        }

        let users = [];
        try {
            users = JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || "[]");
            if (!Array.isArray(users)) users = [];
        } catch {
            users = [];
        }

        if (mode === "signup") {
            if (!name) {
                setFeedback("Please enter your name to create an account.");
                return;
            }
            if (users.some(u => u.email === email)) {
                setFeedback("An account with this email already exists. Switch to Log In.");
                return;
            }
            users.push({ name, email, password });
            localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
            localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ name, email }));
            syncSessionLabel();
            setFeedback(`Account created for ${name}.`);
            setTimeout(closeModal, 450);
        } else {
            const matched = users.find(u => u.email === email && u.password === password);
            if (!matched) {
                setFeedback("No matching account found. Try Create Account first.");
                return;
            }
            localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ name: matched.name, email: matched.email }));
            syncSessionLabel();
            setFeedback(`Welcome back, ${matched.name}.`);
            setTimeout(closeModal, 450);
        }
    });

    syncSessionLabel();
}

try { initApp(); } catch (err) { console.error("initApp error:", err); }
try { initSanctuaryPanels(); } catch (err) { console.error("initSanctuaryPanels error:", err); }
try { initSermonsPanel(); } catch (err) { console.error("initSermonsPanel error:", err); }
try { initAuthModal(); } catch (err) { console.error("initAuthModal error:", err); }

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
}
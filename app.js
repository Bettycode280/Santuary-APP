import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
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
  onSnapshot,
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
// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 1. Wire Prayer Request form (#prayer-form in index.html)
const fbPrayerForm = document.getElementById("prayer-form");
const fbPrayerName = document.getElementById("prayer-name");
const fbPrayerText = document.getElementById("prayer-text");
const fbPrayerStatus = document.getElementById("prayer-submit-status");

fbPrayerForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = fbPrayerText?.value.trim();
  if (!text) return;
  try {
    await addDoc(collection(db, "prayerRequests"), {
      requesterName: fbPrayerName?.value.trim() || "Anonymous",
      requestText: text,
      isPrivate: true,
      status: "new",
      createdAt: serverTimestamp()
    });
    if (fbPrayerStatus) {
      fbPrayerStatus.hidden = false;
      fbPrayerStatus.textContent = "Private prayer request sent to the pastor.";
    }
  } catch (err) {
    console.error("Firestore prayer save error:", err);
    if (fbPrayerStatus) {
      fbPrayerStatus.hidden = false;
      fbPrayerStatus.textContent = "Could not send prayer request. Please try again.";
    }
  }
});
// Top of app.js — ensure these are imported from firebase/auth:
// import {
//   getAuth,
//   createUserWithEmailAndPassword,
//   signInWithEmailAndPassword,
//   sendPasswordResetEmail,
//   updateProfile,
//   onAuthStateChanged
// } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

// 2. Wire Account Modal (#authForm + Create Account + Forgot Password + Guest + Auth State)
const authBackdrop = document.getElementById("authBackdrop");
const openAuthBtn = document.getElementById("openAuthBtn") || document.getElementById("openAuthMenuBtn");
const closeAuthBtn = document.getElementById("closeAuthBtn");
const authLoginTab = document.getElementById("authLoginTab");
const authSignupTab = document.getElementById("authSignupTab");
const authNameFieldWrap = document.getElementById("authNameFieldWrap");
const authNameInput = document.getElementById("authNameInput");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const fbAuthForm = document.getElementById("authForm");
const fbAuthEmail = document.getElementById("authEmailInput");
const fbAuthPassword = document.getElementById("authPasswordInput");
const fbAuthFeedback = document.getElementById("authFeedback");
const fbForgotBtn = document.getElementById("authForgotPasswordBtn");
const authGuestBtn = document.getElementById("authGuestBtn");

function openAuthModal() {
  if (!authBackdrop) return;
  authBackdrop.hidden = false;
  authBackdrop.removeAttribute("hidden");
}

function closeAuthModal() {
  if (!authBackdrop) return;
  authBackdrop.hidden = true;
  authBackdrop.setAttribute("hidden", "");
}

function setAuthStatus(msg, isError = false) {
  if (!fbAuthFeedback) return;
  fbAuthFeedback.hidden = false;
  fbAuthFeedback.textContent = msg;
  fbAuthFeedback.style.color = isError ? "#991b1b" : "#166534";
}

function setAuthMode(signupMode) {
  authLoginTab?.classList.toggle("active", !signupMode);
  authSignupTab?.classList.toggle("active", signupMode);
  if (authNameFieldWrap) {
    authNameFieldWrap.hidden = !signupMode;
  }
  if (authSubmitBtn) {
    authSubmitBtn.textContent = signupMode ? "Create Account" : "Log In";
  }
  if (fbAuthFeedback) {
    fbAuthFeedback.hidden = true;
    fbAuthFeedback.textContent = "";
  }
}

openAuthBtn?.addEventListener("click", openAuthModal);
closeAuthBtn?.addEventListener("click", closeAuthModal);
authBackdrop?.addEventListener("click", (e) => {
  if (e.target === authBackdrop) closeAuthModal();
});

authLoginTab?.addEventListener("click", () => setAuthMode(false));
authSignupTab?.addEventListener("click", () => setAuthMode(true));

fbAuthForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fullName = authNameInput?.value.trim() || "";
  const email = fbAuthEmail?.value.trim() || "";
  const password = fbAuthPassword?.value || "";
  const isSignup =
    authSignupTab?.classList.contains("active") ||
    document.getElementById("tabSignupBtn")?.classList.contains("active");

  if (!email || !password) {
    setAuthStatus("Please enter both email and password.", true);
    return;
  }

  if (isSignup && password.length < 6) {
    setAuthStatus("Password must be at least 6 characters.", true);
    return;
  }

  if (authSubmitBtn) authSubmitBtn.disabled = true;
  setAuthStatus(isSignup ? "Creating account..." : "Signing in...");

  try {
    if (isSignup) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (fullName && cred.user) {
        await updateProfile(cred.user, { displayName: fullName });
      }
      setAuthStatus("Account created!");
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      setAuthStatus("Signed in!");
    }
    fbAuthForm.reset();
    closeAuthModal();
  } catch (err) {
    console.error("Auth submit error:", err);
    setAuthStatus(err.message || "Authentication failed.", true);
  } finally {
    if (authSubmitBtn) authSubmitBtn.disabled = false;
  }
});

fbForgotBtn?.addEventListener("click", async (e) => {
  e.preventDefault();
  const email = fbAuthEmail?.value.trim() || "";

  if (!email) {
    setAuthStatus("Enter your email address above first, then click Forgot Password.", true);
    fbAuthEmail?.focus();
    return;
  }

  fbForgotBtn.disabled = true;
  setAuthStatus("Sending password reset email...");

  try {
    await sendPasswordResetEmail(auth, email);
    setAuthStatus(`Password reset email sent to ${email}. Check your inbox and spam folder.`);
  } catch (err) {
    console.error("Forgot password error:", err);
    const friendly =
      err.code === "auth/invalid-email"
        ? "That email address format does not look valid."
        : err.code === "auth/user-not-found"
        ? "No account was found for that email address."
        : err.code === "auth/too-many-requests"
        ? "Too many reset requests. Please wait a few minutes and try again."
        : err.message || "Could not send password reset email.";
    setAuthStatus(friendly, true);
  } finally {
    fbForgotBtn.disabled = false;
  }
});

authGuestBtn?.addEventListener("click", () => {
  closeAuthModal();
});

onAuthStateChanged(auth, (user) => {
  if (openAuthBtn) {
    const labelSpan = openAuthBtn.querySelector("span");
    const displayText = user ? (user.displayName || user.email || "Account") : "Sign In";
    if (labelSpan) {
      labelSpan.textContent = displayText;
    } else {
      openAuthBtn.textContent = displayText;
    }
  }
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
  "panel-appointments": "Book Appointment",
  "panel-general-request": "General Request",
  "panel-testimonies": "Testimonies",
  "panel-donations": "Global Evangelism",
  "panel-kids-corner": "Kids Corner"
};

const WORD_TAB_ORDER = ["bible", "message", "prayer"];
let appData = { reflections: [], songs: [], sermons: [] };
let liveSermons = [];
let seenSermonIds = new Set();
let sermonInitialLoadDone = false;
let currentIndex = 0;

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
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

function formatSermonDate(val) {
  if (!val) return "Date not listed";
  if (typeof val.toDate === "function") {
    return val.toDate().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  if (typeof val.seconds === "number") {
    return new Date(val.seconds * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  const parsed = Date.parse(val);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  return String(val);
}

function getFormField(form, ids = [], names = []) {
  for (const id of ids) {
    const el = document.getElementById(id) || form?.querySelector(`#${id}`);
    if (el) return el;
  }
  for (const name of names) {
    const el = form?.querySelector(`[name="${name}"]`);
    if (el) return el;
  }
  return null;
}

function setStatusMessage(el, message, isError = false) {
  if (!el) return;
  el.hidden = false;
  el.textContent = message;
  el.style.color = isError ? "#fca5a5" : "#a7f3d0";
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
  let customSermons = [];

  try {
    const saved = JSON.parse(localStorage.getItem("sanctuaryAdminData") || "{}");
    if (Array.isArray(saved.reflections)) customReflections = saved.reflections;
    if (Array.isArray(saved.songs)) customSongs = saved.songs;
    if (Array.isArray(saved.sermons)) customSermons = saved.sermons;
  } catch {}

  const baseReflections = Array.isArray(appData.reflections) && appData.reflections.length
    ? appData.reflections
    : FALLBACK_REFLECTIONS;

  const baseSermons = Array.isArray(appData.sermons) ? appData.sermons : [];

  return {
    reflections: [...baseReflections, ...customReflections],
    songs: [...(appData.songs || []), ...customSongs],
    sermons: liveSermons.length ? liveSermons : [...baseSermons, ...customSermons]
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

// Scrollable Sermons list + New Sermon pop-up
function showNewSermonPopup(sermon) {
  const title = sermon.title || sermon.name || "New Sermon";
  const dateLabel = formatSermonDate(sermon.date || sermon.sermonDate || sermon.createdAt);

  let popup = document.getElementById("new-sermon-popup");
  if (!popup) {
    popup = document.createElement("div");
    popup.id = "new-sermon-popup";
    popup.setAttribute("role", "alert");
    popup.style.cssText = [
      "position:fixed",
      "bottom:20px",
      "right:20px",
      "z-index:9999",
      "max-width:340px",
      "padding:14px 16px",
      "border-radius:14px",
      "background:#111827",
      "color:#f8fafc",
      "border:1px solid #f5c451",
      "box-shadow:0 12px 28px rgba(0,0,0,0.45)"
    ].join(";");
    document.body.appendChild(popup);
  }

  popup.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">
      <strong style="color:#f5c451;">New Sermon Uploaded</strong>
      <button type="button" id="close-new-sermon-popup" style="background:none;border:none;color:#f8fafc;cursor:pointer;font-size:1rem;">✕</button>
    </div>
    <div><strong>${escapeHtml(title)}</strong></div>
    <div style="font-size:0.85rem;opacity:0.8;margin-top:2px;">📅 ${escapeHtml(dateLabel)}</div>
  `;
  popup.hidden = false;

  document.getElementById("close-new-sermon-popup")?.addEventListener("click", () => {
    popup.hidden = true;
  });
}

function renderSermonsList() {
  const listEl = document.getElementById("sermons-list");
  if (!listEl) return;

  listEl.style.maxHeight = "320px";
  listEl.style.overflowY = "auto";

  const { sermons } = getMergedContent();
  if (!sermons.length) {
    listEl.innerHTML = `<p class="panel-subtitle">No sermons available yet.</p>`;
    return;
  }

  listEl.innerHTML = sermons.map(s => {
    const title = s.title || s.name || "Untitled Sermon";
    const dateStr = formatSermonDate(s.date || s.sermonDate || s.createdAt);
    const notes = s.speaker || s.summary || "";
    const url = s.url || s.videoUrl || s.audioUrl || "";

    return `
      <article class="feed-card" style="margin-bottom:10px;">
        <div class="feed-card-header">
          <strong>${escapeHtml(title)}</strong>
          <span>📅 ${escapeHtml(dateStr)}</span>
        </div>
        ${notes ? `<p class="feed-card-body">${escapeHtml(notes)}</p>` : ""}
        ${url ? `<div class="card-actions"><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open Sermon ↗</a></div>` : ""}
      </article>
    `;
  }).join("");
}

function startSermonsWatcher() {
  try {
    onSnapshot(collection(db, "sermons"), (snapshot) => {
      liveSermons = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

      if (sermonInitialLoadDone) {
        snapshot.docChanges().forEach(change => {
          if (change.type === "added" && !seenSermonIds.has(change.doc.id)) {
            showNewSermonPopup(change.doc.data());
          }
        });
      }

      seenSermonIds = new Set(liveSermons.map(s => s.id));
      sermonInitialLoadDone = true;
      renderSermonsList();
    }, (err) => {
      console.error("Sermons snapshot error:", err);
      renderSermonsList();
    });
  } catch (err) {
    console.error("Could not start sermons watcher:", err);
    renderSermonsList();
  }
}

function getBibleVersionCode() {
  const bibleLang = document.getElementById("bibleLangSelect")?.value;
  const globalLang = document.getElementById("langSelect")?.value || "en";
  const lang = bibleLang || globalLang;

  if (lang === "es") return "es-rvr1909";
  if (lang === "fr") return "fr-lsg";
  return "en-kjv";
}

const GATEWAY_LANG_DEFAULTS = {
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

  function populateChapters() {
    const count = Number(bookSelect.selectedOptions[0]?.dataset.chapters || 1);
    chapterSelect.innerHTML = Array.from({ length: count }, (_, i) =>
      `<option value="${i + 1}">Chapter ${i + 1}</option>`
    ).join("");
    updateBibleGatewayLink();
    loadChapter();
  }

  bookSelect.addEventListener("change", populateChapters);
  chapterSelect.addEventListener("change", () => {
    loadChapter();
    updateBibleGatewayLink();
  });
  bibleLangSelect?.addEventListener("change", () => {
    syncGatewayVersionWithLang();
    loadChapter();
    updateBibleGatewayLink();
  });
  gatewayVersionSelect?.addEventListener("change", updateBibleGatewayLink);

  populateChapters();
}

function initSanctuaryPanels() {
  const PRIVATE_PRAYER_KEY = "sanctuary_private_prayers";
  const PUBLIC_TESTIMONY_KEY = "sanctuary_public_testimonies_v2";
  const APPOINTMENTS_KEY = "sanctuary_appointments";

  // 1. Book Appointment form & list
  const apptForm = document.getElementById("appointment-form");
  const apptList = document.getElementById("appointment-list");
  const apptStatus = document.getElementById("appointment-status");

  let appointments = [];
  try {
    const savedAppts = JSON.parse(localStorage.getItem(APPOINTMENTS_KEY));
    if (Array.isArray(savedAppts)) appointments = savedAppts;
  } catch {}

  function renderAppointments() {
    if (!apptList) return;
    if (!appointments.length) {
      apptList.innerHTML = `<p class="panel-subtitle">No appointment requests submitted yet.</p>`;
      return;
    }
    apptList.innerHTML = appointments.map(a => `
      <div class="feed-card">
        <div class="feed-card-header">
          <strong>${escapeHtml(a.requesterName || "Requester")}</strong>
          <span>${escapeHtml(a.status || "pending")}</span>
        </div>
        <p class="feed-card-body">
          Slot: <strong>${escapeHtml(a.requestedStart || "Not set")}</strong>
          ${a.timeZone ? ` (${escapeHtml(a.timeZone)})` : ""}
        </p>
        ${a.notes ? `<p class="feed-card-body">${escapeHtml(a.notes)}</p>` : ""}
      </div>
    `).join("");
  }

  if (apptForm) {
    apptForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = apptForm.querySelector('button[type="submit"]');

      const nameInput = getFormField(apptForm, ["appt-name", "appointment-name"], ["requesterName", "name"]);
      const emailInput = getFormField(apptForm, ["appt-email", "appointment-email"], ["requesterEmail", "email"]);
      const slotInput = getFormField(apptForm, ["appt-slot", "appt-date", "appointment-slot"], ["requestedStart", "slot", "date"]);
      const tzInput = getFormField(apptForm, ["appt-tz", "appointment-tz"], ["timeZone", "timezone"]);
      const notesInput = getFormField(apptForm, ["appt-notes", "appointment-notes"], ["notes", "message"]);

      const requesterName = nameInput?.value.trim() || "";
      const requesterEmail = emailInput?.value.trim() || "";
      const requestedStart = slotInput?.value.trim() || "";
      const timeZone = tzInput?.value.trim() || "";
      const notes = notesInput?.value.trim() || "";

      if (!requesterName || !requestedStart) {
        setStatusMessage(apptStatus, "Please enter your name and preferred appointment day/time.", true);
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      setStatusMessage(apptStatus, "Booking appointment...");

      const record = {
        requesterName,
        requesterEmail,
        requestedStart,
        timeZone,
        notes,
        status: "pending",
        createdAt: serverTimestamp()
      };

      try {
        await addDoc(collection(db, "appointments"), record);
        appointments.unshift({ ...record, createdAt: Date.now() });
        localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(appointments));
        apptForm.reset();
        renderAppointments();
        setStatusMessage(apptStatus, "Appointment booked and sent to Pastor Mission Control.");
      } catch (err) {
        console.error("Appointment save error:", err);
        appointments.unshift({ ...record, status: "saved locally (check connection)", createdAt: Date.now() });
        localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(appointments));
        renderAppointments();
        setStatusMessage(
          apptStatus,
          `Saved locally, but could not sync to server: ${err.message || "check Firebase config/rules"}`,
          true
        );
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
    renderAppointments();
  }

  // 2. General & Sermon Request form (#general-request-form)
  const generalReqForm = document.getElementById("general-request-form");
  const generalReqStatus = document.getElementById("general-request-status");

  if (generalReqForm) {
    generalReqForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = generalReqForm.querySelector('button[type="submit"]');

      const nameInput = getFormField(generalReqForm, ["general-req-name", "general-name"], ["requesterName", "name"]);
      const contactInput = getFormField(generalReqForm, ["general-req-contact", "general-contact"], ["contact", "email", "phone"]);
      const typeInput = getFormField(generalReqForm, ["general-req-type", "general-type"], ["requestType", "type"]);
      const messageInput = getFormField(generalReqForm, ["general-req-message", "general-message", "general-text"], ["message", "request", "text"]);

      const requesterName = nameInput?.value.trim() || "Member";
      const contact = contactInput?.value.trim() || "";
      const requestType = typeInput?.value || "general";
      const message = messageInput?.value.trim() || "";

      if (!message) {
        setStatusMessage(generalReqStatus, "Please enter your request message before submitting.", true);
        messageInput?.focus();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      setStatusMessage(generalReqStatus, "Sending request...");

      try {
        await addDoc(collection(db, "generalRequests"), {
          requesterName,
          contact,
          requestType, // "sermon" or "general"
          message,
          status: "new",
          createdAt: serverTimestamp()
        });
        generalReqForm.reset();
        setStatusMessage(
          generalReqStatus,
          requestType === "sermon"
            ? "Sermon request submitted to Pastor Mission Control."
            : "General request submitted to Pastor Mission Control."
        );
      } catch (err) {
        console.error("General request save error:", err);
        setStatusMessage(
          generalReqStatus,
          `Could not submit request: ${err.message || "check Firebase config and Firestore rules"}`,
          true
        );
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // 3. Prayer list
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
      renderPrayers();
      setPrayerDrawerOpen(true);
      prayerDrawer?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    renderPrayers();
  }

  // 4. Testimonies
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
      const nameInput = document.getElementById("testimony-name");
      const titleInput = document.getElementById("testimony-title");
      const textInput = document.getElementById("testimony-text");
      const name = nameInput?.value.trim() || "";
      const title = titleInput?.value.trim() || "";
      const text = textInput?.value.trim() || "";
      if (!name || !title || !text) return;

      const { date, time } = getCurrentDateTimeStamp();
      testimonies.unshift({ name, title, date, time, text });
      localStorage.setItem(PUBLIC_TESTIMONY_KEY, JSON.stringify(testimonies));
      testimonyForm.reset();
      renderTestimonies();
    });
    renderTestimonies();
  }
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
  initSanctuaryPanels();

  try {
    const res = await fetch("data.json");
    if (res.ok) {
      appData = await res.json();
    }
  } catch {
    // Fallback reflections used automatically
  }

  renderReflection();
  renderSermonsList();
  startSermonsWatcher();
}

initApp();
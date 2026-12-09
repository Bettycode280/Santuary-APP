import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
  getFirestore,
  collection,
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

// 2. Wire Account Modal (#authModal + Create Account + Forgot Password + Guest + Auth State)
const authBackdrop = document.getElementById("authModal") || document.getElementById("authBackdrop");
const openAuthBtn = document.getElementById("openAuthBtn") || document.getElementById("openAuthMenuBtn");
const closeAuthBtn = document.getElementById("closeAuthModalBtn") || document.getElementById("closeAuthBtn");
const authLoginTab = document.getElementById("tabLoginBtn") || document.getElementById("authLoginTab");
const authSignupTab = document.getElementById("tabSignupBtn") || document.getElementById("authSignupTab");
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
  authBackdrop.setAttribute("aria-hidden", "false");
}

function closeAuthModal() {
  if (!authBackdrop) return;
  authBackdrop.hidden = true;
  authBackdrop.setAttribute("hidden", "");
  authBackdrop.setAttribute("aria-hidden", "true");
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
  authLoginTab?.setAttribute("aria-selected", String(!signupMode));
  authSignupTab?.setAttribute("aria-selected", String(signupMode));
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
  const isSignup = Boolean(authSignupTab?.classList.contains("active"));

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

const FALLBACK_SERMONS = [
  {
    id: "sermon-anchor-holds",
    title: "The Anchor That Holds When the Floor Drops",
    scripture: "Hebrews 6:19",
    date: "2026-12-09",
    speaker: "Pastor · Glorywheel",
    summary:
      "Hope rooted in God is an anchor for the soul—steady and unmoved even when plans, timelines, or circumstances shift suddenly.",
    illustration:
      "A ship moored in rising water still feels the tide lift around its hull, yet the anchor holds it steady so it does not drift onto the rocks."
  },
  {
    id: "sermon-one-candle",
    title: "One Candle in a Heavy Room",
    scripture: "John 1:5",
    date: "2026-12-02",
    speaker: "Pastor · Glorywheel",
    summary:
      "Heavy seasons do not have the final word; one honest prayer, word of truth, or act of kindness brings real light into dark places.",
    illustration:
      "In a pitch-dark room, you do not push darkness away with your bare hands—you strike one match and the light immediately changes the space."
  },
  {
    id: "sermon-fire-refines",
    title: "Fire That Refines, Not Fire That Ruins",
    scripture: "1 Peter 1:6–7",
    date: "2026-11-25",
    speaker: "Pastor · Glorywheel",
    summary:
      "Trials test what is real and burn away distractions so your trust grows deeper, clearer, and stronger over time.",
    illustration:
      "A goldsmith applies heat not to destroy the metal, but to draw impurities to the top so the pure gold shines clearly."
  },
  {
    id: "sermon-open-hands",
    title: "Open Hands Receive More Than Clenched Fists",
    scripture: "Proverbs 11:24–25",
    date: "2026-11-18",
    speaker: "Pastor · Glorywheel",
    summary:
      "Releasing rigid control, resentment, and fear makes room for renewal, peace, and generous blessing to flow freely.",
    illustration:
      "A tightly closed fist cannot pick up or share much, while an open palm can both receive what is given and pass encouragement along."
  },
  {
    id: "sermon-sep-30-2026",
    title: "Walking by Faith in Shifting Seasons",
    scripture: "2 Corinthians 5:7",
    date: "2026-09-30",
    speaker: "Pastor · Glorywheel",
    summary:
      "Preached on September 30, 2026: trusting God's direction step by step even when the full map ahead is not yet visible.",
    illustration:
      "Car headlights only light up the next stretch of road ahead of you, not the entire highway at once—yet enough light is given to keep moving safely."
  }
];

let sermonIndex = 0;
let sermonSearchQuery = "";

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
  el.style.color = isError ? "#991b1b" : "#166534";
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

  const baseReflections =
    Array.isArray(appData.reflections) && appData.reflections.length
      ? appData.reflections
      : FALLBACK_REFLECTIONS;

  const baseSermons =
    Array.isArray(appData.sermons) && appData.sermons.length
      ? appData.sermons
      : FALLBACK_SERMONS;

  return {
    reflections: [...baseReflections, ...customReflections],
    songs: [...(appData.songs || []), ...customSongs],
    sermons: liveSermons.length ? liveSermons : [...baseSermons, ...customSermons]
  };
}

function matchesSermonQuery(sermon, rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return true;

  const title = String(sermon.title || sermon.name || "").toLowerCase();
  const isoDate = String(sermon.date || sermon.sermonDate || "").toLowerCase();
  const formattedDate = formatSermonDate(sermon.date || sermon.sermonDate || sermon.createdAt).toLowerCase();
  const scripture = String(sermon.scripture || "").toLowerCase();
  const summary = String(sermon.summary || sermon.speaker || "").toLowerCase();

  return (
    title.includes(q) ||
    isoDate.includes(q) ||
    formattedDate.includes(q) ||
    scripture.includes(q) ||
    summary.includes(q)
  );
}

function renderSermonsList() {
  const listEl = document.getElementById("sermon-list") || document.getElementById("sermons-list");
  if (!listEl) return;

  const { sermons } = getMergedContent();
  const filtered = sermons.filter((s) => matchesSermonQuery(s, sermonSearchQuery));

  const searchBarHtml = `
    <div class="sermon-search-bar" style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap;">
      <input
        type="search"
        id="sermon-search-input"
        value="${escapeHtml(sermonSearchQuery)}"
        placeholder="Search title or date (e.g. 2026-09-30 or Sep 30, 2026)..."
        style="flex:1;min-width:180px;padding:8px 10px;border-radius:10px;"
      />
      <button type="button" id="sermon-search-btn">Search</button>
      ${sermonSearchQuery ? `<button type="button" id="sermon-clear-btn">Clear</button>` : ""}
    </div>
  `;

  if (!filtered.length) {
    listEl.innerHTML =
      searchBarHtml +
      `<p class="panel-subtitle">No sermons matched "${escapeHtml(sermonSearchQuery)}".</p>`;
  } else {
    if (sermonIndex >= filtered.length) sermonIndex = 0;
    if (sermonIndex < 0) sermonIndex = filtered.length - 1;

    const s = filtered[sermonIndex];
    const title = s.title || s.name || "Untitled Sermon";
    const dateStr = formatSermonDate(s.date || s.sermonDate || s.createdAt);
    const scripture = s.scripture || "";
    const summary = s.summary || s.speaker || "";
    const illustration = s.illustration || "";
    const url = s.url || s.videoUrl || s.audioUrl || "";

    listEl.innerHTML = `
      ${searchBarHtml}
      <article class="feed-card">
        <div class="feed-card-header">
          <strong>${escapeHtml(title)}</strong>
          <span>${escapeHtml(dateStr)}</span>
        </div>
        ${scripture ? `<p class="feed-card-body"><strong>Scripture:</strong> ${escapeHtml(scripture)}</p>` : ""}
        ${summary ? `<p class="feed-card-body">${escapeHtml(summary)}</p>` : ""}
        ${illustration ? `<p class="feed-card-body"><strong>Illustration:</strong> ${escapeHtml(illustration)}</p>` : ""}
        ${url ? `<div class="card-actions"><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open Sermon</a></div>` : ""}
      </article>
      <div class="card-actions" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px;">
        <button type="button" id="prev-sermon-btn">Previous</button>
        <span class="panel-subtitle">Sermon ${sermonIndex + 1} of ${filtered.length}</span>
        <button type="button" id="next-sermon-btn">Next</button>
      </div>
    `;

    document.getElementById("prev-sermon-btn")?.addEventListener("click", () => {
      sermonIndex = (sermonIndex - 1 + filtered.length) % filtered.length;
      renderSermonsList();
    });

    document.getElementById("next-sermon-btn")?.addEventListener("click", () => {
      sermonIndex = (sermonIndex + 1) % filtered.length;
      renderSermonsList();
    });
  }

  const inputEl = document.getElementById("sermon-search-input");
  const searchBtn = document.getElementById("sermon-search-btn");
  const clearBtn = document.getElementById("sermon-clear-btn");

  const runSearch = () => {
    sermonSearchQuery = inputEl?.value || "";
    sermonIndex = 0;
    renderSermonsList();
  };

  searchBtn?.addEventListener("click", runSearch);
  inputEl?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runSearch();
    }
  });
  clearBtn?.addEventListener("click", () => {
    sermonSearchQuery = "";
    sermonIndex = 0;
    renderSermonsList();
  });
}

function setMenuOpen(open) {
  const menu = document.getElementById("mainNavMenu");
  const btn = document.getElementById("mainMenuBtn");
  if (!menu || !btn) return;
  menu.classList.toggle("open", open);
  btn.setAttribute("aria-expanded", String(open));
}

function syncBottomBarActive(panelId) {
  document.querySelectorAll(".bottom-bar-item[data-panel]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.panel === panelId);
  });
}

function selectMainPanel(panelId) {
  document.querySelectorAll(".menu-choice[data-panel]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.panel === panelId);
  });

  syncBottomBarActive(panelId);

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
      "bottom:76px",
      "right:16px",
      "z-index:9999",
      "max-width:340px",
      "padding:14px 16px",
      "border-radius:14px",
      "background:#fff9e0",
      "color:#1f1606",
      "border:1.5px solid #e6c15a",
      "box-shadow:0 12px 28px rgba(43,30,6,0.28)"
    ].join(";");
    document.body.appendChild(popup);
  }

  popup.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">
      <strong style="color:#966b14;">New Sermon Uploaded</strong>
      <button type="button" id="close-new-sermon-popup" style="background:none;border:none;color:#1f1606;cursor:pointer;font-size:1rem;">✕</button>
    </div>
    <div><strong>${escapeHtml(title)}</strong></div>
    <div style="font-size:0.85rem;opacity:0.85;margin-top:2px;">📅 ${escapeHtml(dateLabel)}</div>
  `;
  popup.hidden = false;

  document.getElementById("close-new-sermon-popup")?.addEventListener("click", () => {
    popup.hidden = true;
  });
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

  syncGatewayVersionWithLang();
  populateChapters();
}
function initSanctuaryPanels() {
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

      const nameInput = getFormField(generalReqForm, ["general-req-name"], ["requesterName", "name"]);
      const contactInput = getFormField(generalReqForm, ["general-req-contact"], ["contact"]);
      const typeInput = getFormField(generalReqForm, ["general-req-type"], ["requestType", "type"]);
      const messageInput = getFormField(generalReqForm, ["general-req-message"], ["message"]);

      const requesterName = nameInput?.value.trim() || "Anonymous";
      const contact = contactInput?.value.trim() || "";
      const requestType = typeInput?.value === "sermon" ? "sermon" : "general";
      const message = messageInput?.value.trim() || "";

      if (!message) {
        setStatusMessage(generalReqStatus, "Please write your request before submitting.", true);
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      setStatusMessage(generalReqStatus, "Sending request to Pastor Mission Control...");

      try {
        await addDoc(collection(db, "generalRequests"), {
          requesterName,
          contact,
          requestType,
          message,
          status: "new",
          createdAt: serverTimestamp()
        });
        generalReqForm.reset();
        setStatusMessage(
          generalReqStatus,
          requestType === "sermon"
            ? "Sermon request sent to Pastor Mission Control."
            : "General request sent to Pastor Mission Control."
        );
      } catch (err) {
        console.error("General request save error:", err);
        setStatusMessage(
          generalReqStatus,
          `Could not send request: ${err.message || "please try again"}`,
          true
        );
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // 3. Global Evangelism custom donation amount
  const customDonationInput = document.getElementById("custom-donation");
  const donateBtn = document.getElementById("donate-btn");
  if (customDonationInput && donateBtn) {
    const baseHref = donateBtn.getAttribute("href") || "https://donate.stripe.com/YOUR_PAYMENT_LINK";
    customDonationInput.addEventListener("input", () => {
      const amount = Number(customDonationInput.value);
      if (amount > 0) {
        const sep = baseHref.includes("?") ? "&" : "?";
        donateBtn.setAttribute("href", `${baseHref}${sep}amount=${encodeURIComponent(amount)}`);
      } else {
        donateBtn.setAttribute("href", baseHref);
      }
    });
  }

  // 4. Kids Corner drawer toggle
  const toggleKidsBtn = document.getElementById("toggle-kids-dramas-btn");
  const kidsDrawer = document.getElementById("kids-dramas-drawer");
  toggleKidsBtn?.addEventListener("click", () => {
    if (!kidsDrawer) return;
    const nextOpen = kidsDrawer.hidden;
    kidsDrawer.hidden = !nextOpen;
    toggleKidsBtn.setAttribute("aria-expanded", String(nextOpen));
  });
}

// Navigation & UI Wiring
document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("mainMenuBtn");
  const menu = document.getElementById("mainNavMenu");

  menuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = menu?.classList.contains("open");
    setMenuOpen(!isOpen);
  });

  document.addEventListener("click", (e) => {
    if (menu?.classList.contains("open") && !e.target.closest(".menu-anchor")) {
      setMenuOpen(false);
    }
  });

  document.querySelectorAll(".menu-choice[data-panel], .bottom-bar-item[data-panel]").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetPanel = btn.dataset.panel;
      if (targetPanel) selectMainPanel(targetPanel);
    });
  });

  document.querySelectorAll(".sub-tab[data-word-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.wordTab;
      if (tab) selectWordTab(tab);
    });
  });

  document.getElementById("langSelect")?.addEventListener("change", () => {
    renderReflection();
  });

  // Global Evangelism tabs
  document.querySelectorAll(".evangelism-tab[data-ev-tab]").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => {
      const targetId = tabBtn.dataset.evTab;
      document.querySelectorAll(".evangelism-tab").forEach(t => {
        const active = t === tabBtn;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      document.querySelectorAll(".evangelism-view").forEach(v => {
        const match = v.id === targetId;
        v.classList.toggle("active", match);
        v.hidden = !match;
      });
    });
  });

  document.querySelectorAll(".evangelism-next-btn[data-jump-tab]").forEach(jumpBtn => {
    jumpBtn.addEventListener("click", () => {
      const targetId = jumpBtn.dataset.jumpTab;
      document.querySelector(`.evangelism-tab[data-ev-tab="${targetId}"]`)?.click();
    });
  });

  renderReflection();
  renderSermonsList();
  initBibleReader();
  initSanctuaryPanels();
  startSermonsWatcher();
});
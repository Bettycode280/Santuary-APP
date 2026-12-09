import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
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

// DOM elements
const loginBox = document.getElementById("mc-login-box");
const dashboardBox = document.getElementById("mc-dashboard");
const loginForm = document.getElementById("mc-login-form");
const authStatus = document.getElementById("mc-auth-status");
const signOutBtn = document.getElementById("mc-sign-out-btn");
const refreshBtn = document.getElementById("mc-refresh-btn");
const submitBtn = loginForm?.querySelector('button[type="submit"]');

const statApptsEl = document.getElementById("stat-appts");
const statGeneralEl = document.getElementById("stat-general");
const statPrayersEl = document.getElementById("stat-prayers");
const statMembersEl = document.getElementById("stat-members");
const alertBannerEl = document.getElementById("mc-alert-banner");

const liveFeedEl = document.getElementById("mc-live-feed");
const toggleFeedBtn = document.getElementById("mc-toggle-feed-btn");
const toggleArchivedBtn = document.getElementById("mc-toggle-archived-btn");

const generalRequestsListEl = document.getElementById("mc-general-requests-list");
const notificationsListEl = document.getElementById("mc-notifications-list");
const clearNotifsBtn = document.getElementById("mc-clear-notifs-btn");

const appointmentListEl = document.getElementById("mc-appointment-list");
const quickSlotsEl = document.getElementById("mc-quick-slots");
const customDayEl = document.getElementById("mc-custom-day");
const customTimeEl = document.getElementById("mc-custom-time");
const selectedSlotLabelEl = document.getElementById("mc-selected-slot-label");

const memberForm = document.getElementById("mc-member-form");
const memberStatusEl = document.getElementById("mc-member-status");
const memberSearchEl = document.getElementById("mc-member-search");
const memberSearchBtn = document.getElementById("mc-member-search-btn");
const messageBoxEl = document.getElementById("mc-message-box");
const memberListEl = document.getElementById("mc-member-list");

let unsubscribers = [];
let allGeneralRequests = [];
let allPrayers = [];
let allAppointments = [];
let allMembers = [];
let notifications = [];
let seenGeneralIds = new Set();
let seenPrayerIds = new Set();
let seenApptIds = new Set();
let initialGeneralLoad = true;
let initialPrayerLoad = true;
let initialApptLoad = true;
let requestFeedback = "";
let selectedSlot = "Tue · 10:00 AM";
let showArchived = false;
let feedCollapsed = false;

function withTimeout(promise, ms = 12000) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Sign-in timed out. Check network or Firebase config.")), ms)
    )
  ]);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.seconds === "number") return ts.seconds * 1000;
  const parsed = Date.parse(ts);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDateOnly(ts, fallbackText = "") {
  const ms = toMillis(ts);
  if (!ms) return fallbackText || "Date not recorded";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(new Date(ms));
}

function formatTimeOnly(ts, fallbackText = "") {
  const ms = toMillis(ts);
  if (!ms) return fallbackText || "Time not recorded";
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(ms));
}

function formatDateTime(ts, fallbackText = "") {
  const ms = toMillis(ts);
  if (!ms) return fallbackText || "Date/time not recorded";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(ms));
}

function unsubscribeAllFeeds() {
  unsubscribers.forEach((unsub) => {
    try {
      unsub();
    } catch (_) {}
  });
  unsubscribers = [];
  allGeneralRequests = [];
  allPrayers = [];
  allAppointments = [];
  allMembers = [];
  notifications = [];
  seenGeneralIds = new Set();
  seenPrayerIds = new Set();
  seenApptIds = new Set();
  initialGeneralLoad = true;
  initialPrayerLoad = true;
  initialApptLoad = true;
}

function showLoginScreen(message = "") {
  if (dashboardBox) dashboardBox.hidden = true;
  if (loginBox) loginBox.hidden = false;
  if (signOutBtn) signOutBtn.hidden = true;
  if (authStatus && message) authStatus.textContent = message;
}

function showDashboard(email = "") {
  if (loginBox) loginBox.hidden = true;
  if (dashboardBox) dashboardBox.hidden = false;
  if (signOutBtn) signOutBtn.hidden = false;
  if (authStatus) authStatus.textContent = email ? `Signed in as ${email}` : "";
}

function recordNotification({ id, colName, personName, category, message, createdAt }) {
  if (!id || notifications.some((n) => n.id === id)) return;
  const ts = createdAt || Date.now();
  notifications.unshift({
    id,
    colName,
    personName: personName || "Anonymous",
    category: category || "Request",
    message: message || "",
    dateText: formatDateOnly(ts, "Today"),
    timeText: formatTimeOnly(ts, "Just now"),
    sortTime: toMillis(ts) || Date.now(),
    archived: false
  });
  notifications.sort((a, b) => b.sortTime - a.sortTime);
  renderNotifications();
}

function renderNotifications() {
  if (!notificationsListEl) return;

  const visibleNotifs = notifications.filter((n) => (showArchived ? true : !n.archived));
  if (visibleNotifs.length === 0) {
    notificationsListEl.innerHTML = '<p class="muted">No message notifications yet.</p>';
    return;
  }

  notificationsListEl.innerHTML = visibleNotifs
    .map((n) => {
      const id = escapeHtml(n.id);
      const colName = escapeHtml(n.colName);
      return (
        '<article class="notif-item' + (n.archived ? " archived" : "") + '">' +
        '<div class="item-top">' +
        "<span><strong>" + escapeHtml(n.personName) + "</strong> · <span class=\"pill\">" + escapeHtml(n.category) + "</span></span>" +
        '<span class="item-date">' + escapeHtml(n.dateText) + " · " + escapeHtml(n.timeText) + "</span>" +
        "</div>" +
        (n.message ? "<div>" + escapeHtml(n.message) + "</div>" : "") +
        '<div class="btn-row">' +
        '<button type="button" data-notif-action="' + (n.archived ? "unarchive" : "archive") + '" data-id="' + id + '" data-col="' + colName + '">' +
        (n.archived ? "Unarchive" : "Archive") +
        "</button>" +
        '<button class="danger" type="button" data-notif-action="delete" data-id="' + id + '" data-col="' + colName + '">Delete</button>' +
        "</div>" +
        "</article>"
      );
    })
    .join("");
}

notificationsListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-notif-action][data-id]");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  const colName = btn.getAttribute("data-col");
  const action = btn.getAttribute("data-notif-action");
  if (!id || !action) return;

  const notif = notifications.find((n) => n.id === id);
  try {
    if (action === "delete") {
      notifications = notifications.filter((n) => n.id !== id);
      if (colName) await deleteDoc(doc(db, colName, id));
      renderNotifications();
    } else if (action === "archive" || action === "unarchive") {
      const nextArchived = action === "archive";
      if (notif) notif.archived = nextArchived;
      if (colName) {
        await updateDoc(doc(db, colName, id), { archived: nextArchived, updatedAt: serverTimestamp() });
      }
      renderNotifications();
    }
  } catch (err) {
    console.error("Notification action failed:", err);
  }
});

clearNotifsBtn?.addEventListener("click", () => {
  notifications = [];
  renderNotifications();
});

// Feed Hide/Show & Archive filter controls
toggleFeedBtn?.addEventListener("click", () => {
  feedCollapsed = !feedCollapsed;
  if (liveFeedEl) liveFeedEl.hidden = feedCollapsed;
  toggleFeedBtn.textContent = feedCollapsed ? "Show Feed" : "Hide Feed";
  toggleFeedBtn.setAttribute("aria-expanded", String(!feedCollapsed));
});

toggleArchivedBtn?.addEventListener("click", () => {
  showArchived = !showArchived;
  renderGeneralRequests();
  renderNotifications();
  renderCombinedLiveFeed();
});

// Slot selection for appointment rescheduling
function setSelectedSlot(slotText) {
  selectedSlot = slotText;
  if (selectedSlotLabelEl) {
    selectedSlotLabelEl.textContent = `Selected: ${slotText}`;
  }
  renderAppointments();
}

quickSlotsEl?.addEventListener("click", (e) => {
  const chip = e.target.closest(".slot-chip");
  if (!chip) return;
  quickSlotsEl.querySelectorAll(".slot-chip").forEach((c) => c.classList.remove("active"));
  chip.classList.add("active");
  setSelectedSlot(chip.dataset.slot || chip.textContent.trim());
});

function updateCustomSlot() {
  const day = customDayEl?.value;
  const time = customTimeEl?.value;
  if (!day && !time) return;
  quickSlotsEl?.querySelectorAll(".slot-chip").forEach((c) => c.classList.remove("active"));
  setSelectedSlot([day, time].filter(Boolean).join(" · "));
}

customDayEl?.addEventListener("change", updateCustomSlot);
customTimeEl?.addEventListener("change", updateCustomSlot);

// Sign-in handler
loginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("mc-email")?.value.trim() || "";
  const password = document.getElementById("mc-password")?.value || "";
  if (!email || !password) return;

  if (submitBtn) submitBtn.disabled = true;
  if (authStatus) authStatus.textContent = "Signing in...";

  try {
    await withTimeout(signInWithEmailAndPassword(auth, email, password));
  } catch (err) {
    console.error("Sign-in error:", err);
    if (authStatus) {
      authStatus.textContent =
        err.code === "auth/invalid-credential"
          ? "Invalid email or password in Firebase Auth (or wrong firebaseConfig)."
          : err.code === "auth/quota-exceeded"
          ? "Too many attempts. Wait a few minutes and try again."
          : err.message || "Sign-in failed.";
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

signOutBtn?.addEventListener("click", async () => {
  unsubscribeAllFeeds();
  await signOut(auth);
});

refreshBtn?.addEventListener("click", () => {
  if (auth.currentUser) {
    unsubscribeAllFeeds();
    startAllFeeds();
  }
});
// Auth + admin role gate
onAuthStateChanged(auth, async (user) => {
  unsubscribeAllFeeds();

  if (!user) {
    showLoginScreen("Sign in with your pastor account.");
    return;
  }

  if (authStatus) authStatus.textContent = "Verifying pastor role...";

  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    if (!userSnap.exists() || userSnap.data()?.role !== "admin") {
      await signOut(auth);
      showLoginScreen("Access denied: this account does not have admin role.");
      return;
    }

    showDashboard(user.email || "");
    renderNotifications();
    startAllFeeds();
  } catch (err) {
    console.error("Admin role verification error:", err);
    showLoginScreen("Could not verify admin role. Check Firestore rules and users document.");
  }
});

function startAllFeeds() {
  startGeneralRequestsFeed();
  startPrayerFeed();
  startAppointmentsFeed();
  startMembersFeed();
}

function updateStatsAndBanner() {
  const activeGeneral = allGeneralRequests.filter((g) => !g.archived);
  const activePrayers = allPrayers.filter((p) => !p.archived);
  if (statGeneralEl) statGeneralEl.textContent = String(activeGeneral.length);
  if (statPrayersEl) statPrayersEl.textContent = String(activePrayers.length);
  if (statApptsEl) statApptsEl.textContent = String(allAppointments.length);
  if (statMembersEl) statMembersEl.textContent = String(allMembers.length);

  const newGeneralOrSermons = activeGeneral.filter((g) => (g.status || "new") === "new");
  const newPrayers = activePrayers.filter((p) => (p.status || "new") === "new");
  const pendingAppts = allAppointments.filter((a) => (a.status || "pending") === "pending");

  if (alertBannerEl) {
    const parts = [];
    if (newGeneralOrSermons.length > 0) {
      const latestReq = newGeneralOrSermons[0];
      const who = latestReq.requesterName || "Member";
      const kind = latestReq.requestType === "sermon" ? "Sermon Request" : "General Request";
      parts.push(`${newGeneralOrSermons.length} New ${kind} (${who})`);
    }
    if (newPrayers.length > 0) {
      const latestPrayer = newPrayers[0];
      const who = latestPrayer.requesterName || latestPrayer.name || "Member";
      parts.push(`${newPrayers.length} New Prayer (${who})`);
    }
    if (pendingAppts.length > 0) {
      const latestAppt = pendingAppts[0];
      const who = latestAppt.requesterName || "Requester";
      parts.push(`${pendingAppts.length} Pending Appointment (${who})`);
    }

    if (parts.length > 0) {
      alertBannerEl.hidden = false;
      alertBannerEl.textContent = `Live Alert: ${parts.join("  •  ")}`;
    } else {
      alertBannerEl.hidden = true;
    }
  }

  renderCombinedLiveFeed();
}

// Pastor Sermon Upload -> Firestore "sermons" collection
const sermonForm = document.getElementById("mc-sermon-form");
const sermonStatusEl = document.getElementById("mc-sermon-status");

sermonForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!auth.currentUser) {
    if (sermonStatusEl) sermonStatusEl.textContent = "Sign in as pastor first.";
    return;
  }

  const title = document.getElementById("mc-sermon-title")?.value.trim() || "";
  const scripture = document.getElementById("mc-sermon-scripture")?.value.trim() || "";
  const date = document.getElementById("mc-sermon-date")?.value.trim() || "";
  const speaker = document.getElementById("mc-sermon-speaker")?.value.trim() || "Pastor · Glorywheel";
  const summary = document.getElementById("mc-sermon-summary")?.value.trim() || "";
  const illustration = document.getElementById("mc-sermon-illustration")?.value.trim() || "";
  const url = document.getElementById("mc-sermon-url")?.value.trim() || "";

  if (!title || !summary) {
    if (sermonStatusEl) sermonStatusEl.textContent = "Please enter both a sermon title and message.";
    return;
  }

  const submitSermonBtn = sermonForm.querySelector('button[type="submit"]');
  if (submitSermonBtn) submitSermonBtn.disabled = true;
  if (sermonStatusEl) sermonStatusEl.textContent = "Publishing sermon...";

  try {
    await addDoc(collection(db, "sermons"), {
      title,
      scripture,
      date,
      speaker,
      summary,
      illustration,
      url,
      createdAt: serverTimestamp()
    });
    sermonForm.reset();
    if (sermonStatusEl) sermonStatusEl.textContent = `Published "${title}" to the public app.`;
  } catch (err) {
    console.error("Sermon upload failed:", err);
    if (sermonStatusEl) sermonStatusEl.textContent = `Upload failed: ${err.message}`;
  } finally {
    if (submitSermonBtn) submitSermonBtn.disabled = false;
  }
});

function renderGeneralRequests() {
  if (!generalRequestsListEl) return;

  const visibleItems = (showArchived
    ? allGeneralRequests
    : allGeneralRequests.filter((item) => !item.archived)
  ).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

  const feedbackHtml = requestFeedback
    ? `<p class="muted" role="status" style="margin-top:8px;">${escapeHtml(requestFeedback)}</p>`
    : "";

  if (visibleItems.length === 0) {
    generalRequestsListEl.innerHTML =
      feedbackHtml + '<p class="muted" style="margin-top:8px;">No general or sermon requests yet.</p>';
    return;
  }

  generalRequestsListEl.innerHTML =
    feedbackHtml +
    visibleItems
      .map((item) => {
        const id = escapeHtml(item.id);
        const name = item.requesterName || "Anonymous";
        const isSermon = item.requestType === "sermon";
        const typeLabel = isSermon ? "Sermon Request" : "General Request";
        const status = item.status || "new";
        const isArchived = Boolean(item.archived);
        const pillClass = status === "handled" ? "pill pill-handled" : "pill pill-new";
        const when = formatDateTime(item.createdAt);

        return (
          '<article class="feed-item' + (isArchived ? " archived" : "") + '">' +
          '<div class="item-top">' +
          "<span><strong>" + escapeHtml(name) + "</strong> · <span class=\"pill\">" + escapeHtml(typeLabel) + "</span></span>" +
          '<span class="' + pillClass + '">' + escapeHtml(isArchived ? `${status} · archived` : status) + "</span>" +
          "</div>" +
          "<div>" + escapeHtml(item.message || "") + "</div>" +
          (item.contact ? '<div class="muted">Contact: ' + escapeHtml(item.contact) + "</div>" : "") +
          '<div class="item-date">Received: ' + escapeHtml(when) + "</div>" +
          '<div class="btn-row">' +
          (status !== "handled"
            ? '<button type="button" data-gen-action="handled" data-id="' + id + '">Mark Handled</button>'
            : "") +
          '<button type="button" data-gen-action="' + (isArchived ? "unarchive" : "archive") + '" data-id="' + id + '">' +
          (isArchived ? "Unarchive" : "Archive") +
          "</button>" +
          '<button class="danger" type="button" data-gen-action="delete" data-id="' + id + '">Delete</button>' +
          "</div>" +
          "</article>"
        );
      })
      .join("");
}

generalRequestsListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-gen-action][data-id]");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-gen-action");
  if (!id || !action) return;

  btn.disabled = true;
  try {
    const reqRef = doc(db, "generalRequests", id);
    if (action === "delete") {
      await deleteDoc(reqRef);
      notifications = notifications.filter((n) => n.id !== id);
      renderNotifications();
      requestFeedback = "Request deleted.";
    } else if (action === "archive") {
      await updateDoc(reqRef, { archived: true, updatedAt: serverTimestamp() });
      requestFeedback = "Request archived.";
    } else if (action === "unarchive") {
      await updateDoc(reqRef, { archived: false, updatedAt: serverTimestamp() });
      requestFeedback = "Request restored from archive.";
    } else if (action === "handled") {
      await updateDoc(reqRef, { status: "handled", updatedAt: serverTimestamp() });
      requestFeedback = "Request marked as handled.";
    }
  } catch (err) {
    console.error("General request action failed:", err);
    requestFeedback = `Action failed: ${err.message}`;
    renderGeneralRequests();
  } finally {
    btn.disabled = false;
  }
});

function startGeneralRequestsFeed() {
  const unsub = onSnapshot(
    collection(db, "generalRequests"),
    (snapshot) => {
      allGeneralRequests = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          const category = data.requestType === "sermon" ? "Sermon Request" : "General Request";
          if (!initialGeneralLoad || !seenGeneralIds.has(change.doc.id)) {
            recordNotification({
              id: change.doc.id,
              colName: "generalRequests",
              personName: data.requesterName || "Anonymous",
              category,
              message: data.message || "",
              createdAt: data.createdAt
            });
          }
          seenGeneralIds.add(change.doc.id);
        }
      });
      initialGeneralLoad = false;

      updateStatsAndBanner();
      renderGeneralRequests();
    },
    (err) => {
      console.error("General requests feed error:", err);
      if (generalRequestsListEl) {
        generalRequestsListEl.innerHTML = `<p class="muted">Could not load general/sermon requests: ${escapeHtml(err.message)}</p>`;
      }
    }
  );
  unsubscribers.push(unsub);
}

function renderCombinedLiveFeed() {
  if (!liveFeedEl) return;

  const archivedCount =
    allPrayers.filter((p) => Boolean(p.archived)).length +
    allGeneralRequests.filter((g) => Boolean(g.archived)).length;

  if (toggleArchivedBtn) {
    toggleArchivedBtn.textContent = showArchived
      ? `Hide Archived (${archivedCount})`
      : `Show Archived (${archivedCount})`;
  }

  const visiblePrayers = showArchived ? allPrayers : allPrayers.filter((p) => !p.archived);
  const visibleGeneral = showArchived
    ? allGeneralRequests
    : allGeneralRequests.filter((g) => !g.archived);

  const combined = [
    ...visiblePrayers.map((p) => ({
      kind: "Prayer",
      sortTime: toMillis(p.createdAt || p.CreateAt),
      data: p
    })),
    ...visibleGeneral.map((g) => ({
      kind: g.requestType === "sermon" ? "Sermon Request" : "General Request",
      sortTime: toMillis(g.createdAt),
      data: g
    })),
    ...allAppointments.map((a) => ({
      kind: "Appointment",
      sortTime: toMillis(a.createdAt || a.CreateAt || a.requestedStart),
      data: a
    }))
  ].sort((a, b) => b.sortTime - a.sortTime);

  if (combined.length === 0) {
    liveFeedEl.innerHTML = '<p class="muted">No live requests or appointments yet.</p>';
    return;
  }

  liveFeedEl.innerHTML = combined
    .map((entry) => {
      if (entry.kind === "Prayer") {
        const p = entry.data;
        const name = p.requesterName || p.name || "Anonymous";
        const text = p.requestText || p.request || p.message || "";
        const status = p.status || "new";
        const isArchived = Boolean(p.archived);
        const pillClass = status === "new" ? "pill pill-new" : "pill pill-prayed";
        const when = formatDateTime(p.createdAt || p.CreateAt);
        const id = escapeHtml(p.id);

        return (
          '<article class="feed-item' + (isArchived ? " archived" : "") + '">' +
          '<div class="item-top">' +
          '<span>Prayer · <strong>' + escapeHtml(name) + "</strong></span>" +
          '<span class="' + pillClass + '">' + escapeHtml(isArchived ? `${status} · archived` : status) + "</span>" +
          "</div>" +
          "<div>" + escapeHtml(text) + "</div>" +
          '<div class="item-date">Received: ' + escapeHtml(when) + (p.isPrivate ? " · Private" : "") + "</div>" +
          '<div class="btn-row">' +
          '<button type="button" data-prayer-action="prayed" data-id="' + id + '">Mark Prayed</button>' +
          '<button type="button" data-prayer-action="' + (isArchived ? "unarchive" : "archive") + '" data-id="' + id + '">' +
          (isArchived ? "Unarchive" : "Archive") +
          "</button>" +
          '<button class="danger" type="button" data-prayer-action="delete" data-id="' + id + '">Delete</button>' +
          "</div>" +
          "</article>"
        );
      }

      if (entry.kind === "Sermon Request" || entry.kind === "General Request") {
        const g = entry.data;
        const name = g.requesterName || "Anonymous";
        const status = g.status || "new";
        const isArchived = Boolean(g.archived);
        const pillClass = status === "handled" ? "pill pill-handled" : "pill pill-new";
        const when = formatDateTime(g.createdAt);
        const id = escapeHtml(g.id);

        return (
          '<article class="feed-item' + (isArchived ? " archived" : "") + '">' +
          '<div class="item-top">' +
          "<span>" + escapeHtml(entry.kind) + " · <strong>" + escapeHtml(name) + "</strong></span>" +
          '<span class="' + pillClass + '">' + escapeHtml(isArchived ? `${status} · archived` : status) + "</span>" +
          "</div>" +
          "<div>" + escapeHtml(g.message || "") + "</div>" +
          '<div class="item-date">Received: ' + escapeHtml(when) + "</div>" +
          '<div class="btn-row">' +
          (status !== "handled"
            ? '<button type="button" data-gen-action="handled" data-id="' + id + '">Mark Handled</button>'
            : "") +
          '<button type="button" data-gen-action="' + (isArchived ? "unarchive" : "archive") + '" data-id="' + id + '">' +
          (isArchived ? "Unarchive" : "Archive") +
          "</button>" +
          '<button class="danger" type="button" data-gen-action="delete" data-id="' + id + '">Delete</button>' +
          "</div>" +
          "</article>"
        );
      }

      const a = entry.data;
      const status = a.status || "pending";
      const pillClass =
        status === "accepted" || status === "received"
          ? "pill pill-accepted"
          : status === "rescheduled"
          ? "pill pill-rescheduled"
          : "pill pill-pending";
      const submittedWhen = formatDateTime(a.createdAt || a.CreateAt, a.requestedStart || "");
      const id = escapeHtml(a.id);

      return (
        '<article class="feed-item">' +
        '<div class="item-top">' +
        '<span>Appointment · <strong>' + escapeHtml(a.requesterName || "Requester") + "</strong></span>" +
        '<span class="' + pillClass + '">' + escapeHtml(status) + "</span>" +
        "</div>" +
        '<div>Slot: <strong>' + escapeHtml(a.requestedStart || "Not specified") + "</strong></div>" +
        '<div class="item-date">Logged: ' + escapeHtml(submittedWhen) + "</div>" +
        '<div class="btn-row">' +
        '<button class="accept-btn' + (status === "accepted" ? " is-selected" : "") + '" type="button" data-appt-feed-action="accepted" data-id="' + id + '">Accept</button>' +
        '<button class="reschedule-btn' + (status === "rescheduled" ? " is-selected" : "") + '" type="button" data-appt-feed-action="rescheduled" data-id="' + id + '">Reschedule</button>' +
        '<button class="pending-btn' + (status === "pending" ? " is-selected" : "") + '" type="button" data-appt-feed-action="pending" data-id="' + id + '">Pending</button>' +
        "</div>" +
        "</article>"
      );
    })
    .join("");
}

// Handle Prayer, General/Sermon, and Appointment quick actions in Live Feed
liveFeedEl?.addEventListener("click", async (e) => {
  const prayerBtn = e.target.closest("button[data-prayer-action][data-id]");
  if (prayerBtn) {
    const id = prayerBtn.getAttribute("data-id");
    const action = prayerBtn.getAttribute("data-prayer-action");
    if (!id || !action) return;

    try {
      const prayerRef = doc(db, "prayerRequests", id);
      if (action === "delete") {
        await deleteDoc(prayerRef);
        notifications = notifications.filter((n) => n.id !== id);
        renderNotifications();
      } else if (action === "archive") {
        await updateDoc(prayerRef, { archived: true, updatedAt: serverTimestamp() });
      } else if (action === "unarchive") {
        await updateDoc(prayerRef, { archived: false, updatedAt: serverTimestamp() });
      } else if (action === "prayed") {
        await updateDoc(prayerRef, { status: "prayed", updatedAt: serverTimestamp() });
      }
    } catch (err) {
      console.error("Prayer action failed:", err);
    }
    return;
  }

  const genBtn = e.target.closest("button[data-gen-action][data-id]");
  if (genBtn) {
    const id = genBtn.getAttribute("data-id");
    const action = genBtn.getAttribute("data-gen-action");
    if (!id || !action) return;

    try {
      const reqRef = doc(db, "generalRequests", id);
      if (action === "delete") {
        await deleteDoc(reqRef);
        notifications = notifications.filter((n) => n.id !== id);
        renderNotifications();
      } else if (action === "archive") {
        await updateDoc(reqRef, { archived: true, updatedAt: serverTimestamp() });
      } else if (action === "unarchive") {
        await updateDoc(reqRef, { archived: false, updatedAt: serverTimestamp() });
      } else if (action === "handled") {
        await updateDoc(reqRef, { status: "handled", updatedAt: serverTimestamp() });
      }
    } catch (err) {
      console.error("General request feed action failed:", err);
    }
    return;
  }

  const apptBtn = e.target.closest("button[data-appt-feed-action][data-id]");
  if (apptBtn) {
    const id = apptBtn.getAttribute("data-id");
    const action = apptBtn.getAttribute("data-appt-feed-action");
    if (id && action) {
      await updateAppointmentStatus(id, action);
    }
  }
});

// Listen without orderBy so docs with CreateAt or missing createdAt are NEVER dropped
function startPrayerFeed() {
  const unsub = onSnapshot(
    collection(db, "prayerRequests"),
    (snapshot) => {
      allPrayers = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          if (!initialPrayerLoad || !seenPrayerIds.has(change.doc.id)) {
            recordNotification({
              id: change.doc.id,
              colName: "prayerRequests",
              personName: data.requesterName || data.name || "Anonymous",
              category: "Prayer Request",
              message: data.requestText || data.request || data.message || "",
              createdAt: data.createdAt || data.CreateAt
            });
          }
          seenPrayerIds.add(change.doc.id);
        }
      });
      initialPrayerLoad = false;

      updateStatsAndBanner();
    },
    (err) => {
      console.error("Prayer feed error:", err);
      if (liveFeedEl) {
        liveFeedEl.innerHTML = `<p class="muted">Could not load prayer requests: ${escapeHtml(err.message)}</p>`;
      }
    }
  );
  unsubscribers.push(unsub);
}

// Live appointments feed & triage
function startAppointmentsFeed() {
  if (!appointmentListEl) return;

  const unsub = onSnapshot(
    collection(db, "appointments"),
    (snapshot) => {
      allAppointments = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          if (!initialApptLoad || !seenApptIds.has(change.doc.id)) {
            recordNotification({
              id: change.doc.id,
              colName: "appointments",
              personName: data.requesterName || "Requester",
              category: "Appointment",
              message: data.requestedStart || "",
              createdAt: data.createdAt || data.CreateAt
            });
          }
          seenApptIds.add(change.doc.id);
        }
      });
      initialApptLoad = false;

      updateStatsAndBanner();
      renderAppointments();
    },
    (err) => {
      console.error("Appointments feed error:", err);
      appointmentListEl.innerHTML = `<p class="muted">Could not load appointments: ${escapeHtml(err.message)}</p>`;
    }
  );
  unsubscribers.push(unsub);
}

function renderAppointments() {
  if (!appointmentListEl) return;
  if (allAppointments.length === 0) {
    appointmentListEl.innerHTML = '<p class="muted" style="margin-top:10px;">No appointment requests yet.</p>';
    return;
  }

  appointmentListEl.innerHTML = allAppointments
    .map((appt) => {
      const status = appt.status || "pending";
      const id = escapeHtml(appt.id);
      const pillClass =
        status === "accepted" || status === "received"
          ? "pill pill-accepted"
          : status === "rescheduled"
          ? "pill pill-rescheduled"
          : "pill pill-pending";
      const createdText = formatDateTime(appt.createdAt || appt.CreateAt);

      return (
        '<article class="appt-item" data-appt-id="' + id + '">' +
        '<div class="item-top">' +
        "<strong>" + escapeHtml(appt.requesterName || "Requester") + "</strong>" +
        '<span class="' + pillClass + '">' + escapeHtml(status) + "</span>" +
        "</div>" +
        '<div class="muted">' + escapeHtml(appt.requesterEmail || "") + "</div>" +
        "<div>Requested Slot: <strong>" + escapeHtml(appt.requestedStart || "Not set") + "</strong>" +
        (appt.timeZone ? " (" + escapeHtml(appt.timeZone) + ")" : "") + "</div>" +
        '<div class="item-date">Submitted: ' + escapeHtml(createdText) + "</div>" +
        '<div class="btn-row">' +
        '<button class="accept-btn' + (status === "accepted" ? " is-selected" : "") + '" type="button" data-action="accepted" data-id="' + id + '">Accept</button>' +
        '<button class="reschedule-btn' + (status === "rescheduled" ? " is-selected" : "") + '" type="button" data-action="rescheduled" data-id="' + id + '">Reschedule (' + escapeHtml(selectedSlot) + ")</button>" +
        '<button class="pending-btn' + (status === "pending" ? " is-selected" : "") + '" type="button" data-action="pending" data-id="' + id + '">Pending</button>' +
        '<button class="danger" type="button" data-action="delete" data-id="' + id + '">Delete</button>' +
        "</div>" +
        "</article>"
      );
    })
    .join("");
}

async function updateAppointmentStatus(id, action) {
  try {
    const apptRef = doc(db, "appointments", id);
    if (action === "delete") {
      await deleteDoc(apptRef);
      notifications = notifications.filter((n) => n.id !== id);
      renderNotifications();
    } else if (action === "rescheduled") {
      await updateDoc(apptRef, {
        status: "rescheduled",
        requestedStart: selectedSlot,
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(apptRef, {
        status: action,
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    console.error("Appointment update failed:", err);
  }
}

appointmentListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action][data-id]");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-action");
  if (!id || !action) return;
  await updateAppointmentStatus(id, action);
});

// Live members feed, add, search, WhatsApp/Email outreach, and remove
function startMembersFeed() {
  if (!memberListEl) return;

  const unsub = onSnapshot(
    collection(db, "members"),
    (snapshot) => {
      allMembers = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.name || a.fullName || "").localeCompare(b.name || b.fullName || ""));
      updateStatsAndBanner();
      renderMembers(memberSearchEl?.value || "");
    },
    (err) => {
      console.error("Members feed error:", err);
      memberListEl.innerHTML = `<p class="muted">Could not load members: ${escapeHtml(err.message)}</p>`;
    }
  );
  unsubscribers.push(unsub);
}

function renderMembers(filterText = "") {
  if (!memberListEl) return;
  const needle = filterText.trim().toLowerCase();

  const filtered = allMembers.filter((m) => {
    if (!needle) return true;
    const haystack = [
      m.name,
      m.fullName,
      m.email,
      m.phone,
      m.tiktok,
      m.facebook
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });

  if (filtered.length === 0) {
    memberListEl.innerHTML =
      allMembers.length === 0
        ? '<p class="muted">No members added yet.</p>'
        : '<p class="muted">No matching members found for "' + escapeHtml(filterText) + '".</p>';
    return;
  }

  const customMsg = messageBoxEl?.value.trim() || "";

  memberListEl.innerHTML = filtered
    .map((m) => {
      const displayName = m.name || m.fullName || "Unnamed Member";
      const cleanPhone = String(m.phone || "").replace(/[^\d]/g, "");
      const waHref = cleanPhone
        ? "https://wa.me/" + cleanPhone + (customMsg ? "?text=" + encodeURIComponent(customMsg) : "")
        : "";
      const mailHref = m.email
        ? "mailto:" + encodeURIComponent(m.email) + (customMsg ? "?body=" + encodeURIComponent(customMsg) : "")
        : "";
      const addedDate = formatDateTime(m.createdAt || m.CreateAt);

      return (
        '<article class="member-item">' +
        "<div><strong>" + escapeHtml(displayName) + "</strong></div>" +
        '<div class="muted">' + escapeHtml(m.email || "") + (m.phone ? " · " + escapeHtml(m.phone) : "") + "</div>" +
        (m.tiktok || m.facebook
          ? '<div class="muted" style="font-size:0.78rem; margin-top:3px;">' +
            [m.tiktok ? `TikTok: ${escapeHtml(m.tiktok)}` : "", m.facebook ? `Facebook: ${escapeHtml(m.facebook)}` : ""]
              .filter(Boolean)
              .join(" · ") +
            "</div>"
          : "") +
        '<div class="item-date">Added: ' + escapeHtml(addedDate) + "</div>" +
        '<div class="btn-row">' +
        (mailHref ? '<a class="btn-link" href="' + mailHref + '">Email</a>' : "") +
        (waHref ? '<a class="btn-link" href="' + waHref + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' : "") +
        '<button class="danger" type="button" data-delete-member="' + escapeHtml(m.id) + '">Remove</button>' +
        "</div>" +
        "</article>"
      );
    })
    .join("");
}

memberSearchEl?.addEventListener("input", (e) => renderMembers(e.target.value));
memberSearchEl?.addEventListener("keyup", (e) => renderMembers(e.target.value));
memberSearchBtn?.addEventListener("click", () => renderMembers(memberSearchEl?.value || ""));
messageBoxEl?.addEventListener("input", () => renderMembers(memberSearchEl?.value || ""));

memberForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const saveBtn = memberForm.querySelector('button[type="submit"]');
  const name = document.getElementById("member-name")?.value.trim() || "";
  const phone = document.getElementById("member-phone")?.value.trim() || "";
  const email = document.getElementById("member-email")?.value.trim() || "";
  const tiktok = document.getElementById("member-tiktok")?.value.trim() || "";
  const facebook = document.getElementById("member-facebook")?.value.trim() || "";

  if (!name) {
    if (memberStatusEl) memberStatusEl.textContent = "Please enter the member's full name.";
    return;
  }

  if (saveBtn) saveBtn.disabled = true;
  if (memberStatusEl) memberStatusEl.textContent = "Saving member...";

  try {
    await addDoc(collection(db, "members"), {
      name,
      fullName: name,
      phone,
      email,
      tiktok,
      facebook,
      createdAt: serverTimestamp()
    });
    memberForm.reset();
    if (memberSearchEl) memberSearchEl.value = "";
    if (memberStatusEl) memberStatusEl.textContent = `Saved ${name} to members.`;
  } catch (err) {
    console.error("Add member failed:", err);
    if (memberStatusEl) memberStatusEl.textContent = `Save failed: ${err.message}`;
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
});

memberListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-delete-member]");
  if (!btn) return;
  const memberId = btn.getAttribute("data-delete-member");
  if (!memberId) return;

  try {
    await deleteDoc(doc(db, "members", memberId));
  } catch (err) {
    console.error("Delete member failed:", err);
  }
});
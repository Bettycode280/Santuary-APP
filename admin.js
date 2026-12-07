import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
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
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Paste your FULL Sanctuary-App Web config from Firebase Console -> Project Settings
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

// DOM elements matched to admin.html
const loginBox = document.getElementById("mc-login-box");
const dashboardBox = document.getElementById("mc-dashboard");
const loginForm = document.getElementById("mc-login-form");
const authStatus = document.getElementById("mc-auth-status");
const signOutBtn = document.getElementById("mc-sign-out-btn");
const refreshBtn = document.getElementById("mc-refresh-btn");
const submitBtn = loginForm?.querySelector('button[type="submit"]');

const statApptsEl = document.getElementById("stat-appts");
const statPrayersEl = document.getElementById("stat-prayers");
const statMembersEl = document.getElementById("stat-members");
const alertBannerEl = document.getElementById("mc-alert-banner");

const liveFeedEl = document.getElementById("mc-live-feed");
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
let allPrayers = [];
let allAppointments = [];
let allMembers = [];
let selectedSlot = "Tue · 10:00 AM";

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
    .replaceAll("'", "&#39;");
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.seconds === "number") return ts.seconds * 1000;
  const parsed = Date.parse(ts);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function unsubscribeAllFeeds() {
  unsubscribers.forEach((unsub) => {
    try {
      unsub();
    } catch (_) {}
  });
  unsubscribers = [];
  allPrayers = [];
  allAppointments = [];
  allMembers = [];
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

// Slot selection for appointment rescheduling
function setSelectedSlot(slotText) {
  selectedSlot = slotText;
  if (selectedSlotLabelEl) {
    selectedSlotLabelEl.textContent = `Selected: ${slotText}`;
  }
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
    startAllFeeds();
  } catch (err) {
    console.error("Admin role verification error:", err);
    showLoginScreen("Could not verify admin role. Check Firestore rules and users document.");
  }
});

function startAllFeeds() {
  startPrayerFeed();
  startAppointmentsFeed();
  startMembersFeed();
}

function updateStatsAndBanner() {
  if (statPrayersEl) statPrayersEl.textContent = String(allPrayers.length);
  if (statApptsEl) statApptsEl.textContent = String(allAppointments.length);
  if (statMembersEl) statMembersEl.textContent = String(allMembers.length);

  const newPrayers = allPrayers.filter((p) => (p.status || "new") === "new").length;
  const pendingAppts = allAppointments.filter((a) => (a.status || "pending") === "pending").length;

  if (alertBannerEl) {
    if (newPrayers > 0 || pendingAppts > 0) {
      alertBannerEl.hidden = false;
      alertBannerEl.textContent = `Live Alerts: ${pendingAppts} pending appointment(s) and ${newPrayers} new prayer request(s).`;
    } else {
      alertBannerEl.hidden = true;
    }
  }

  renderCombinedLiveFeed();
}

function renderCombinedLiveFeed() {
  if (!liveFeedEl) return;

  const combined = [
    ...allPrayers.map((p) => ({
      kind: "Prayer",
      sortTime: toMillis(p.createdAt || p.CreateAt),
      data: p
    })),
    ...allAppointments.map((a) => ({
      kind: "Appointment",
      sortTime: toMillis(a.createdAt || a.CreateAt || a.requestedStart),
      data: a
    }))
  ].sort((a, b) => b.sortTime - a.sortTime);

  if (combined.length === 0) {
    liveFeedEl.innerHTML = '<p class="muted">No live prayer requests or appointments yet.</p>';
    return;
  }

  liveFeedEl.innerHTML = combined
    .map((entry) => {
      if (entry.kind === "Prayer") {
        const p = entry.data;
        const name = p.requesterName || p.name || "Anonymous";
        const text = p.requestText || p.request || p.message || "";
        const status = p.status || "new";
        const pillClass = status === "new" ? "pill pill-new" : "pill pill-ok";
        return (
          '<article class="feed-item">' +
          '<div class="item-top"><span>Prayer · <strong>' + escapeHtml(name) + '</strong></span>' +
          '<span class="' + pillClass + '">' + escapeHtml(status) + "</span></div>" +
          "<div>" + escapeHtml(text) + "</div>" +
          (p.isPrivate ? '<div class="muted" style="margin-top:4px;">Private request</div>' : "") +
          '<div class="btn-row">' +
          '<button type="button" data-prayer-status="prayed" data-id="' + escapeHtml(p.id) + '">Mark Prayed</button>' +
          "</div>" +
          "</article>"
        );
      }

      const a = entry.data;
      const status = a.status || "pending";
      const pillClass =
        status === "rejected" ? "pill pill-no" : status === "received" ? "pill pill-ok" : "pill pill-new";
      return (
        '<article class="feed-item">' +
        '<div class="item-top"><span>Appointment · <strong>' + escapeHtml(a.requesterName || "Requester") + '</strong></span>' +
        '<span class="' + pillClass + '">' + escapeHtml(status) + "</span></div>" +
        '<div class="muted">' + escapeHtml(a.requestedStart || "") + "</div>" +
        "</article>"
      );
    })
    .join("");
}

liveFeedEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-prayer-status][data-id]");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  const status = btn.getAttribute("data-prayer-status");
  if (!id || !status) return;

  try {
    await updateDoc(doc(db, "prayerRequests", id), {
      status,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    console.error("Prayer status update failed:", err);
  }
});

// Listen without orderBy so docs with CreateAt or missing createdAt are NEVER dropped
function startPrayerFeed() {
  const unsub = onSnapshot(
    collection(db, "prayerRequests"),
    (snapshot) => {
      allPrayers = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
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
        status === "rejected" ? "pill pill-no" : status === "received" ? "pill pill-ok" : "pill pill-new";

      return (
        '<article class="appt-item" data-appt-id="' + id + '">' +
        '<div class="item-top"><strong>' + escapeHtml(appt.requesterName || "Requester") + "</strong>" +
        '<span class="' + pillClass + '">' + escapeHtml(status) + "</span></div>" +
        '<div class="muted">' + escapeHtml(appt.requesterEmail || "") + "</div>" +
        "<div>Requested: " + escapeHtml(appt.requestedStart || "") +
        (appt.timeZone ? " (" + escapeHtml(appt.timeZone) + ")" : "") + "</div>" +
        '<div class="btn-row">' +
        '<button class="primary" type="button" data-action="received" data-id="' + id + '">Receive</button>' +
        '<button type="button" data-action="rescheduled" data-id="' + id + '">Reschedule (' + escapeHtml(selectedSlot) + ")</button>" +
        '<button class="danger" type="button" data-action="rejected" data-id="' + id + '">Reject</button>' +
        "</div>" +
        "</article>"
      );
    })
    .join("");
}

appointmentListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action][data-id]");
  if (!btn) return;

  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-action");
  if (!id || !action) return;

  try {
    if (action === "rescheduled") {
      await updateDoc(doc(db, "appointments", id), {
        status: "rescheduled",
        requestedStart: selectedSlot,
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(doc(db, "appointments", id), {
        status: action,
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    console.error("Appointment update failed:", err);
  }
});

// Live members feed, add, search, WhatsApp/Email outreach, and remove
function startMembersFeed() {
  if (!memberListEl) return;

  const unsub = onSnapshot(
    collection(db, "members"),
    (snapshot) => {
      allMembers = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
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
    return (
      (m.name || "").toLowerCase().includes(needle) ||
      (m.email || "").toLowerCase().includes(needle) ||
      (m.phone || "").toLowerCase().includes(needle)
    );
  });

  if (filtered.length === 0) {
    memberListEl.innerHTML = '<p class="muted">No matching members found.</p>';
    return;
  }

  const customMsg = messageBoxEl?.value.trim() || "";

  memberListEl.innerHTML = filtered
    .map((m) => {
      const cleanPhone = String(m.phone || "").replace(/[^\d]/g, "");
      const waHref = cleanPhone
        ? "https://wa.me/" + cleanPhone + (customMsg ? "?text=" + encodeURIComponent(customMsg) : "")
        : "";
      const mailHref = m.email
        ? "mailto:" + encodeURIComponent(m.email) + (customMsg ? "?body=" + encodeURIComponent(customMsg) : "")
        : "";

      return (
        '<article class="member-item">' +
        "<div><strong>" + escapeHtml(m.name || "Member") + "</strong></div>" +
        '<div class="muted">' + escapeHtml(m.email || "") + (m.phone ? " · " + escapeHtml(m.phone) : "") + "</div>" +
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
memberSearchBtn?.addEventListener("click", () => renderMembers(memberSearchEl?.value || ""));
messageBoxEl?.addEventListener("input", () => renderMembers(memberSearchEl?.value || ""));

memberForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("member-name")?.value.trim() || "";
  const phone = document.getElementById("member-phone")?.value.trim() || "";
  const email = document.getElementById("member-email")?.value.trim() || "";
  const tiktok = document.getElementById("member-tiktok")?.value.trim() || "";
  const facebook = document.getElementById("member-facebook")?.value.trim() || "";
  if (!name) return;

  try {
    await addDoc(collection(db, "members"), {
      name,
      phone,
      email,
      tiktok,
      facebook,
      createdAt: serverTimestamp()
    });
    memberForm.reset();
    if (memberStatusEl) memberStatusEl.textContent = "Member saved.";
  } catch (err) {
    console.error("Add member failed:", err);
    if (memberStatusEl) memberStatusEl.textContent = `Save failed: ${err.message}`;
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
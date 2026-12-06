import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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

// Elements
const loginBox = document.getElementById("mc-login-box");
const loginForm = document.getElementById("mc-login-form");
const authStatus = document.getElementById("mc-auth-status");
const dashboard = document.getElementById("mc-dashboard");
const signOutBtn = document.getElementById("mc-sign-out-btn");
const refreshBtn = document.getElementById("mc-refresh-btn");
const alertBanner = document.getElementById("mc-alert-banner");

const statAppts = document.getElementById("stat-appts");
const statPrayers = document.getElementById("stat-prayers");
const statMembers = document.getElementById("stat-members");

const liveFeedEl = document.getElementById("mc-live-feed");
const apptListEl = document.getElementById("mc-appointment-list");
const quickSlotsEl = document.getElementById("mc-quick-slots");
const customDayEl = document.getElementById("mc-custom-day");
const customTimeEl = document.getElementById("mc-custom-time");
const selectedSlotLabel = document.getElementById("mc-selected-slot-label");

const memberForm = document.getElementById("mc-member-form");
const memberStatus = document.getElementById("mc-member-status");
const memberSearchInput = document.getElementById("mc-member-search");
const memberSearchBtn = document.getElementById("mc-member-search-btn");
const messageBox = document.getElementById("mc-message-box");
const memberListEl = document.getElementById("mc-member-list");

let selectedSlot = "Tue · 10:00 AM";
let prayersCache = [];
let apptsCache = [];
let membersCache = [];
let seenPrayerIds = null;
let seenApptIds = null;
let unsubscribers = [];

function esc(val = "") {
  return String(val)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showAlert(msg) {
  if (!alertBanner) return;
  alertBanner.hidden = false;
  alertBanner.textContent = msg;
}

function formatTime(ts) {
  if (!ts) return "Just now";
  if (typeof ts.toDate === "function") return ts.toDate().toLocaleString();
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? "Just now" : d.toLocaleString();
}

function pillClass(status = "") {
  const s = status.toLowerCase();
  if (s === "received" || s === "prayed") return "pill pill-ok";
  if (s === "rejected") return "pill pill-no";
  return "pill pill-new";
}

function syncCustomSlot() {
  const day = customDayEl?.value;
  const time = customTimeEl?.value;
  if (day) {
    selectedSlot = `${day} · ${time || "10:00"}`;
    if (selectedSlotLabel) selectedSlotLabel.textContent = `Selected: ${selectedSlot}`;
    quickSlotsEl?.querySelectorAll(".slot-chip").forEach((b) => b.classList.remove("active"));
  }
}

quickSlotsEl?.addEventListener("click", (e) => {
  const chip = e.target.closest(".slot-chip");
  if (!chip) return;
  quickSlotsEl.querySelectorAll(".slot-chip").forEach((b) => b.classList.remove("active"));
  chip.classList.add("active");
  selectedSlot = chip.dataset.slot || "Tue · 10:00 AM";
  if (selectedSlotLabel) selectedSlotLabel.textContent = `Selected: ${selectedSlot}`;
});

customDayEl?.addEventListener("change", syncCustomSlot);
customTimeEl?.addEventListener("change", syncCustomSlot);

function renderStatsAndFeed() {
  const pendingAppts = apptsCache.filter((a) => (a.status || "pending") === "pending").length;
  if (statAppts) statAppts.textContent = String(pendingAppts);
  if (statPrayers) statPrayers.textContent = String(prayersCache.length);
  if (statMembers) statMembers.textContent = String(membersCache.length);

  if (!liveFeedEl) return;
  const combined = [
    ...apptsCache.map((a) => ({
      kind: "Appointment Alert",
      title: a.requesterName || a.name || "Member",
      detail: `${a.reason || "Pastoral visit"} (${a.preferredSlot || "Flexible"})`,
      status: a.status || "pending",
      ts: a.createdAt
    })),
    ...prayersCache.map((p) => ({
      kind: "Prayer Request",
      title: p.requesterName || "Anonymous",
      detail: p.requestText || "",
      status: p.status || "new",
      ts: p.createdAt
    }))
  ];

  if (!combined.length) {
    liveFeedEl.innerHTML = `<p class="muted">No live alerts or prayer requests yet.</p>`;
    return;
  }

  liveFeedEl.innerHTML = combined
    .slice(0, 12)
    .map(
      (item) => `
      <article class="feed-item">
        <div class="item-top">
          <strong>${esc(item.kind)} · ${esc(item.title)}</strong>
          <span class="${pillClass(item.status)}">${esc(item.status)}</span>
        </div>
        <p style="margin: 0; font-size: 0.92rem; line-height: 1.5;">${esc(item.detail)}</p>
        <div class="muted" style="margin-top: 6px; font-size: 0.78rem;">${esc(formatTime(item.ts))}</div>
      </article>
    `
    )
    .join("");
}

function renderAppointments() {
  if (!apptListEl) return;
  if (!apptsCache.length) {
    apptListEl.innerHTML = `<p class="muted" style="margin-top: 12px;">No appointment requests right now.</p>`;
    return;
  }

  apptListEl.innerHTML = apptsCache
    .map((appt) => {
      const status = appt.status || "pending";
      return `
        <article class="appt-item">
          <div class="item-top">
            <strong>${esc(appt.requesterName || appt.name || "Guest")}</strong>
            <span class="${pillClass(status)}">${esc(status)}</span>
          </div>
          <p style="margin: 0 0 6px; font-size: 0.92rem;">${esc(appt.reason || "Pastoral appointment")}</p>
          <div class="muted" style="font-size: 0.82rem;">
            Requested: ${esc(appt.preferredSlot || "Any time")}
            ${appt.scheduledSlot ? ` · Scheduled: <strong>${esc(appt.scheduledSlot)}</strong>` : ""}
          </div>
          <div class="btn-row">
            <button type="button" class="primary" data-appt-action="received" data-id="${esc(appt.id)}">Receive</button>
            <button type="button" data-appt-action="rescheduled" data-id="${esc(appt.id)}">Reschedule (${esc(selectedSlot)})</button>
            <button type="button" class="danger" data-appt-action="rejected" data-id="${esc(appt.id)}">Reject</button>
          </div>
        </article>
      `;
    })
    .join("");
}

apptListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-appt-action]");
  if (!btn) return;
  const action = btn.dataset.apptAction;
  const id = btn.dataset.id;
  if (!id || !action) return;

  const updates = { status: action };
  if (action === "rescheduled") {
    updates.scheduledSlot = selectedSlot;
  }

  try {
    await updateDoc(doc(db, "appointments", id), updates);
    showAlert(`Appointment marked as ${action}${action === "rescheduled" ? ` (${selectedSlot})` : ""}.`);
  } catch (err) {
    console.error("Appointment update failed:", err);
    showAlert(`Could not update appointment (${err.code || "error"}).`);
  }
});

function buildMemberLinks(member) {
  const text = encodeURIComponent(
    messageBox?.value.trim() || `Hello ${member.name || "friend"}, greeting from Glorywheel.`
  );
  const cleanPhone = String(member.phone || "").replace(/[^\d]/g, "");
  const waHref = cleanPhone ? `https://wa.me/${cleanPhone}?text=${text}` : "";
  const mailHref = member.email
    ? `mailto:${encodeURIComponent(member.email)}?subject=${encodeURIComponent("Glorywheel")}&body=${text}`
    : "";

  const ttRaw = String(member.tiktok || "").replace(/^@/, "").trim();
  const ttHref = ttRaw
    ? ttRaw.startsWith("http")
      ? ttRaw
      : `https://www.tiktok.com/@${encodeURIComponent(ttRaw)}`
    : "";

  const fbRaw = String(member.facebook || "").trim();
  const fbHref = fbRaw
    ? fbRaw.startsWith("http")
      ? fbRaw
      : `https://www.facebook.com/${encodeURIComponent(fbRaw.replace(/^@/, ""))}`
    : "";

  return { waHref, mailHref, ttHref, fbHref };
}

function renderMembers(filterText = "") {
  if (!memberListEl) return;
  const q = filterText.trim().toLowerCase();
  const list = q
    ? membersCache.filter((m) =>
        [m.name, m.phone, m.email, m.tiktok, m.facebook]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      )
    : membersCache;

  if (!list.length) {
    memberListEl.innerHTML = `<p class="muted">No matching members found.</p>`;
    return;
  }

  memberListEl.innerHTML = list
    .map((m) => {
      const { waHref, mailHref, ttHref, fbHref } = buildMemberLinks(m);
      return `
        <article class="member-item">
          <div class="item-top">
            <strong>${esc(m.name || "Member")}</strong>
            <span class="muted">${esc(m.phone || "")}</span>
          </div>
          <div class="muted" style="font-size: 0.84rem;">${esc(m.email || "")}</div>
          <div class="btn-row">
            ${waHref ? `<a class="btn-link" href="${esc(waHref)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
            ${mailHref ? `<a class="btn-link" href="${esc(mailHref)}">Email</a>` : ""}
            ${ttHref ? `<a class="btn-link" href="${esc(ttHref)}" target="_blank" rel="noopener">TikTok</a>` : ""}
            ${fbHref ? `<a class="btn-link" href="${esc(fbHref)}" target="_blank" rel="noopener">Facebook</a>` : ""}
            <button type="button" class="danger" data-delete-member="${esc(m.id)}">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

memberForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("member-name")?.value.trim() || "";
  const phone = document.getElementById("member-phone")?.value.trim() || "";
  const email = document.getElementById("member-email")?.value.trim() || "";
  const tiktok = document.getElementById("member-tiktok")?.value.trim() || "";
  const facebook = document.getElementById("member-facebook")?.value.trim() || "";
  if (!name || !phone || !email) return;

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
    if (memberStatus) memberStatus.textContent = `Saved ${name} to directory.`;
  } catch (err) {
    console.error("Save member failed:", err);
    if (memberStatus) memberStatus.textContent = `Error saving member (${err.code || "error"}).`;
  }
});

memberSearchBtn?.addEventListener("click", () => {
  renderMembers(memberSearchInput?.value || "");
});

memberSearchInput?.addEventListener("input", () => {
  renderMembers(memberSearchInput.value || "");
});

messageBox?.addEventListener("input", () => {
  renderMembers(memberSearchInput?.value || "");
});

memberListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-delete-member]");
  if (!btn) return;
  const id = btn.dataset.deleteMember;
  if (!id) return;

  try {
    await deleteDoc(doc(db, "members", id));
    showAlert("Member removed from directory.");
  } catch (err) {
    console.error("Delete member failed:", err);
    showAlert(`Could not delete member (${err.code || "error"}).`);
  }
});

function stopListeners() {
  unsubscribers.forEach((fn) => fn());
  unsubscribers = [];
  seenPrayerIds = null;
  seenApptIds = null;
}

function startListeners() {
  stopListeners();

  const unsubPrayers = onSnapshot(
    query(collection(db, "prayerRequests"), orderBy("createdAt", "desc")),
    (snap) => {
      const ids = new Set(snap.docs.map((d) => d.id));
      if (seenPrayerIds !== null) {
        const added = snap.docs.filter((d) => !seenPrayerIds.has(d.id)).length;
        if (added > 0) showAlert(`${added} new prayer request${added > 1 ? "s" : ""} arrived.`);
      }
      seenPrayerIds = ids;
      prayersCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderStatsAndFeed();
    },
    (err) => console.error("Prayer feed error:", err)
  );

  const unsubAppts = onSnapshot(
    query(collection(db, "appointments"), orderBy("createdAt", "desc")),
    (snap) => {
      const ids = new Set(snap.docs.map((d) => d.id));
      if (seenApptIds !== null) {
        const added = snap.docs.filter((d) => !seenApptIds.has(d.id)).length;
        if (added > 0) showAlert(`${added} new appointment alert${added > 1 ? "s" : ""} arrived.`);
      }
      seenApptIds = ids;
      apptsCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderStatsAndFeed();
      renderAppointments();
    },
    (err) => console.error("Appointments feed error:", err)
  );

  const unsubMembers = onSnapshot(
    query(collection(db, "members"), orderBy("createdAt", "desc")),
    (snap) => {
      membersCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderStatsAndFeed();
      renderMembers(memberSearchInput?.value || "");
    },
    (err) => console.error("Members feed error:", err)
  );

  unsubscribers = [unsubPrayers, unsubAppts, unsubMembers];
}

refreshBtn?.addEventListener("click", () => {
  if (alertBanner) alertBanner.hidden = true;
  if (auth.currentUser) startListeners();
});

loginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("mc-email")?.value.trim() || "";
  const password = document.getElementById("mc-password")?.value || "";
  if (authStatus) authStatus.textContent = "Signing in...";
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    if (authStatus) authStatus.textContent = err.message || "Sign-in failed.";
  }
});

signOutBtn?.addEventListener("click", async () => {
  stopListeners();
  await signOut(auth);
});

onAuthStateChanged(auth, async (user) => {
  stopListeners();
  if (!user) {
    if (loginBox) loginBox.hidden = false;
    if (dashboard) dashboard.hidden = true;
    if (signOutBtn) signOutBtn.hidden = true;
    return;
  }

  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists() && snap.data()?.role === "admin") {
      if (loginBox) loginBox.hidden = true;
      if (dashboard) dashboard.hidden = false;
      if (signOutBtn) signOutBtn.hidden = false;
      if (authStatus) authStatus.textContent = "";
      startListeners();
    } else {
      if (loginBox) loginBox.hidden = false;
      if (dashboard) dashboard.hidden = true;
      if (signOutBtn) signOutBtn.hidden = false;
      if (authStatus) authStatus.textContent = "Account is not marked as admin in users/<uid>.";
    }
  } catch (err) {
    console.error("Admin verification failed:", err);
    if (authStatus) authStatus.textContent = "Failed to verify pastor permissions.";
  }
});
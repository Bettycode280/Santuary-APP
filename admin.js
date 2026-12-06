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
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Paste your exact Sanctuary-App Web config from Firebase Console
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
const analytics = getAnalytics(app);
// DOM elements
const loginBox = document.getElementById("mc-login-box");
const dashboardBox = document.getElementById("mc-dashboard");
const loginForm = document.getElementById("mc-login-form");
const authStatus = document.getElementById("mc-auth-status");
const logoutBtn = document.getElementById("mc-logout-btn");
const submitBtn = loginForm?.querySelector('button[type="submit"]');

const prayerFeedEl = document.getElementById("mc-prayer-feed");
const appointmentsListEl = document.getElementById("mc-appointments-list");
const membersListEl = document.getElementById("mc-members-list");
const memberSearchEl = document.getElementById("mc-member-search");
const addMemberForm = document.getElementById("mc-add-member-form");

let unsubscribers = [];
let allMembers = [];

function withTimeout(promise, ms = 12000) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Sign-in timed out. Check network or Firebase settings.")), ms)
    )
  ]);
}

function unsubscribeAllFeeds() {
  unsubscribers.forEach((unsub) => {
    try {
      unsub();
    } catch (_) {
      // Ignore cleanup errors on already-closed listeners
    }
  });
  unsubscribers = [];
  allMembers = [];
}

function showLoginScreen(message = "") {
  if (dashboardBox) dashboardBox.hidden = true;
  if (loginBox) loginBox.hidden = false;
  if (authStatus && message) authStatus.textContent = message;
}

function showDashboard(email = "") {
  if (loginBox) loginBox.hidden = true;
  if (dashboardBox) dashboardBox.hidden = false;
  if (authStatus) authStatus.textContent = email ? `Signed in as ${email}` : "";
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Sign-in handler with timeout and double-submit guard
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
        err.code === "auth/quota-exceeded"
          ? "Too many sign-in attempts right now. Wait a few minutes and try again."
          : err.message || "Sign-in failed.";
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

logoutBtn?.addEventListener("click", async () => {
  unsubscribeAllFeeds();
  await signOut(auth);
});

// Gate dashboard and Firestore listeners on auth + users/<uid>.role === "admin"
onAuthStateChanged(auth, async (user) => {
  unsubscribeAllFeeds();

  if (!user) {
    showLoginScreen("Sign in with your pastor account.");
    return;
  }

  if (authStatus) authStatus.textContent = "Verifying pastor role...";

  try {
    const userDocRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userDocRef);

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

// Live prayer requests feed
function startPrayerFeed() {
  if (!prayerFeedEl) return;
  const q = query(collection(db, "prayerRequests"), orderBy("createdAt", "desc"));

  const unsub = onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        prayerFeedEl.innerHTML = "<p>No prayer requests yet.</p>";
        return;
      }

      prayerFeedEl.innerHTML = snapshot.docs
        .map((d) => {
          const item = d.data();
          return (
            '<article class="mc-card">' +
            "<strong>" + escapeHtml(item.name || "Anonymous") + "</strong>" +
            "<p>" + escapeHtml(item.request || item.message || "") + "</p>" +
            "</article>"
          );
        })
        .join("");
    },
    (err) => {
      console.error("Prayer feed error:", err);
    }
  );

  unsubscribers.push(unsub);
}

// Live appointments feed & triage actions
function startAppointmentsFeed() {
  if (!appointmentsListEl) return;
  const q = query(collection(db, "appointments"), orderBy("requestedStart", "asc"));

  const unsub = onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        appointmentsListEl.innerHTML = "<p>No appointment requests.</p>";
        return;
      }

      appointmentsListEl.innerHTML = snapshot.docs
        .map((d) => {
          const appt = d.data();
          const status = appt.status || "pending";
          const id = escapeHtml(d.id);
          return (
            '<article class="mc-card" data-appt-id="' + id + '">' +
            "<div><strong>" + escapeHtml(appt.requesterName || "Requester") + "</strong> (" + escapeHtml(status) + ")</div>" +
            "<div>" + escapeHtml(appt.requesterEmail || "") + "</div>" +
            "<div>Requested: " + escapeHtml(appt.requestedStart || "") + " (" + escapeHtml(appt.timeZone || "") + ")</div>" +
            '<div class="mc-actions">' +
            '<button type="button" data-action="received" data-id="' + id + '">Receive</button>' +
            '<button type="button" data-action="rescheduled" data-id="' + id + '">Reschedule</button>' +
            '<button type="button" data-action="rejected" data-id="' + id + '">Reject</button>' +
            "</div>" +
            "</article>"
          );
        })
        .join("");
    },
    (err) => {
      console.error("Appointments feed error:", err);
    }
  );

  unsubscribers.push(unsub);
}

appointmentsListEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action][data-id]");
  if (!btn) return;

  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-action");
  if (!id || !action) return;

  const apptRef = doc(db, "appointments", id);
  try {
    if (action === "rescheduled") {
      const nextStart = window.prompt("Enter new requested start date/time (ISO or readable date):");
      if (!nextStart) return;
      await updateDoc(apptRef, {
        status: "rescheduled",
        requestedStart: nextStart.trim(),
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
});

// Live members feed, add, search, outreach, and delete
function startMembersFeed() {
  if (!membersListEl) return;
  const q = query(collection(db, "members"), orderBy("name", "asc"));

  const unsub = onSnapshot(
    q,
    (snapshot) => {
      allMembers = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderMembers(memberSearchEl?.value || "");
    },
    (err) => {
      console.error("Members feed error:", err);
    }
  );

  unsubscribers.push(unsub);
}

function renderMembers(filterText = "") {
  if (!membersListEl) return;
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
    membersListEl.innerHTML = "<p>No matching members found.</p>";
    return;
  }

  membersListEl.innerHTML = filtered
    .map((m) => {
      const cleanPhone = String(m.phone || "").replace(/[^\d]/g, "");
      const waHref = cleanPhone ? "https://wa.me/" + cleanPhone : "";
      const mailHref = m.email ? "mailto:" + encodeURIComponent(m.email) : "";
      const emailLink = mailHref ? '<a href="' + mailHref + '">Email</a>' : "";
      const waLink = waHref ? '<a href="' + waHref + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' : "";

      return (
        '<article class="mc-card">' +
        "<div><strong>" + escapeHtml(m.name || "Member") + "</strong></div>" +
        "<div>" + escapeHtml(m.email || "") + (m.phone ? " • " + escapeHtml(m.phone) : "") + "</div>" +
        '<div class="mc-actions">' +
        emailLink +
        waLink +
        '<button type="button" data-delete-member="' + escapeHtml(m.id) + '">Remove</button>' +
        "</div>" +
        "</article>"
      );
    })
    .join("");
}

memberSearchEl?.addEventListener("input", (e) => {
  renderMembers(e.target.value);
});

addMemberForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nameInput = document.getElementById("mc-member-name");
  const emailInput = document.getElementById("mc-member-email");
  const phoneInput = document.getElementById("mc-member-phone");

  const name = nameInput?.value.trim() || "";
  const email = emailInput?.value.trim() || "";
  const phone = phoneInput?.value.trim() || "";
  if (!name) return;

  try {
    await addDoc(collection(db, "members"), {
      name,
      email,
      phone,
      createdAt: serverTimestamp()
    });
    addMemberForm.reset();
  } catch (err) {
    console.error("Add member failed:", err);
  }
});

membersListEl?.addEventListener("click", async (e) => {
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
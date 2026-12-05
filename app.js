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

const WORD_TAB_ORDER = ["bible", "message", "prayer"];
let appData = { reflections: [], songs: [] };
let currentIndex = 0;

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&")
        .replace(/</g, "<")
        .replace(/>/g, ">")
        .replace(/"/g, """);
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

    const wordsPanel = document.getElementById("wordsPanel");
    if (wordsPanel) {
        wordsPanel.classList.add("active");
    }

    const target = document.getElementById(panelId) || wordsPanel;
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    setMenuOpen(false);
}

function selectWordTab(tabName) {
    const wordsPanel = document.getElementById("wordsPanel");
    if (wordsPanel) wordsPanel.classList.add("active");

    document.querySelectorAll(".sub-tab").forEach(btn => {
        const active = btn.dataset.wordTab === tabName;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
    });

    document.querySelectorAll(".word-view").forEach(view => {
        const isMatch = view.id === tabName;
        view.classList.toggle("active", isMatch);
        view.hidden = !isMatch;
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

function initBibleReader() {
    const bookSelect = document.getElementById("bookSelect");
    const chapterSelect = document.getElementById("chapterSelect");
    const bibleLangSelect = document.getElementById("bibleLangSelect");
    const chapterContent = document.getElementById("chapterContent");
    if (!bookSelect || !chapterSelect || !chapterContent) return;

    bookSelect.innerHTML = BIBLE_BOOKS.map(b =>
        `<option value="${b.id}" data-name="${b.name}" data-chapters="${b.chapters}">${b.name}</option>`
    ).join("");

    function populateChapters() {
        const count = Number(bookSelect.selectedOptions[0]?.dataset.chapters || 1);
        chapterSelect.innerHTML = Array.from({ length: count }, (_, i) =>
            `<option value="${i + 1}">Chapter ${i + 1}</option>`
        ).join("");
        loadChapter();
    }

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
    const wordsPanel = document.getElementById("wordsPanel");
    if (wordsPanel) wordsPanel.classList.add("active");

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
        // Fallback reflections are used automatically
    }

    renderReflection();
}

function initSanctuaryPanels() {
    const PRIVATE_PRAYER_KEY = "sanctuary_private_prayers";
    const PUBLIC_TESTIMONY_KEY = "sanctuary_public_testimonies";

    // 1. PRIVATE PRAYER REQUEST PANEL (Saved privately on this device, revealed in drawer)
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

    // 2. PUBLIC TESTIMONIES PANEL (Scrollable community praise reports)
    const testimonyForm = document.getElementById("testimony-form");
    const testimonyList = document.getElementById("testimony-list");
    const starterTestimonies = [
        {
            name: "David K.",
            title: "Restored Health",
            text: "After weeks of prayer and holding onto Scripture, my medical report came back completely clear!"
        },
        {
            name: "Grace O.",
            title: "Peace in Transition",
            text: "God provided shelter and peace right when our family needed a new start."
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
        if (!testimonyList) return;
        testimonyList.innerHTML = testimonies.map(item => `
            <div class="feed-card">
                <div class="feed-card-header">
                    <strong>${escapeHtml(item.title)}</strong>
                    <span>Public · by ${escapeHtml(item.name)}</span>
                </div>
                <p class="feed-card-body">${escapeHtml(item.text)}</p>
            </div>
        `).join("");
    }

    if (testimonyForm) {
        testimonyForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("testimony-name")?.value.trim() || "";
            const title = document.getElementById("testimony-title")?.value.trim() || "";
            const text = document.getElementById("testimony-text")?.value.trim() || "";
            if (!name || !title || !text) return;

            testimonies.unshift({ name, title, text });
            localStorage.setItem(PUBLIC_TESTIMONY_KEY, JSON.stringify(testimonies));
            testimonyForm.reset();
            renderTestimonies();
            testimonyList?.scrollTo({ top: 0, behavior: "smooth" });
        });
        renderTestimonies();
    }

    // 3. GLOBAL EVANGELISM PANEL (Tab navigation + Voluntary amount input only)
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
}

initApp();
initSanctuaryPanels();
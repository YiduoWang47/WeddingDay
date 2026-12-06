

const toggle = document.getElementById("nav-toggle");
const sidebar = document.getElementById("sidebar");
const links = sidebar.querySelectorAll('nav a[href^="#"]');

// ---- Mobile: open / close the sidebar ----
function setMenu(open) {
    sidebar.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

toggle.addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));

// Clicking any entry (including Back to Top) scrolls there and closes the menu
sidebar.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
});

// ---- Highlight the section currently in view ----
const sections = [...links].map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) =>
            a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`)
        );
    });
}, { rootMargin: "-40% 0px -55% 0px" });

sections.forEach((s) => observer.observe(s));

// ---- Floaters (phone portrait): slide away once you scroll past the header ----
const floatersEl = document.querySelector(".floaters");
const heroEl = document.querySelector(".hero");

if (floatersEl && heroEl) {
    const arrow = document.createElement("button");
    arrow.type = "button";
    arrow.className = "floaters-arrow";
    // const arrowIcon = document.createElement("span");
    // arrowIcon.className = "floaters-arrow-icon";
    // arrowIcon.textContent = "\u2039";            // ‹
    // arrow.appendChild(arrowIcon);
    arrow.innerHTML =
    '<svg class="floaters-arrow-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
    '<polyline points="16,5 8,12 16,19" fill="none" stroke="currentColor" ' +
    'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    arrow.tabIndex = -1;                     // decorative, so keep it out of the keyboard order
    arrow.setAttribute("aria-label", "Show or hide photos");
    floatersEl.appendChild(arrow);

    // Tapping the arrow opens or closes the photos by hand
    arrow.addEventListener("click", () => floatersEl.classList.toggle("collapsed"));

    // Collapse when less than 25% of the header is still on screen, reopen when it's back
    new IntersectionObserver(([entry]) => {
        floatersEl.classList.toggle("collapsed", entry.intersectionRatio < 0.25);
    }, { threshold: [0.25] }).observe(heroEl);
}

// ---- Countdown ----
// The moment the ceremony starts. The part after the time is the UTC offset
// where the wedding is held: +10:00 for Sydney standard time, +11:00 for
// Sydney daylight saving (roughly October to April).
const WEDDING_TIME = new Date("2027-02-20T14:20:00+11:00");   // placeholder, change me

const countdownEl = document.getElementById("countdown");
const countdownDoneEl = document.getElementById("countdown-done");
const cdDays = document.getElementById("cd-days");
const cdHours = document.getElementById("cd-hours");
const cdMinutes = document.getElementById("cd-minutes");
const cdSeconds = document.getElementById("cd-seconds");

const pad = (n) => String(n).padStart(2, "0");   // 5 -> "05"

// Returns true while there is still time left to count down
function updateCountdown() {
    const msLeft = WEDDING_TIME - Date.now();

    if (Number.isNaN(msLeft)) {            // date typed wrongly: hide it rather than show "NaN"
        countdownEl.hidden = true;
        return false;
    }
    if (msLeft <= 0) {                     // the day has arrived
        countdownEl.hidden = true;
        countdownDoneEl.hidden = false;
        return false;
    }

    const totalSeconds = Math.floor(msLeft / 1000);
    cdDays.textContent = Math.floor(totalSeconds / 86400);
    cdHours.textContent = pad(Math.floor((totalSeconds % 86400) / 3600));
    cdMinutes.textContent = pad(Math.floor((totalSeconds % 3600) / 60));
    cdSeconds.textContent = pad(totalSeconds % 60);
    return true;
}

function tick() {
    if (updateCountdown()) {
        // Wake up exactly at the next whole second of the clock, so the
        // display never drifts or skips
        setTimeout(tick, 1000 - (Date.now() % 1000));
    }
}
tick();

// ---- Polaroids: tap to bring one to the front (touch screens only) ----
const floaters = document.querySelectorAll(".floater");

document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;       // mouse users already get the hover effect

    const tapped = e.target.closest(".floater");   // null if the tap landed elsewhere
    floaters.forEach((p) => p.classList.toggle("is-front", p === tapped));
});

// ---- Map pop-ups: <span class="map-tip" data-map="Place name or address"></span> ----
document.querySelectorAll(".map-tip").forEach((tip) => {
    const start = tip.dataset.start;
    const place = tip.dataset.dest;
    const text = tip.dataset.text;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "map-btn";
    btn.textContent = "\u{1F5FA}\uFE0F";
    btn.setAttribute("aria-label", text ? `Show note: ${text}` : `Show map: ${place}`);
    btn.setAttribute("aria-expanded", "false");

    const pop = document.createElement("span");
    pop.className = "map-pop";

    // const frame = document.createElement("iframe");
    // frame.title = `Map of ${place}`;
    // frame.referrerPolicy = "no-referrer-when-downgrade";
    // pop.appendChild(frame);

    let frame = null;
    if (text) {
        pop.classList.add("text-pop");
        const box = document.createElement("span");
        box.className = "map-pop-text";
        box.innerHTML = text;
        pop.appendChild(box);
    } else {
        frame = document.createElement("iframe");
        frame.title = `Map of ${place}`;
        frame.referrerPolicy = "no-referrer-when-downgrade";
        pop.appendChild(frame);
    }

    tip.append(btn, pop);

    // Place the pop-up next to the icon, kept inside the screen (computers only)
    function position() {
        if (window.matchMedia("(hover: none)").matches) return;   // CSS centres it on touch screens
        const r = btn.getBoundingClientRect();
        const w = pop.offsetWidth || 560;
        const h = pop.offsetHeight || 408; // the magic number for max height in style is 400. 8px bridge. 
        const above = r.bottom + h > window.innerHeight && r.top - h > 0;
        pop.classList.toggle("above", above);
        pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + "px";
        pop.style.top = (above ? r.top - h : r.bottom) + "px";
    }

    function show() {
        // if (!frame.getAttribute("src")) {                         // load the map only the first time it's wanted
        if (frame && !frame.getAttribute("src")) {
            // frame.src = `https://www.google.com/maps?q=${encodeURIComponent(place)}&output=embed`;
            frame.src = `https://www.google.com/maps?saddr=${encodeURIComponent(start)}&daddr=${encodeURIComponent(place)}&output=embed`;
        }
        position();
    }

    tip._position = position;
    tip.addEventListener("mouseenter", show);                     // hover: CSS shows it, this loads and places it

    btn.addEventListener("click", () => {                         // click or tap: pin open / unpin
        const pinned = tip.classList.toggle("pinned");
        btn.setAttribute("aria-expanded", String(pinned));
        if (pinned) show();
    });
});

function closeMaps(except) {
    document.querySelectorAll(".map-tip.pinned").forEach((t) => {
        if (t === except) return;
        t.classList.remove("pinned");
        t.querySelector(".map-btn").setAttribute("aria-expanded", "false");
    });
}

// Press or tap anywhere outside a pinned map to close it
document.addEventListener("pointerdown", (e) => closeMaps(e.target.closest(".map-tip")));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMaps(null); });

// While a map is pinned, keep it beside its icon as the page scrolls or resizes
function repositionMaps() {
    document.querySelectorAll(".map-tip.pinned").forEach((t) => t._position());
}
window.addEventListener("scroll", repositionMaps, { passive: true });
window.addEventListener("resize", repositionMaps);

// ---- Photo galleries: arrows scroll one photo at a time ----
document.querySelectorAll(".gallery").forEach((gallery) => {
    const track = gallery.querySelector(".gallery-track");
    const prev = gallery.querySelector(".gallery-prev");
    const next = gallery.querySelector(".gallery-next");

    function step() {                                    // one photo's width plus the gap between photos
        const item = track.querySelector(".gallery-item");
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        return item.getBoundingClientRect().width + gap;
    }

    function scrollByPhoto(direction) {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const here = track.scrollLeft;
        const trackLeft = track.getBoundingClientRect().left;

        // Where each photo's left edge sits within the scrolling row
        const lefts = [...track.querySelectorAll(".gallery-item")]
            .map((item) => item.getBoundingClientRect().left - trackLeft + here);

        const target = direction > 0
            ? lefts.find((l) => l > here + 1)                   // the next photo to the right
            : [...lefts].reverse().find((l) => l < here - 1);   // the closest photo to the left

        if (target !== undefined) {
            track.scrollTo({ left: target, behavior: calm ? "auto" : "smooth" });
        }
    }

    function update() {                                  // grey out an arrow when there's nothing further that way
        prev.disabled = track.scrollLeft <= 1;
        next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    }

    prev.addEventListener("click", () => scrollByPhoto(-1));
    next.addEventListener("click", () => scrollByPhoto(1));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    // A closed <details> has no size, so measure again when it opens
    const details = gallery.closest("details");
    if (details) details.addEventListener("toggle", update);

    update();
});

// // ---- TEMPORARY: size readout for experimenting. Delete this whole block when done. ----
// (function () {
//     const badge = document.createElement("div");
//     badge.style.cssText =
//         "position:fixed; bottom:8px; left:50%; transform:translateX(-50%);" +
//         "padding:6px 12px; border-radius:6px; background:rgba(0,0,0,0.75);" +
//         "color:#fff; font:13px/1.4 monospace; z-index:99999; pointer-events:none;" +
//         "white-space:nowrap;";
//     document.body.appendChild(badge);

//     // The same conditions your CSS uses, so the label matches what the CSS is doing
//     const landscapePhone = window.matchMedia("(orientation: landscape)");
//     const computer = window.matchMedia("(min-width: 801px)");

//     function update() {
//         let mode = "phone portrait";
//         if (landscapePhone.matches) mode = "phone landscape"; 
//         if (computer.matches) mode = "computer";

//         const orientation = window.innerHeight >= window.innerWidth ? "portrait" : "landscape";
//         badge.textContent =
//             `${window.innerWidth} x ${window.innerHeight}px | ${orientation} | ${mode}`;
//     }

//     update();
//     window.addEventListener("resize", update);
//     window.addEventListener("orientationchange", update);
// })();
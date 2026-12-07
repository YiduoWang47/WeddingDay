// Paste the URL you get from deploying vote-apps-script.gs as a Web App
const VOTE_URL = "https://script.google.com/macros/s/AKfycbzDqTtj1OEOpUA3yFog7_vkZhVf5Kz55NGNr1uAJy7jjycyZePxbRd5fNBORZxVL5Zg/exec";
const STORAGE_KEY = "wedding-votes";      // remembers which options this browser voted for

// ---- Sidebar menu on phones (same as script.js) ----
const toggle = document.getElementById("nav-toggle");
const sidebar = document.getElementById("sidebar");

function setMenu(open) {
    sidebar.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
toggle.addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));
sidebar.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// ---- Voting ----
const listEl = document.getElementById("options");
const msgEl = document.getElementById("vote-msg");
const form = document.getElementById("suggest-form");
const input = document.getElementById("suggest-input");

let options = [];                         // [{ id, name, votes }] as last reported by the server
const voted = new Set(readVoted());

function readVoted() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}
function saveVoted() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...voted])); } catch {}
}
function say(text, isError = false) {
    msgEl.textContent = text;
    msgEl.classList.toggle("error", isError);
}

// text/plain avoids a CORS preflight, which Apps Script doesn't handle
async function api(payload) {
    const res = await fetch(VOTE_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Request failed");
    const data = await res.json();
    if (data.status !== "success") throw new Error(data.message || "Error");
    return data;
}

// Most votes first; ties keep their sheet order
function render() {
    const sorted = options.map((o, i) => ({ ...o, i }))
        .sort((a, b) => b.votes - a.votes || a.i - b.i);

    listEl.replaceChildren(...sorted.map((o) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option";
        btn.dataset.id = o.id;
        btn.setAttribute("aria-pressed", String(voted.has(o.id)));

        const name = document.createElement("span");
        name.textContent = o.name;                       // textContent, so typed text can't inject HTML
        const count = document.createElement("span");
        count.className = "option-count";
        count.textContent = o.votes === 1 ? "1 vote" : `${o.votes} votes`;

        btn.append(name, count);
        li.append(btn);
        return li;
    }));
}

// Click an option: vote, or take the vote back if you already voted
listEl.addEventListener("click", async (e) => {
    const btn = e.target.closest(".option");
    if (!btn) return;

    const id = btn.dataset.id;
    const adding = !voted.has(id);
    btn.disabled = true;

    try {
        const data = await api({ action: "vote", id, delta: adding ? 1 : -1 });
        options = data.options;
        if (adding) voted.add(id); else voted.delete(id);
        saveVoted();
        say("");
    } catch {
        say("Sorry, that vote didn't go through. Please try again.", true);
    }
    render();
});

// Suggest a new option; it joins the list with the suggester's vote
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim().replace(/\s+/g, " ");
    if (!text) return;

    const submit = form.querySelector("button");
    submit.disabled = true;

    try {
        const s = await api({ action: "suggest", text });
        options = s.options;

        if (s.added) {
            voted.add(s.id);
            say("Added to the list with your vote!");
        } else if (voted.has(s.id)) {
            say("That's already on the list, and you've voted for it.");
        } else {
            const v = await api({ action: "vote", id: s.id, delta: 1 });
            options = v.options;
            voted.add(s.id);
            say("That was already on the list, so we added your vote to it.");
        }
        saveVoted();
        input.value = "";
    } catch {
        say("Sorry, that didn't go through. Please try again.", true);
    }
    submit.disabled = false;
    render();
});

// First load
api({ action: "list" })
    .then((d) => { options = d.options; say(""); render(); })
    .catch(() => say("Couldn't load the options. Please refresh the page.", true));

// Falling red hearts: a trail behind the mouse on computers, a small burst on each tap on touch screens.
// Self-contained, so it can be loaded on any page with <script src="hearts.js"></script>
(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;   // respect "reduce motion" settings

    const HEART_INTERVAL = 120;     // ms between hearts while the mouse moves (lower = more hearts)
    const MAX_HEARTS = 40;         // never more than this on screen at once
    const COLOURS = ["#D6293E", "#C41E3A", "#E0475B"];   // a few reds

    let lastTime = 0;
    let count = 0;

    function spawnHeart(x, y) {
        if (count >= MAX_HEARTS) return;
        count++;

        const heart = document.createElement("span");
        heart.className = "heart";
        heart.textContent = "\u2665\uFE0E";       // ♥ as text, so the CSS colour applies

        const size = 12 + Math.random() * 14;      // 12-26px
        heart.style.fontSize = `${size}px`;
        heart.style.left = `${x - size / 2}px`;
        heart.style.top = `${y - size / 2}px`;
        heart.style.color = COLOURS[Math.floor(Math.random() * COLOURS.length)];
        heart.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 80}px`);   // sideways drift
        heart.style.setProperty("--drift-y", `${70 + Math.random() * 70}px`);      // always falls down
        heart.style.setProperty("--spin", `${(Math.random() - 0.5) * 60}deg`);     // gentle tilt
        heart.style.animationDuration = `${1.1 + Math.random() * 0.9}s`;

        document.body.appendChild(heart);
        heart.addEventListener("animationend", () => { heart.remove(); count--; });
    }

    // Mouse: one heart every HEART_INTERVAL ms of movement
    document.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const now = Date.now();
        if (now - lastTime < HEART_INTERVAL) return;
        lastTime = now;
        spawnHeart(e.clientX, e.clientY);
    });

    // Touch / pen: a few hearts where you tap (delete this block to switch it off)
    document.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse") return;
        for (let i = 0; i < 4; i++) {
            spawnHeart(e.clientX + (Math.random() - 0.5) * 30, e.clientY + (Math.random() - 0.5) * 20);
        }
    });
})();

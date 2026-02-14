import { startEffects, stopEffects } from "./backgroundEffects.js";

window.addEventListener("DOMContentLoaded", () => {
    // Start visuals immediately
    startEffects();

    // ===== Gate Config =====
    const SECRET_CODE = "PHIARMAS";
    const MAX_ATTEMPTS = 3;
    const LOCK_SECONDS = 30;

    // ===== Gate Elements =====
    const gate = document.getElementById("gate");
    const codeInput = document.getElementById("codeInput");
    const unlockBtn = document.getElementById("unlockBtn");
    const gateMsg = document.getElementById("gateMsg");
    const toggleCodeBtn = document.getElementById("toggleCodeBtn");

    // ✅ small safety check (helps debug instantly)
    if (!gate || !codeInput || !unlockBtn || !gateMsg || !toggleCodeBtn) {
        console.error("Gate elements missing:", { gate, codeInput, unlockBtn, gateMsg, toggleCodeBtn });
        return;
    }

    // ===== State =====
    let attemptsLeft = MAX_ATTEMPTS;
    let lockedUntil = 0;
    let lockTimerId = null;

    // ===== Events =====
    unlockBtn.addEventListener("click", tryUnlock);
    codeInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") tryUnlock();
    });

    toggleCodeBtn.addEventListener("click", () => {
        const isHidden = codeInput.type === "password";
        codeInput.type = isHidden ? "text" : "password";
        toggleCodeBtn.textContent = isHidden ? "Hide" : "Show";
        codeInput.focus();
    });

    // ===== Logic =====
    function tryUnlock() {
        const now = Date.now();
        if (now < lockedUntil) {
            const secLeft = Math.ceil((lockedUntil - now) / 1000);
            gateMsg.textContent = `Locked ⏳ Try again in ${secLeft}s.`;
            return;
        }

        const entered = (codeInput.value || "").trim();
        if (!entered) {
            gateMsg.textContent = "Please enter the secret code.";
            return;
        }

        if (entered === SECRET_CODE) {
            gateMsg.textContent = "Unlocked ✨";
            unlockSuccess();
            return;
        }

        attemptsLeft -= 1;
        if (attemptsLeft <= 0) startLock();
        else {
            gateMsg.textContent = `Wrong code ❌ Attempts left: ${attemptsLeft}`;
            codeInput.select();
        }
    }

    function startLock() {
        lockedUntil = Date.now() + LOCK_SECONDS * 1000;
        attemptsLeft = MAX_ATTEMPTS;
        codeInput.value = "";
        codeInput.blur();

        updateLockMessage();
        if (lockTimerId) clearInterval(lockTimerId);

        lockTimerId = setInterval(() => {
            if (Date.now() >= lockedUntil) {
                clearInterval(lockTimerId);
                lockTimerId = null;
                gateMsg.textContent = "You can try again now ✅";
                codeInput.focus();
            } else updateLockMessage();
        }, 250);
    }

    function updateLockMessage() {
        const secLeft = Math.ceil((lockedUntil - Date.now()) / 1000);
        gateMsg.textContent = `Too many attempts 🔒 Locked for ${secLeft}s.`;
    }

    async function unlockSuccess() {
        unlockBtn.disabled = true;
        codeInput.disabled = true;
        toggleCodeBtn.disabled = true;

        gate.style.transition = "opacity 450ms ease";
        gate.style.opacity = "0";

        // Stop the particle effects
        stopEffects();

        setTimeout(async () => {
            gate.style.display = "none";

            try {
                const mod = await import("./stage1/stage1Controller.js");
                mod.startStage1();

                // Listen for Stage 1 Completion
                window.addEventListener("stage1Complete", async () => {
                    mod.stopStage1();

                    try {
                        const mod2 = await import("./stage2/stage2Controller.js");
                        mod2.startStage2();
                    } catch (e) {
                        console.error("Failed to load Stage 2", e);
                    }
                }, { once: true });

            } catch (err) {
                console.error(err);
                alert("Gate works ✅ but Stage 1 failed to load. Check Console (F12).");
            }
        }, 480);
    }
});

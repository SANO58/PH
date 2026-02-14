import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";


// ====== Stage 1 Config ======
const GLOBE_POINTS = 3200;
const LOVE_POINTS = 1400;

// Text shown after emoji picked
function makeFinalText(emoji) {
    return "I’m so lucky to have you in my life. Happy Valentine’s Day!";
}


// ====== Internal State ======
let renderer, scene, camera;
let globe, love;
let rafId = null;
let composer, bloomPass;


let dragging = false;
let lastX = 0;
let lastY = 0;

let rotation = { x: 0.15, y: 0.2 };
let state = { morphing: false };

export function startStage1() {
    const hud = document.getElementById("hud");
    const canvas = document.getElementById("c");

    if (!hud || !canvas) {
        console.error("HUD or Canvas missing");
        return;
    }

    hud.classList.remove("hidden");

    // 🚀 THIS STARTS EVERYTHING
    initThree();
    initObjects();
    initControls();
    initEmoji();
    animate();
}


function initThree() {
    const canvas = document.getElementById("c");

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x07060f, 4, 10);

    camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.2,   // strength (glow power)
        0.45,  // radius (spread)
        0.12   // threshold (what brightness glows)
    );
    composer.addPass(bloomPass);


    window.addEventListener("resize", onResize);
}

function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    renderer.setSize(w, h, false);
    composer.setSize(w, h);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();
}

function initObjects() {
    globe = createSpherePoints(GLOBE_POINTS, 1.25, 0.02, 0.95);
    love = createLoveCloud(LOVE_POINTS, 2.4, 0.028, 0.75);

    scene.add(globe);
    scene.add(love);
}

function initControls() {
    const canvas = document.getElementById("c");

    canvas.addEventListener("pointerdown", (e) => {
        if (state.morphing) return;
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
    });

    window.addEventListener("pointerup", () => { dragging = false; });

    window.addEventListener("pointermove", (e) => {
        if (!dragging || state.morphing) return;

        const dx = (e.clientX - lastX) / window.innerWidth;
        const dy = (e.clientY - lastY) / window.innerHeight;

        lastX = e.clientX;
        lastY = e.clientY;

        rotation.y += dx * 2.8;
        rotation.x += dy * 2.2;
        rotation.x = clamp(rotation.x, -1.2, 1.2);
    });
}

const ALL_EMOJIS = ['💖', '😍', '🎉', '🙄', '✨', '🌟', '🤨', '🔥', '💛', '👍'];
const TARGET = '🤨';

function initEmoji() {
    const container = document.getElementById("emojiRow");
    if (!container) return;

    // 1. Build List: 1 Target + 39 Distractors = 40 (10 rows * 4 cols)
    let list = [TARGET];
    for (let i = 1; i < 40; i++) {
        const rand = ALL_EMOJIS[Math.floor(Math.random() * ALL_EMOJIS.length)];
        list.push(rand);
    }
    shuffle(list);

    // 2. Render
    container.innerHTML = "";
    list.forEach(emoji => {
        const btn = document.createElement("button");
        btn.className = "emoji";
        btn.textContent = emoji;
        btn.dataset.emoji = emoji;

        // 3. Attach Listeners
        btn.addEventListener("click", () => {
            if (state.morphing) return;

            // Only the TARGET triggers the finale
            if (emoji === TARGET) {
                state.morphing = true;

                // Disable all
                document.querySelectorAll(".emoji").forEach(b => {
                    b.disabled = true;
                    b.style.opacity = "0.3";
                    b.style.pointerEvents = "none";
                });

                // Highlight target
                btn.style.opacity = "1";
                btn.style.transform = "scale(1.2)";

                const text = makeFinalText(emoji);
                collapseLove(love, 900);
                morphGlobeToText(globe, text, 1400);

            } else {
                // Wrong emoji -> Fade out
                btn.style.transition = "opacity 0.3s, transform 0.3s";
                btn.style.opacity = "0";
                btn.style.transform = "scale(0.8)";
                btn.disabled = true;
                btn.style.pointerEvents = "none";
            }
        });

        container.appendChild(btn);
    });
}

function animate() {
    rafId = requestAnimationFrame(animate);

    // rotate globe (drag)
    if (globe && !state.morphing) {
        globe.rotation.x = rotation.x;
        globe.rotation.y = rotation.y;
    } else if (globe && state.morphing) {
        // keep it slightly alive
        globe.rotation.y += 0.003;
    }

    // drift love cloud before collapse
    if (love && !state.morphing) {
        driftLove(love);
        love.rotation.y += 0.001;
    }

    composer.render();

}

// ====== Objects ======
function createSpherePoints(count, radius, size, opacity) {
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);

        const x = radius * Math.sin(phi) * Math.cos(theta);
        const y = radius * Math.cos(phi);
        const z = radius * Math.sin(phi) * Math.sin(theta);

        pos[i * 3 + 0] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
    }

    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
        size,
        transparent: true,
        opacity
    });

    const pts = new THREE.Points(geom, mat);
    return pts;
}



function createLoveCloud(count, spread, size, opacity) {
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        const r = spread * (0.55 + Math.random() * 0.45);
        const a = Math.random() * Math.PI * 2;
        const b = Math.acos(2 * Math.random() - 1);

        pos[i * 3 + 0] = r * Math.sin(b) * Math.cos(a);
        pos[i * 3 + 1] = r * Math.cos(b);
        pos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);

        vel[i * 3 + 0] = (Math.random() - 0.5) * 0.0025;
        vel[i * 3 + 1] = (Math.random() - 0.5) * 0.0025;
        vel[i * 3 + 2] = (Math.random() - 0.5) * 0.0025;
    }

    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
        size,
        transparent: true,
        opacity
    });

    const pts = new THREE.Points(geom, mat);
    pts.userData.vel = vel;
    pts.userData.startPos = pos.slice();
    return pts;
}

function driftLove(pointsObj) {
    const attr = pointsObj.geometry.getAttribute("position");
    const v = pointsObj.userData.vel;

    for (let i = 0; i < attr.count; i++) {
        const ix = i * 3;
        attr.array[ix + 0] += v[ix + 0];
        attr.array[ix + 1] += v[ix + 1];
        attr.array[ix + 2] += v[ix + 2];
    }
    attr.needsUpdate = true;
}

// ====== Collapse + Morph ======
function collapseLove(pointsObj, durationMs) {
    const attr = pointsObj.geometry.getAttribute("position");
    const start = attr.array.slice();
    const count = attr.count;

    const t0 = performance.now();
    const target = { x: 0, y: 0, z: -0.6 };

    function step(now) {
        const p = Math.min(1, (now - t0) / durationMs);
        const e = easeInOutCubic(p);

        for (let i = 0; i < count; i++) {
            const ix = i * 3;
            attr.array[ix + 0] = start[ix + 0] + (target.x - start[ix + 0]) * e;
            attr.array[ix + 1] = start[ix + 1] + (target.y - start[ix + 1]) * e;
            attr.array[ix + 2] = start[ix + 2] + (target.z - start[ix + 2]) * e;
        }

        attr.needsUpdate = true;
        pointsObj.material.opacity = 0.75 * (1 - e);

        if (p < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
}

function morphGlobeToText(pointsObj, text, durationMs) {
    const targets = buildTextTargets(text, GLOBE_POINTS);
    const attr = pointsObj.geometry.getAttribute("position");
    const start = attr.array.slice();
    const count = attr.count;

    const targetArr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const t = targets[i % targets.length];
        targetArr[i * 3 + 0] = t.x;
        targetArr[i * 3 + 1] = t.y;
        targetArr[i * 3 + 2] = t.z;
    }

    const t0 = performance.now();
    function step(now) {
        const p = Math.min(1, (now - t0) / durationMs);
        const e = easeInOutCubic(p);

        for (let i = 0; i < count * 3; i++) {
            attr.array[i] = start[i] + (targetArr[i] - start[i]) * e;
        }
        attr.needsUpdate = true;

        pointsObj.material.size = 0.02 + 0.01 * e;

        if (p < 1) requestAnimationFrame(step);
        else {
            state.morphing = false;

            // Wait 3 seconds then signal completion
            setTimeout(() => {
                window.dispatchEvent(new Event("stage1Complete"));
            }, 3000);
        }
    }
    requestAnimationFrame(step);
}

export function stopStage1() {
    if (rafId) cancelAnimationFrame(rafId);

    window.removeEventListener("resize", onResize);
    // Actually, to properly remove resize listener, we should store the reference.
    // For now, simpler cleanup:

    const canvas = document.getElementById("c");
    if (canvas) {
        // Clear canvas
        const gl = canvas.getContext("webgl2");
        if (gl) gl.getExtension("WEBGL_lose_context")?.loseContext();
    }

    if (renderer) renderer.dispose();
    if (scene) scene.clear();

    const hud = document.getElementById("hud");
    if (hud) hud.classList.add("hidden");
}

function buildTextTargets(text, maxPoints) {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");

    // Larger canvas for better resolution on long text
    c.width = 2400;
    c.height = 600;

    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Dynamic size based on length
    let size = 150;
    if (text.length > 20) size = 110;
    if (text.length > 40) size = 80;
    if (text.length > 60) size = 60;

    ctx.font = `700 ${size}px system-ui, Arial`;
    ctx.fillText(text, c.width / 2, c.height / 2);

    const img = ctx.getImageData(0, 0, c.width, c.height).data;
    const pts = [];
    const step = 5;

    for (let y = 0; y < c.height; y += step) {
        for (let x = 0; x < c.width; x += step) {
            const idx = (y * c.width + x) * 4;
            const alpha = img[idx + 3];
            if (alpha > 10) {
                // Normalize to world coordinates
                const nx = (x / c.width - 0.5) * 3.2;
                const ny = -(y / c.height - 0.5) * 1.0;
                pts.push({ x: nx, y: ny, z: 0 });
            }
        }
    }

    shuffle(pts);
    return pts.slice(0, Math.max(300, maxPoints));
}

// ====== Helpers ======
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

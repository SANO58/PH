import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

// ====== Config ======
const HEART_POINTS = 2000;

// ====== State ======
let renderer, scene, camera;
let particleHeart;
let rafId = null;
let composer;

export function startStage2() {
    console.log("Starting Stage 2...");

    // 1. Show UI
    const container = document.getElementById("s2-container");
    if (container) {
        container.classList.remove("hidden");
        setTimeout(() => container.style.opacity = "1", 50);
    }

    // 2. Init 3D Background (Heart)
    initThree();
    initHeart();
    animate();

    // 3. Setup UI Logic
    setupUI();
}

function setupUI() {
    const video = document.getElementById("s2-video");
    const replayBtn = document.getElementById("s2-replay-btn");

    // Play video
    if (video) {
        video.currentTime = 0;
        video.play().catch(e => console.log("Auto-play blocked:", e));

        video.onended = () => {
            if (replayBtn) replayBtn.style.animation = "pulse 1s infinite";
        };
    }

    if (replayBtn) {
        replayBtn.onclick = () => {
            // Stop pulse
            replayBtn.style.animation = "none";

            if (video) {
                video.pause();
                video.currentTime = 0;
                video.play();
            }
        };
    }
}

// ====== 3D Scene ======

function initThree() {
    const canvas = document.getElementById("c"); // Reuse main canvas
    // We need to ensure canvas is clear from Stage 1. 
    // stopStage1() handled disposal, so we just re-init.

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x000000, 10, 25);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 12);

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.5, 0.1));

    window.addEventListener("resize", onResize);
}

function onResize() {
    if (!camera || !renderer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
}

function initHeart() {
    // Creating a heart shape
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(HEART_POINTS * 3);
    const colors = new Float32Array(HEART_POINTS * 3);

    for (let i = 0; i < HEART_POINTS; i++) {
        // Heart formula
        // x = 16sin^3(t)
        // y = 13cos(t) - 5cos(2t) - 2cos(3t) - cos(4t)
        // We add some random spread for volume
        const t = Math.random() * Math.PI * 2;
        const r = 0.5 + Math.random() * 0.1; // thickness

        let x = 16 * Math.pow(Math.sin(t), 3);
        let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        let z = (Math.random() - 0.5) * 5;

        // Scale down
        x *= 0.3;
        y *= 0.3;

        pos[i * 3 + 0] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;

        // Color variants (Red/Pink/White)
        const mix = Math.random();
        if (mix > 0.6) {
            colors[i * 3 + 0] = 1.0;
            colors[i * 3 + 1] = 0.2;
            colors[i * 3 + 2] = 0.3;
        } else {
            colors[i * 3 + 0] = 1.0;
            colors[i * 3 + 1] = 0.6;
            colors[i * 3 + 2] = 0.7;
        }
    }

    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 0.15,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    });

    particleHeart = new THREE.Points(geom, mat);
    scene.add(particleHeart);
}

function animate() {
    rafId = requestAnimationFrame(animate);

    if (particleHeart) {
        // Gentle beat or rotation
        const time = Date.now() * 0.001;
        // Pulse scale
        const s = 1 + Math.sin(time * 2) * 0.05;
        particleHeart.scale.set(s, s, s);

        // Slow Rotation
        particleHeart.rotation.y += 0.002;
    }

    composer.render();
}

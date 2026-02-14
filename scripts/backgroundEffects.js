/**
 * backgroundEffects.js
 * Adds a full-screen overlay canvas for floating emoji particles and red dots.
 * Exports start/stop control.
 */

let canvas = null;
let ctx = null;
let rafId = null;
let particles = [];
let width, height;

const RED_DOT_COUNT = 35;

class Particle {
    constructor(type) {
        this.init(type);
    }

    init(type, isFirstRun = false) {
        this.type = type; // only 'dot' remains

        // Random start position
        this.x = Math.random() * width;
        this.y = isFirstRun ? Math.random() * height : height + 20;

        // Movement
        this.vy = (Math.random() - 0.5) * 0.5; // Random float
        this.vx = (Math.random() - 0.5) * 0.5;
        this.size = Math.random() * 2.5 + 1;
        this.color = `rgba(255, 60, 60, ${Math.random() * 0.5 + 0.3})`;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;

        // Wrap dots
        if (this.x < 0) this.x = width;
        if (this.x > width) this.x = 0;
        if (this.y < 0) this.y = height;
        if (this.y > height) this.y = 0;
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function resize() {
    if (!canvas) return;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}

function animate() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    for (let p of particles) {
        p.update();
        p.draw(ctx);
    }

    rafId = requestAnimationFrame(animate);
}

export function startEffects() {
    if (document.getElementById("effect-overlay")) return; // Already running

    // 1. Create Overlay Canvas
    canvas = document.createElement("canvas");
    canvas.id = "effect-overlay";
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "9999";
    canvas.style.transition = "opacity 1s ease"; // Fade out effect
    document.body.appendChild(canvas);

    ctx = canvas.getContext("2d");

    window.addEventListener("resize", resize);
    resize();

    // 2. Init Particles
    particles = [];
    for (let i = 0; i < RED_DOT_COUNT; i++) particles.push(new Particle('dot'));

    // Manual init to spread them out initially
    particles.forEach(p => p.init(p.type, true));

    animate();
}

export function stopEffects() {
    if (canvas) {
        canvas.style.opacity = "0";
        setTimeout(() => {
            if (rafId) cancelAnimationFrame(rafId);
            window.removeEventListener("resize", resize);
            if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
            canvas = null;
            ctx = null;
            particles = [];
        }, 1000); // Wait for fade out
    }
}

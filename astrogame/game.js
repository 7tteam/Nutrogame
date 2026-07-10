// ============================================
// ASTRO RUNNER - Premium Phaser 3 Edition | 7G Studio
// Phaser 3.87 | GSAP | Procedural Pixel Art
// ============================================

// === BRAND COLORS ===
const COLORS = {
    blue: 0x0774FF, green: 0x22c55e, gold: 0xfbbf24,
    red: 0xef4444, dark: 0x0a0a1a, white: 0xffffff
};

// === GLOBALS ===
let game, score = 0, level = 1, jumpCount = 0, gameSpeed = 200;
let highScore = parseInt(localStorage.getItem('astro-hs')) || 0;
let isGameOver = false, isPaused = false, gameStarted = false;
let targetSpeed = 200, sfxVol = 0.7, musicVol = 0.5;
let lastSpawnTime = 0, safeZoneEnd = 0;

// === SOUND EFFECTS ENGINE (Web Audio API - no files needed) ===
let audioCtx = null;
function initSFX() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playSFX(type) {
    if (!audioCtx || sfxVol === 0) return;
    switch(type) {
        case 'jump': sfxJump(); break;
        case 'doubleJump': sfxDoubleJump(); break;
        case 'hit': sfxHit(); break;
        case 'levelUp': sfxLevelUp(); break;
        case 'score': sfxScore(); break;
        case 'land': sfxLand(); break;
    }
}

function playNote(freq, duration, type, volume, delay) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume * sfxVol * 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + duration);
}

function sfxJump() {
    playNote(280, 0.08, 'sine', 0.7);
    playNote(420, 0.1, 'sine', 0.5, 0.04);
    playNote(560, 0.06, 'sine', 0.3, 0.08);
}

function sfxDoubleJump() {
    playNote(400, 0.06, 'sine', 0.6);
    playNote(600, 0.06, 'sine', 0.5, 0.03);
    playNote(900, 0.08, 'sine', 0.4, 0.06);
    playNote(1100, 0.05, 'sine', 0.2, 0.09);
}

function sfxHit() {
    playNote(150, 0.2, 'sawtooth', 0.8);
    playNote(80, 0.35, 'square', 0.5, 0.05);
    playNote(40, 0.4, 'sawtooth', 0.3, 0.1);
    // Noise burst
    if (audioCtx) {
        const bufferSize = audioCtx.sampleRate * 0.15;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i/bufferSize);
        const noise = audioCtx.createBufferSource();
        const noiseGain = audioCtx.createGain();
        noise.buffer = buffer;
        noiseGain.gain.setValueAtTime(sfxVol * 0.15, audioCtx.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
        noise.connect(noiseGain);
        noiseGain.connect(audioCtx.destination);
        noise.start();
    }
}

function sfxLevelUp() {
    const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
    notes.forEach((f, i) => {
        playNote(f, 0.15, 'sine', 0.5, i * 0.08);
        playNote(f * 1.5, 0.1, 'sine', 0.2, i * 0.08 + 0.02); // harmony
    });
    // Shimmer
    playNote(1568, 0.3, 'sine', 0.15, 0.35);
}

function sfxScore() {
    playNote(880, 0.05, 'sine', 0.25);
    playNote(1100, 0.04, 'sine', 0.15, 0.03);
}

function sfxLand() {
    playNote(100, 0.08, 'triangle', 0.4);
    playNote(60, 0.1, 'sine', 0.2, 0.02);
}

// === LEVEL THEMES (10 unique) ===
const THEMES = [
    { name:'MOON BASE', skyTop:0x000011, skyBot:0x0a0a2a, ground:0x334155, accent:0x0774FF,
      particleColor:0xaaaacc, particleCount:15 },
    { name:'MARS COLONY', skyTop:0x1a0500, skyBot:0x4d1a00, ground:0x8b4513, accent:0xf59e0b,
      particleColor:0xcc6633, particleCount:20 },
    { name:'NEON CITY', skyTop:0x000a1a, skyBot:0x001133, ground:0x1a2744, accent:0x06b6d4,
      particleColor:0x00ffff, particleCount:10 },
    { name:'TOXIC SWAMP', skyTop:0x001a0a, skyBot:0x003311, ground:0x2d5a27, accent:0x22c55e,
      particleColor:0x44ff44, particleCount:25 },
    { name:'LAVA FIELDS', skyTop:0x1a0000, skyBot:0x330000, ground:0x3d2020, accent:0xef4444,
      particleColor:0xff6600, particleCount:30 },
    { name:'ICE WORLD', skyTop:0x0a1520, skyBot:0x1a3040, ground:0x88bbdd, accent:0xa5f3fc,
      particleColor:0xffffff, particleCount:35 },
    { name:'DEEP SPACE', skyTop:0x050510, skyBot:0x0a0a20, ground:0x1a1a2e, accent:0xa78bfa,
      particleColor:0xcc88ff, particleCount:12 },
    { name:'SOLAR FLARE', skyTop:0x1a1005, skyBot:0x332200, ground:0x4d3a1a, accent:0xfbbf24,
      particleColor:0xffcc00, particleCount:28 },
    { name:'VOID STATION', skyTop:0x040810, skyBot:0x0a1020, ground:0x1e293b, accent:0x818cf8,
      particleColor:0x6666ff, particleCount:8 },
    { name:'FINAL RUN', skyTop:0x0a0000, skyBot:0x1a0505, ground:0x2e1a1a, accent:0xf43f5e,
      particleColor:0xff0044, particleCount:40 }
];

function getTheme() { return THEMES[Math.min(level - 1, 9)]; }

// === PHASER CONFIG (defined here, instantiated at bottom) ===
const config = {
    type: Phaser.AUTO,
    parent: 'game-mount',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0a0a1a',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 1000 }, debug: false }
    },
    scene: [], // Scenes added after class definitions
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: { pixelArt: true, antialias: false }
};

// ============================================
// BOOT SCENE - Generate all procedural textures
// ============================================
class BootScene extends Phaser.Scene {
    constructor() { super('BootScene'); }

    create() {
        this.generateTextures();
        this.scene.start('MenuScene');
    }

    generateTextures() {
        const g = this.make.graphics({ x: 0, y: 0, add: false });

        // --- ASTRONAUT FRAME 1 (run pose A) 48x64 ---
        this.drawAstroFrame(g, 'astro_run1', false);
        // --- ASTRONAUT FRAME 2 (run pose B) 48x64 ---
        this.drawAstroFrame(g, 'astro_run2', true);
        // --- ASTRONAUT JUMP 48x64 ---
        this.drawAstroJump(g);

        // --- OBSTACLE TEXTURES ---
        this.drawServerSmall(g);
        this.drawServerMedium(g);
        this.drawServerTall(g);
        this.drawAlien(g);
        this.drawCableBundle(g);
        this.drawSatelliteDebris(g);
        this.drawDrone(g);
        this.drawMeteor(g);

        // --- PARTICLES ---
        this.drawParticle(g, 'particle_white', 0xffffff);
        this.drawParticle(g, 'particle_blue', 0x0774FF);
        this.drawParticle(g, 'particle_green', 0x22c55e);
        this.drawParticle(g, 'particle_gold', 0xfbbf24);
        this.drawParticle(g, 'particle_red', 0xef4444);
        this.drawParticle(g, 'particle_cyan', 0x00ffff);

        // Flame gradient particle (blue->white)
        g.clear();
        g.fillStyle(0x0774FF); g.fillRect(0, 0, 6, 6);
        g.fillStyle(0x44aaff); g.fillRect(1, 1, 4, 4);
        g.fillStyle(0xffffff); g.fillRect(2, 2, 2, 2);
        g.generateTexture('flame', 6, 6);

        // Dust particle
        g.clear();
        g.fillStyle(0xaaaaaa); g.fillRect(0, 0, 4, 4);
        g.fillStyle(0x888888); g.fillRect(1, 1, 2, 2);
        g.generateTexture('dust', 4, 4);

        // Star shapes (various sizes)
        g.clear();
        g.fillStyle(0xffffff); g.fillRect(0, 0, 2, 2);
        g.generateTexture('star_sm', 2, 2);
        g.clear();
        g.fillStyle(0xffffff); g.fillRect(1, 0, 2, 4); g.fillRect(0, 1, 4, 2);
        g.generateTexture('star_md', 4, 4);
        g.clear();
        g.fillStyle(0xffffff); g.fillRect(2, 0, 2, 6); g.fillRect(0, 2, 6, 2);
        g.fillStyle(0xccddff); g.fillRect(2, 2, 2, 2);
        g.generateTexture('star_lg', 6, 6);

        // Ground tile (64x16)
        g.clear();
        g.fillStyle(0x334155); g.fillRect(0, 0, 64, 16);
        g.fillStyle(0x0774FF, 0.6); g.fillRect(0, 0, 64, 2);
        g.fillStyle(0x293548); g.fillRect(0, 2, 64, 14);
        g.fillStyle(0x3a4f65, 0.5);
        g.fillRect(4, 6, 8, 2); g.fillRect(20, 10, 6, 2);
        g.fillRect(38, 5, 10, 2); g.fillRect(54, 9, 6, 2);
        g.generateTexture('ground_tile', 64, 16);

        g.destroy();
    }

    drawAstroFrame(g, key, altLeg) {
        g.clear();
        // Jetpack (back layer)
        g.fillStyle(0x1e3a5f); g.fillRect(2, 20, 8, 26);
        g.fillStyle(0x0774FF); g.fillRect(3, 24, 6, 6);  // fuel gauge
        g.fillStyle(0x22c55e); g.fillRect(4, 26, 4, 2);  // fuel level
        g.fillStyle(0x0a2040); g.fillRect(3, 42, 6, 4);  // nozzle

        // Helmet
        g.fillStyle(0xd0d8e0); g.fillRoundedRect(14, 0, 24, 22, 4);
        g.fillStyle(0xc0c8d0); g.fillRect(16, 2, 20, 18);
        // Visor (reflective blue)
        g.fillStyle(0x0555cc); g.fillRect(18, 5, 16, 12);
        g.fillStyle(0x0774FF); g.fillRect(19, 6, 14, 10);
        // Visor reflection
        g.fillStyle(0x66bbff, 0.7); g.fillRect(20, 7, 5, 4);
        g.fillStyle(0xffffff, 0.5); g.fillRect(21, 8, 2, 2);
        // Antenna
        g.fillStyle(0x64748b); g.fillRect(24, -5, 2, 6);
        g.fillStyle(0x22c55e); g.fillCircle(25, -6, 3);

        // Body (suit)
        g.fillStyle(0xd1d5db); g.fillRect(12, 22, 26, 20);
        g.fillStyle(0xb8c0c8); g.fillRect(14, 24, 22, 16);
        // Chest panel with LEDs
        g.fillStyle(0x1a2a3a); g.fillRect(18, 26, 12, 10);
        g.fillStyle(0x0774FF); g.fillRect(20, 28, 3, 3); // LED 1
        g.fillStyle(0x22c55e); g.fillRect(25, 28, 3, 3); // LED 2
        g.fillStyle(0xef4444); g.fillRect(20, 33, 3, 2); // LED 3
        g.fillStyle(0xfbbf24); g.fillRect(25, 33, 3, 2); // LED 4
        // Belt
        g.fillStyle(0x334155); g.fillRect(12, 40, 26, 4);
        g.fillStyle(0xfbbf24); g.fillRect(22, 40, 6, 4); // buckle

        // Arms (swinging)
        if (altLeg) {
            // Left arm forward
            g.fillStyle(0xc8d0d8); g.fillRect(10, 24, 5, 14);
            g.fillStyle(0x0774FF); g.fillRect(10, 36, 5, 3);
            // Right arm back
            g.fillStyle(0xc8d0d8); g.fillRect(35, 28, 5, 12);
            g.fillStyle(0x0774FF); g.fillRect(35, 38, 5, 3);
        } else {
            // Right arm forward
            g.fillStyle(0xc8d0d8); g.fillRect(35, 24, 5, 14);
            g.fillStyle(0x0774FF); g.fillRect(35, 36, 5, 3);
            // Left arm back
            g.fillStyle(0xc8d0d8); g.fillRect(10, 28, 5, 12);
            g.fillStyle(0x0774FF); g.fillRect(10, 38, 5, 3);
        }

        // Legs (alternating)
        if (altLeg) {
            // Left leg forward
            g.fillStyle(0xb0b8c4); g.fillRect(15, 44, 7, 12);
            g.fillStyle(0x1e293b); g.fillRect(14, 54, 9, 6);
            g.fillStyle(0x0774FF); g.fillRect(14, 58, 9, 2);
            // Right leg back
            g.fillStyle(0xb0b8c4); g.fillRect(28, 46, 7, 10);
            g.fillStyle(0x1e293b); g.fillRect(27, 54, 9, 6);
            g.fillStyle(0x0774FF); g.fillRect(27, 58, 9, 2);
        } else {
            // Right leg forward
            g.fillStyle(0xb0b8c4); g.fillRect(28, 44, 7, 12);
            g.fillStyle(0x1e293b); g.fillRect(27, 54, 9, 6);
            g.fillStyle(0x0774FF); g.fillRect(27, 58, 9, 2);
            // Left leg back
            g.fillStyle(0xb0b8c4); g.fillRect(15, 46, 7, 10);
            g.fillStyle(0x1e293b); g.fillRect(14, 54, 9, 6);
            g.fillStyle(0x0774FF); g.fillRect(14, 58, 9, 2);
        }

        g.generateTexture(key, 48, 64);
    }

    drawAstroJump(g) {
        g.clear();
        // Jetpack
        g.fillStyle(0x1e3a5f); g.fillRect(2, 20, 8, 26);
        g.fillStyle(0x0774FF); g.fillRect(3, 24, 6, 6);
        g.fillStyle(0x22c55e); g.fillRect(4, 26, 4, 2);
        g.fillStyle(0x0a2040); g.fillRect(3, 42, 6, 4);

        // Helmet
        g.fillStyle(0xd0d8e0); g.fillRoundedRect(14, 0, 24, 22, 4);
        g.fillStyle(0xc0c8d0); g.fillRect(16, 2, 20, 18);
        g.fillStyle(0x0555cc); g.fillRect(18, 5, 16, 12);
        g.fillStyle(0x0774FF); g.fillRect(19, 6, 14, 10);
        g.fillStyle(0x66bbff, 0.7); g.fillRect(20, 7, 5, 4);
        g.fillStyle(0xffffff, 0.5); g.fillRect(21, 8, 2, 2);
        g.fillStyle(0x64748b); g.fillRect(24, -5, 2, 6);
        g.fillStyle(0x22c55e); g.fillCircle(25, -6, 3);

        // Body
        g.fillStyle(0xd1d5db); g.fillRect(12, 22, 26, 20);
        g.fillStyle(0xb8c0c8); g.fillRect(14, 24, 22, 16);
        g.fillStyle(0x1a2a3a); g.fillRect(18, 26, 12, 10);
        g.fillStyle(0x0774FF); g.fillRect(20, 28, 3, 3);
        g.fillStyle(0x22c55e); g.fillRect(25, 28, 3, 3);
        g.fillStyle(0xef4444); g.fillRect(20, 33, 3, 2);
        g.fillStyle(0xfbbf24); g.fillRect(25, 33, 3, 2);
        g.fillStyle(0x334155); g.fillRect(12, 40, 26, 4);
        g.fillStyle(0xfbbf24); g.fillRect(22, 40, 6, 4);

        // Arms UP
        g.fillStyle(0xc8d0d8); g.fillRect(10, 10, 5, 14);
        g.fillStyle(0x0774FF); g.fillRect(10, 10, 5, 3);
        g.fillStyle(0xc8d0d8); g.fillRect(35, 10, 5, 14);
        g.fillStyle(0x0774FF); g.fillRect(35, 10, 5, 3);

        // Legs TUCKED (bent up)
        g.fillStyle(0xb0b8c4); g.fillRect(15, 44, 7, 8);
        g.fillStyle(0xb0b8c4); g.fillRect(28, 44, 7, 8);
        g.fillStyle(0x1e293b); g.fillRect(14, 50, 9, 5);
        g.fillStyle(0x1e293b); g.fillRect(27, 50, 9, 5);
        g.fillStyle(0x0774FF); g.fillRect(14, 53, 9, 2);
        g.fillStyle(0x0774FF); g.fillRect(27, 53, 9, 2);

        g.generateTexture('astro_jump', 48, 64);
    }

    drawServerSmall(g) {
        g.clear();
        g.fillStyle(0x1e293b); g.fillRect(0, 0, 28, 36);
        g.fillStyle(0x0f172a); g.fillRect(2, 2, 24, 14);
        g.fillStyle(0x0f172a); g.fillRect(2, 18, 24, 14);
        // LEDs
        g.fillStyle(0x22c55e); g.fillRect(5, 6, 3, 3);
        g.fillStyle(0x0774FF); g.fillRect(10, 6, 3, 3);
        g.fillStyle(0xef4444); g.fillRect(15, 6, 3, 3);
        g.fillStyle(0x22c55e); g.fillRect(5, 22, 3, 3);
        g.fillStyle(0xfbbf24); g.fillRect(10, 22, 3, 3);
        // Vents
        g.fillStyle(0x2a3a4a); g.fillRect(4, 28, 20, 1);
        g.fillStyle(0x2a3a4a); g.fillRect(4, 30, 20, 1);
        g.generateTexture('server_sm', 28, 36);
    }

    drawServerMedium(g) {
        g.clear();
        g.fillStyle(0x1e293b); g.fillRect(0, 0, 28, 48);
        g.fillStyle(0x0f172a); g.fillRect(2, 2, 24, 13);
        g.fillStyle(0x0f172a); g.fillRect(2, 17, 24, 13);
        g.fillStyle(0x0f172a); g.fillRect(2, 32, 24, 13);
        g.fillStyle(0x22c55e); g.fillRect(5, 6, 3, 3);
        g.fillStyle(0x0774FF); g.fillRect(10, 6, 3, 3);
        g.fillStyle(0xef4444); g.fillRect(5, 21, 3, 3);
        g.fillStyle(0xfbbf24); g.fillRect(10, 21, 3, 3);
        g.fillStyle(0x0774FF); g.fillRect(5, 36, 3, 3);
        g.fillStyle(0x22c55e); g.fillRect(10, 36, 3, 3);
        g.generateTexture('server_md', 28, 48);
    }

    drawServerTall(g) {
        g.clear();
        g.fillStyle(0x1e293b); g.fillRect(0, 0, 28, 64);
        g.fillStyle(0x0f172a); g.fillRect(2, 2, 24, 13);
        g.fillStyle(0x0f172a); g.fillRect(2, 17, 24, 13);
        g.fillStyle(0x0f172a); g.fillRect(2, 32, 24, 13);
        g.fillStyle(0x0f172a); g.fillRect(2, 47, 24, 13);
        g.fillStyle(0x22c55e); g.fillRect(5, 6, 3, 3);
        g.fillStyle(0xef4444); g.fillRect(5, 21, 3, 3);
        g.fillStyle(0x0774FF); g.fillRect(5, 36, 3, 3);
        g.fillStyle(0xfbbf24); g.fillRect(5, 51, 3, 3);
        g.fillStyle(0x22c55e); g.fillRect(10, 51, 3, 3);
        g.generateTexture('server_tall', 28, 64);
    }

    drawAlien(g) {
        g.clear();
        // Body (blob shape)
        g.fillStyle(0x22c55e); g.fillEllipse(16, 18, 24, 28);
        g.fillStyle(0x4ade80); g.fillEllipse(16, 22, 18, 18);
        // Eyes (big glowing)
        g.fillStyle(0x000000); g.fillEllipse(10, 12, 8, 10);
        g.fillStyle(0x000000); g.fillEllipse(22, 12, 8, 10);
        g.fillStyle(0xef4444); g.fillCircle(10, 12, 3);
        g.fillStyle(0xef4444); g.fillCircle(22, 12, 3);
        g.fillStyle(0xffffff); g.fillCircle(9, 11, 1);
        g.fillStyle(0xffffff); g.fillCircle(21, 11, 1);
        // Tentacles
        g.fillStyle(0x16a34a); g.fillRect(6, 28, 4, 6);
        g.fillStyle(0x16a34a); g.fillRect(22, 28, 4, 6);
        g.fillStyle(0x16a34a); g.fillRect(13, 30, 4, 4);
        g.generateTexture('alien', 32, 34);
    }

    drawCableBundle(g) {
        g.clear();
        // Cables (tangled)
        g.fillStyle(0x1a1a2e); g.fillRect(4, 0, 20, 32);
        g.fillStyle(0x0774FF); g.fillRect(6, 2, 4, 28);
        g.fillStyle(0xef4444); g.fillRect(12, 4, 4, 26);
        g.fillStyle(0x22c55e); g.fillRect(18, 1, 4, 29);
        // Spark area at top
        g.fillStyle(0xfbbf24); g.fillRect(8, 0, 2, 3);
        g.fillStyle(0xffffff); g.fillRect(14, 0, 2, 2);
        g.generateTexture('cable', 28, 32);
    }

    drawSatelliteDebris(g) {
        g.clear();
        // Main body
        g.fillStyle(0x64748b); g.fillRect(8, 10, 20, 14);
        g.fillStyle(0x475569); g.fillRect(10, 12, 16, 10);
        // Solar panels
        g.fillStyle(0x1e3a5f); g.fillRect(0, 12, 8, 10);
        g.fillStyle(0x1e3a5f); g.fillRect(28, 12, 8, 10);
        g.fillStyle(0x0774FF, 0.6); g.fillRect(1, 13, 6, 8);
        g.fillStyle(0x0774FF, 0.6); g.fillRect(29, 13, 6, 8);
        // Broken edge
        g.fillStyle(0xfbbf24); g.fillRect(30, 10, 4, 2);
        g.fillStyle(0xef4444); g.fillRect(2, 22, 3, 2);
        g.generateTexture('satellite', 36, 26);
    }

    drawDrone(g) {
        g.clear();
        // Body
        g.fillStyle(0x334155); g.fillEllipse(16, 16, 20, 14);
        g.fillStyle(0x1e293b); g.fillEllipse(16, 16, 14, 10);
        // Eye/camera
        g.fillStyle(0xef4444); g.fillCircle(16, 16, 4);
        g.fillStyle(0xffffff); g.fillCircle(15, 15, 1);
        // Propeller arms
        g.fillStyle(0x475569); g.fillRect(2, 6, 12, 2);
        g.fillStyle(0x475569); g.fillRect(18, 6, 12, 2);
        // Propellers (wide)
        g.fillStyle(0x94a3b8); g.fillRect(0, 4, 8, 2);
        g.fillStyle(0x94a3b8); g.fillRect(24, 4, 8, 2);
        g.generateTexture('drone', 32, 24);
    }

    drawMeteor(g) {
        g.clear();
        // Core
        g.fillStyle(0x8b4513); g.fillEllipse(14, 14, 22, 20);
        g.fillStyle(0x654321); g.fillEllipse(14, 14, 16, 14);
        // Hot spots
        g.fillStyle(0xef4444); g.fillCircle(10, 10, 3);
        g.fillStyle(0xfbbf24); g.fillCircle(18, 16, 2);
        g.fillStyle(0xff6600); g.fillCircle(12, 18, 2);
        // Cracks
        g.fillStyle(0xff4400, 0.7); g.fillRect(6, 12, 8, 1);
        g.fillStyle(0xff4400, 0.7); g.fillRect(14, 8, 1, 6);
        g.generateTexture('meteor', 28, 28);
    }

    drawParticle(g, key, color) {
        g.clear();
        g.fillStyle(color); g.fillRect(0, 0, 4, 4);
        g.generateTexture(key, 4, 4);
    }
}

// ============================================
// MENU SCENE - Animated start background
// ============================================
class MenuScene extends Phaser.Scene {
    constructor() { super('MenuScene'); }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        // Deep space background
        this.cameras.main.setBackgroundColor(0x0a0a1a);

        // Starfield with parallax layers
        this.stars = [];
        for (let i = 0; i < 120; i++) {
            const depth = Phaser.Math.FloatBetween(0.2, 1);
            const size = depth < 0.4 ? 'star_sm' : depth < 0.7 ? 'star_md' : 'star_lg';
            const star = this.add.image(
                Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), size
            ).setAlpha(depth * 0.8).setDepth(0);
            star.speed = depth * 0.3;
            star.tintTopLeft = Phaser.Math.Between(0, 1) > 0.7 ? 0x88bbff : 0xffffff;
            this.stars.push(star);
            // Twinkle
            this.tweens.add({
                targets: star, alpha: { from: star.alpha, to: star.alpha * 0.3 },
                duration: Phaser.Math.Between(800, 2500), yoyo: true, repeat: -1,
                delay: Phaser.Math.Between(0, 2000)
            });
        }

        // Rotating planet (Earth-like) using graphics
        this.planet = this.add.graphics();
        this.planetAngle = 0;
        this.drawPlanet(W * 0.75, H * 0.35, 60);

        // Perspective grid lines (sci-fi floor)
        this.gridGraphics = this.add.graphics();
        this.drawGrid(W, H);

        // Floating particles (blue + green)
        this.menuParticles = [];
        for (let i = 0; i < 30; i++) {
            const color = Phaser.Math.Between(0, 1) > 0.5 ? 'particle_blue' : 'particle_green';
            const p = this.add.image(
                Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), color
            ).setAlpha(Phaser.Math.FloatBetween(0.2, 0.6)).setScale(Phaser.Math.FloatBetween(0.5, 1.5));
            p.vx = Phaser.Math.FloatBetween(-0.3, 0.3);
            p.vy = Phaser.Math.FloatBetween(-0.5, -0.1);
            this.menuParticles.push(p);
        }

        // Scene is always running behind UI
        this.scale.on('resize', (gameSize) => {
            // Handle resize
        });
    }

    drawPlanet(cx, cy, radius) {
        this.planet.clear();
        // Planet body
        this.planet.fillStyle(0x1a5c3a, 0.8);
        this.planet.fillCircle(cx, cy, radius);
        // Oceans
        this.planet.fillStyle(0x0774FF, 0.5);
        this.planet.fillCircle(cx - 10, cy - 5, radius * 0.6);
        // Land masses
        this.planet.fillStyle(0x22c55e, 0.6);
        this.planet.fillEllipse(cx + 10, cy - 10, radius * 0.5, radius * 0.4);
        this.planet.fillStyle(0x16a34a, 0.5);
        this.planet.fillEllipse(cx - 15, cy + 15, radius * 0.4, radius * 0.3);
        // Atmosphere glow
        this.planet.lineStyle(3, 0x44aaff, 0.3);
        this.planet.strokeCircle(cx, cy, radius + 4);
        this.planet.lineStyle(1, 0x88ccff, 0.15);
        this.planet.strokeCircle(cx, cy, radius + 8);
    }

    drawGrid(W, H) {
        this.gridGraphics.clear();
        const vanishY = H * 0.55;
        const gridAlpha = 0.08;
        this.gridGraphics.lineStyle(1, 0x0774FF, gridAlpha);

        // Horizontal lines (perspective)
        for (let i = 0; i < 12; i++) {
            const y = vanishY + (H - vanishY) * (i / 11);
            const spread = (y - vanishY) / (H - vanishY);
            const x1 = W * 0.5 - spread * W * 0.6;
            const x2 = W * 0.5 + spread * W * 0.6;
            this.gridGraphics.lineBetween(x1, y, x2, y);
        }
        // Vertical lines converging to vanish point
        for (let i = 0; i < 10; i++) {
            const x = W * (i / 9);
            this.gridGraphics.lineBetween(W * 0.5, vanishY, x, H);
        }
    }

    update() {
        const W = this.scale.width;
        const H = this.scale.height;

        // Move stars slowly
        this.stars.forEach(s => {
            s.x -= s.speed;
            if (s.x < -10) s.x = W + 10;
        });

        // Float particles
        this.menuParticles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            if (p.y < -10) { p.y = H + 10; p.x = Phaser.Math.Between(0, W); }
            if (p.x < -10 || p.x > W + 10) p.x = Phaser.Math.Between(0, W);
        });

        // Rotate planet slowly
        this.planetAngle += 0.002;
        const cx = W * 0.75 + Math.sin(this.planetAngle) * 5;
        const cy = H * 0.35 + Math.cos(this.planetAngle * 0.7) * 3;
        this.drawPlanet(cx, cy, 60);
    }
}


// ============================================
// GAME SCENE - Main gameplay
// ============================================
class GameScene extends Phaser.Scene {
    constructor() { super('GameScene'); }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;
        this.groundH = 16;
        this.groundY = H - this.groundH;

        // Reset state
        score = 0; level = 1; jumpCount = 0;
        gameSpeed = 200; targetSpeed = 200;
        isGameOver = false; isPaused = false;
        lastSpawnTime = 0;
        safeZoneEnd = this.time.now + 2000;

        // Draw background layers
        this.bgFar = this.add.graphics().setDepth(0);
        this.bgMid = this.add.graphics().setDepth(1);
        this.bgClose = this.add.graphics().setDepth(2);
        this.bgParticles = [];
        this.bgScrollX = 0;
        this.currentThemeColors = { ...getTheme() };
        this.drawLevelBackground();

        // Ground - a simple static platform using the ground_tile texture tiled across
        this.groundGroup = this.physics.add.staticGroup();
        const tileW = 64;
        for (let x = -tileW; x < W + tileW * 2; x += tileW) {
            const tile = this.groundGroup.create(x, this.groundY + 8, 'ground_tile');
            tile.setVisible(false); // we draw ground visually in background
            tile.refreshBody();
        }

        // Player
        this.player = this.physics.add.sprite(120, this.groundY - 40, 'astro_run1');
        this.player.setCollideWorldBounds(true);
        this.player.setBounce(0);
        this.player.setGravityY(200);
        this.player.body.setSize(26, 52, true);
        this.player.setDepth(10);
        this.player.jumpsLeft = 2;
        this.player.wasAirborne = false;
        this.player.runFrame = 0;
        this.player.runTimer = 0;

        // Breathing idle tween
        this.breathTween = this.tweens.add({
            targets: this.player, scaleX: { from: 1, to: 1.02 }, scaleY: { from: 1, to: 0.98 },
            duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
        });

        // Collider - player lands on ground
        this.physics.add.collider(this.player, this.groundGroup, () => {
            this.player.jumpsLeft = 2;
            if (this.player.wasAirborne) {
                this.player.wasAirborne = false;
                this.spawnDustPuff();
            }
        });

        // Obstacles group
        this.obstacles = this.physics.add.group();
        this.physics.add.overlap(this.player, this.obstacles, this.hitObstacle, null, this);

        // Jetpack flame emitter
        this.flameEmitter = this.add.particles(0, 0, 'flame', {
            follow: this.player,
            followOffset: { x: -16, y: 20 },
            speed: { min: 30, max: 80 },
            angle: { min: 75, max: 105 },
            lifespan: 350,
            scale: { start: 1.2, end: 0 },
            alpha: { start: 0.9, end: 0 },
            tint: [0x0774FF, 0x44aaff, 0xffffff],
            frequency: 50,
            emitting: false
        }).setDepth(9);

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        this.input.on('pointerdown', () => { this.doJump(); });

        // Spawn system - random timing with patterns
        this.nextSpawnTime = 1500; // ms until first spawn
        this.spawnPattern = 0; // 0=single, 1=double, 2=triple burst
        this.scheduleNextSpawn();

        // Score timer (frames alive)
        this.scoreTimer = this.time.addEvent({
            delay: 16, // ~60fps
            callback: () => {
                if (!isGameOver && !isPaused) { score++; }
            },
            loop: true
        });

        // LED blink timer for obstacles
        this.ledTimer = 0;
        this.ledState = true;

        // Level transition tracking
        this.prevLevel = 1;
        this.transitionFrames = 0;

        // Store scene reference globally
        window.phaserScene = this;
        updateHUD();
    }

    update(time, delta) {
        if (isGameOver || isPaused) return;

        // Jump input
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey) || Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
            this.doJump();
        }
        // ESC
        if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
            pauseGame();
        }

        // Airborne state
        const onGround = this.player.body.touching.down || this.player.body.blocked.down;
        if (!onGround) this.player.wasAirborne = true;

        // Jetpack flame when airborne
        this.flameEmitter.emitting = !onGround;

        // Running animation (alternate frames)
        if (onGround) {
            this.player.runTimer += delta;
            if (this.player.runTimer > 150) {
                this.player.runTimer = 0;
                this.player.runFrame = 1 - this.player.runFrame;
                this.player.setTexture(this.player.runFrame === 0 ? 'astro_run1' : 'astro_run2');
            }
            // Resume breathing
            if (this.breathTween.isPaused()) this.breathTween.resume();
        } else {
            // Jump texture
            this.player.setTexture('astro_jump');
            if (!this.breathTween.isPaused()) this.breathTween.pause();
            this.player.setScale(1, 1);
        }

        // Move obstacles & check passed
        this.obstacles.getChildren().forEach(obs => {
            if (obs.x < -100) {
                obs.destroy();
            } else if (!obs.passed && obs.x < this.player.x - 30) {
                obs.passed = true;
                this.showScorePopup(obs.x, obs.y);
            }
        });

        // Speed ramp (smooth lerp)
        gameSpeed += (targetSpeed - gameSpeed) * 0.003;

        // Update existing obstacle speeds to match current game speed
        this.obstacles.getChildren().forEach(obs => {
            obs.setVelocityX(-gameSpeed);
        });

        // Level check
        this.checkLevel();

        // Background scroll
        this.bgScrollX += gameSpeed * 0.016 * (delta / 16);
        this.drawLevelBackground();

        // LED blink for visual polish
        this.ledTimer += delta;
        if (this.ledTimer > 500) {
            this.ledTimer = 0;
            this.ledState = !this.ledState;
        }

        // Update HUD every 60 frames
        if (score % 60 === 0) updateHUD();
    }

    // === JUMP ===
    doJump() {
        if (isGameOver || isPaused) return;
        // If on ground, ensure jumps are reset
        const onGround = this.player.body.touching.down || this.player.body.blocked.down;
        if (onGround) this.player.jumpsLeft = 2;

        if (this.player.jumpsLeft > 0) {
            this.player.setVelocityY(-520);
            this.player.jumpsLeft--;
            this.player.wasAirborne = true;
            jumpCount++;
            playSFX(this.player.jumpsLeft === 0 ? 'doubleJump' : 'jump');

            // Jump burst particles
            this.add.particles(this.player.x, this.player.y + 24, 'particle_blue', {
                speed: { min: 40, max: 120 },
                angle: { min: 60, max: 120 },
                lifespan: 250,
                scale: { start: 1.2, end: 0 },
                quantity: 6,
                emitting: false
            }).setDepth(11).explode(6, this.player.x - 10, this.player.y + 24);
        }
    }

    // === DUST PUFF ON LANDING ===
    spawnDustPuff() {
        playSFX('land');
        this.add.particles(this.player.x, this.groundY - 4, 'dust', {
            speed: { min: 20, max: 60 },
            angle: { min: -30, max: 210 },
            lifespan: 300,
            scale: { start: 1, end: 0 },
            alpha: { start: 0.7, end: 0 },
            quantity: 8,
            gravityY: -20,
            emitting: false
        }).setDepth(8).explode(8, this.player.x, this.groundY - 4);
    }

    // === SCORE POPUP ===
    showScorePopup(x, y) {
        playSFX('score');
        const txt = this.add.text(x, y - 30, '+10', {
            fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#22c55e',
            stroke: '#000', strokeThickness: 2
        }).setDepth(20).setOrigin(0.5);
        this.tweens.add({
            targets: txt, y: y - 70, alpha: 0, duration: 800,
            ease: 'Power2', onComplete: () => txt.destroy()
        });
    }

    // === SPAWN OBSTACLES ===
    // === SPAWN SYSTEM (random + patterns) ===
    scheduleNextSpawn() {
        if (isGameOver) return;
        
        // Random delay between spawns (feels organic, not robotic)
        const baseDelay = Math.max(600, 1600 - level * 80);
        const randomness = baseDelay * 0.6; // up to 60% variation
        const delay = baseDelay + (Math.random() - 0.3) * randomness;
        
        this.time.delayedCall(delay, () => {
            if (isGameOver || isPaused) { this.scheduleNextSpawn(); return; }
            
            // Decide pattern: single (60%), double (25%), triple (15%)
            const roll = Math.random();
            if (roll < 0.15 && level >= 3) {
                // Triple burst (3 obstacles close together)
                this.spawnObstacle();
                this.time.delayedCall(300 + Math.random() * 200, () => this.spawnObstacle());
                this.time.delayedCall(600 + Math.random() * 300, () => this.spawnObstacle());
            } else if (roll < 0.4 && level >= 2) {
                // Double (2 obstacles, one ground one floating)
                this.spawnObstacle();
                this.time.delayedCall(250 + Math.random() * 150, () => this.spawnObstacle());
            } else {
                // Single
                this.spawnObstacle();
            }
            
            this.scheduleNextSpawn();
        });
    }

    spawnObstacle() {
        if (isGameOver || isPaused) return;
        if (this.time.now < safeZoneEnd) return;

        const W = this.scale.width;

        // Available obstacle types based on level
        const types = ['server_sm', 'server_md', 'server_tall'];
        if (level >= 2) types.push('alien', 'cable');
        if (level >= 3) types.push('satellite', 'drone');
        if (level >= 5) types.push('meteor', 'drone', 'alien');
        if (level >= 7) types.push('meteor', 'satellite');

        const type = Phaser.Utils.Array.GetRandom(types);
        let tex, h, w;
        switch(type) {
            case 'server_sm': tex = 'server_sm'; w = 28; h = 36; break;
            case 'server_md': tex = 'server_md'; w = 28; h = 48; break;
            case 'server_tall': tex = 'server_tall'; w = 28; h = 64; break;
            case 'alien': tex = 'alien'; w = 32; h = 34; break;
            case 'cable': tex = 'cable'; w = 28; h = 32; break;
            case 'satellite': tex = 'satellite'; w = 36; h = 26; break;
            case 'drone': tex = 'drone'; w = 32; h = 24; break;
            case 'meteor': tex = 'meteor'; w = 28; h = 28; break;
            default: tex = 'server_sm'; w = 28; h = 36;
        }

        // Ground obstacles sit on the ground, floating ones are higher
        let spawnY = this.groundY - h / 2;
        const isFloating = (type === 'drone' || type === 'satellite' || type === 'meteor');
        if (type === 'drone') spawnY = this.groundY - h - Phaser.Math.Between(40, 90);
        if (type === 'satellite') spawnY = this.groundY - h - Phaser.Math.Between(30, 70);
        if (type === 'meteor') spawnY = this.groundY - h - Phaser.Math.Between(20, 60);

        const obs = this.obstacles.create(W + 60, spawnY, tex);
        obs.body.setAllowGravity(false); // ALL obstacles: no gravity, we position them manually
        obs.body.setImmovable(true);
        obs.setVelocityX(-gameSpeed);
        obs.body.setSize(w - 4, h - 4, true);
        obs.setDepth(5);
        obs.passed = false;
        obs.obsType = type;

        // Wobble animation for alien
        if (type === 'alien') {
            this.tweens.add({
                targets: obs, scaleX: { from: 1, to: 1.1 }, scaleY: { from: 1, to: 0.9 },
                duration: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
            });
        }
        // Slow rotation for satellite/meteor
        if (type === 'satellite' || type === 'meteor') {
            this.tweens.add({
                targets: obs, angle: 360, duration: type === 'meteor' ? 2000 : 4000,
                repeat: -1, ease: 'Linear'
            });
        }
        // Drone propeller bob
        if (type === 'drone') {
            this.tweens.add({
                targets: obs, y: obs.y - 12, duration: 600,
                yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
            });
        }
    }

    // === HIT OBSTACLE (DEATH) ===
    hitObstacle(playerObj, obstacle) {
        if (isGameOver) return;
        isGameOver = true;
        playSFX('hit');

        // Screen shake + flash
        this.cameras.main.shake(300, 0.015);
        this.cameras.main.flash(300, 239, 68, 68);

        // Player death animation
        this.player.setTint(0xff0000);
        this.player.setVelocity(0, -300);
        this.breathTween.stop();

        // Spin + fade
        this.tweens.add({
            targets: this.player, angle: 720, alpha: 0, scaleX: 0.2, scaleY: 0.2,
            duration: 800, ease: 'Power2'
        });

        // Explosion particles (multi-color burst)
        this.add.particles(this.player.x, this.player.y, 'particle_red', {
            speed: { min: 100, max: 280 },
            angle: { min: 0, max: 360 },
            lifespan: 600,
            scale: { start: 1.8, end: 0 },
            tint: [0xef4444, 0xfbbf24, 0x0774FF, 0xffffff],
            quantity: 25,
            emitting: false
        }).setDepth(20).explode(25, this.player.x, this.player.y);

        // Secondary ring burst
        this.add.particles(this.player.x, this.player.y, 'particle_white', {
            speed: { min: 50, max: 150 },
            angle: { min: 0, max: 360 },
            lifespan: 400,
            scale: { start: 1, end: 0 },
            quantity: 15,
            emitting: false
        }).setDepth(20).explode(15, this.player.x, this.player.y);

        // Stop flame
        this.flameEmitter.emitting = false;

        // Game over after delay
        this.time.delayedCall(900, () => {
            this.scene.pause();
            showGameOver();
        });
    }

    // === LEVEL CHECK ===
    checkLevel() {
        const nl = Math.floor(jumpCount / 20) + 1;
        if (nl > level && nl <= 10) {
            level = nl;
            targetSpeed = 200 + level * 30;
            this.showLevelUpAnnouncement();
            this.transitionFrames = 60;
            this.prevLevel = level;
        }
        // Smooth color transitions
        if (this.transitionFrames > 0) {
            this.transitionFrames--;
        }
    }

    // === LEVEL UP ANNOUNCEMENT ===
    showLevelUpAnnouncement() {
        playSFX('levelUp');
        const W = this.scale.width;
        const H = this.scale.height;
        const theme = getTheme();

        const txt = this.add.text(W / 2, H / 2 - 40, `LEVEL ${level}`, {
            fontFamily: '"Press Start 2P"', fontSize: '24px', color: '#fff',
            stroke: '#000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(30).setAlpha(0).setScale(0.5);

        const sub = this.add.text(W / 2, H / 2, theme.name, {
            fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#fbbf24',
            stroke: '#000', strokeThickness: 2
        }).setOrigin(0.5).setDepth(30).setAlpha(0);

        // Animate in
        this.tweens.add({
            targets: txt, alpha: 1, scaleX: 1, scaleY: 1, duration: 300,
            ease: 'Back.easeOut', hold: 1200,
            onComplete: () => {
                this.tweens.add({ targets: txt, alpha: 0, y: txt.y - 30, duration: 400, onComplete: () => txt.destroy() });
            }
        });
        this.tweens.add({
            targets: sub, alpha: 1, duration: 300, delay: 200, hold: 1200,
            onComplete: () => {
                this.tweens.add({ targets: sub, alpha: 0, duration: 400, onComplete: () => sub.destroy() });
            }
        });

        // Level up particles
        this.add.particles(W / 2, H / 2, 'particle_gold', {
            speed: { min: 60, max: 180 }, angle: { min: 0, max: 360 },
            lifespan: 800, scale: { start: 1.5, end: 0 }, quantity: 20, emitting: false
        }).setDepth(29).explode(20, W / 2, H / 2);
    }

    // === DRAW LEVEL BACKGROUND (3 parallax layers + smooth transition) ===
    drawLevelBackground() {
        const W = this.scale.width;
        const H = this.scale.height;
        const theme = getTheme();
        const gY = this.groundY;

        this.bgFar.clear();
        this.bgMid.clear();
        this.bgClose.clear();

        // --- Smooth transition effect ---
        let transAlpha = 1;
        if (this.transitionFrames > 0) {
            transAlpha = 1 - (this.transitionFrames / 60);
            // Flash white briefly at transition start
            if (this.transitionFrames > 50) {
                this.bgFar.fillStyle(0xffffff, (this.transitionFrames - 50) / 10 * 0.15);
                this.bgFar.fillRect(0, 0, W, H);
            }
        }

        // --- FAR LAYER: Rich sky gradient (40 steps for smoothness) ---
        const skySteps = 40;
        for (let i = 0; i < skySteps; i++) {
            const t = i / skySteps;
            const color = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.IntegerToColor(theme.skyTop),
                Phaser.Display.Color.IntegerToColor(theme.skyBot), 100, t * 100
            );
            const hex = Phaser.Display.Color.GetColor(color.r, color.g, color.b);
            this.bgFar.fillStyle(hex, transAlpha);
            this.bgFar.fillRect(0, (gY / skySteps) * i, W, gY / skySteps + 2);
        }

        // --- Stars layer (always visible, realistic) ---
        const starSeed = 42;
        for (let i = 0; i < 80; i++) {
            const sx = ((i * 173 + starSeed) % W + W - this.bgScrollX * 0.05 * (i % 3 + 1)) % W;
            const sy = ((i * 97 + 13) % (gY - 20));
            const brightness = 0.2 + Math.sin(this.bgScrollX * 0.005 + i) * 0.2;
            const size = (i % 5 === 0) ? 2 : 1;
            this.bgFar.fillStyle(0xffffff, brightness);
            this.bgFar.fillRect(sx, sy, size, size);
        }

        const lvl = Math.min(level - 1, 9);
        this.drawFarElements(lvl, W, gY);
        this.drawMidElements(lvl, W, gY);
        this.drawCloseElements(lvl, W, gY);

        // --- Ground Surface (rich, multi-layer) ---
        const groundH = H - gY;
        // Base gradient (3 bands)
        this.bgClose.fillStyle(theme.ground);
        this.bgClose.fillRect(0, gY, W, groundH);
        // Lighter top band
        const topColor = Phaser.Display.Color.IntegerToColor(theme.ground);
        const lighterGround = Phaser.Display.Color.GetColor(
            Math.min(255, topColor.red + 20),
            Math.min(255, topColor.green + 20),
            Math.min(255, topColor.blue + 20)
        );
        this.bgClose.fillStyle(lighterGround, 0.6);
        this.bgClose.fillRect(0, gY, W, 12);
        // Glowing edge (theme accent color)
        this.bgClose.fillStyle(theme.accent, 0.7);
        this.bgClose.fillRect(0, gY, W, 2);
        this.bgClose.fillStyle(theme.accent, 0.25);
        this.bgClose.fillRect(0, gY + 2, W, 3);
        this.bgClose.fillStyle(theme.accent, 0.08);
        this.bgClose.fillRect(0, gY + 5, W, 6);
        // Darker lower half
        this.bgClose.fillStyle(0x000000, 0.5);
        this.bgClose.fillRect(0, gY + 30, W, groundH - 30);
        // Surface detail (moving texture marks)
        const scrollG = this.bgScrollX * 0.8;
        this.bgClose.fillStyle(0x000000, 0.12);
        for (let i = 0; i < 15; i++) {
            const gx = ((i * 97 + 20 - scrollG) % W + W) % W;
            const gy = gY + 6 + (i * 5) % 25;
            const gw = 12 + (i * 7) % 20;
            this.bgClose.fillRect(gx, gy, gw, 2);
        }
        // Scattered surface rocks/details
        this.bgClose.fillStyle(theme.accent, 0.06);
        for (let i = 0; i < 10; i++) {
            const rx = ((i * 211 + 50 - scrollG * 0.6) % W + W) % W;
            const ry = gY + 4 + (i * 13) % 18;
            this.bgClose.fillCircle(rx, ry, 2 + i % 3);
        }
    }

    drawFarElements(lvl, W, gY) {
        const scrollFar = this.bgScrollX * 0.1;
        switch(lvl) {
            case 0: // Moon Base - detailed Earth, moon craters, horizon glow
                // Earth (layered for realism)
                const ex = W * 0.8, ey = gY * 0.22;
                this.bgFar.fillStyle(0x1a4a8a, 0.7); this.bgFar.fillCircle(ex, ey, 30);
                this.bgFar.fillStyle(0x22aa66, 0.4); this.bgFar.fillCircle(ex - 8, ey - 5, 12);
                this.bgFar.fillStyle(0x166644, 0.3); this.bgFar.fillCircle(ex + 10, ey + 8, 9);
                this.bgFar.fillStyle(0x44aaff, 0.15); this.bgFar.fillCircle(ex, ey, 34); // atmosphere
                // Horizon glow
                this.bgFar.fillStyle(0x112244, 0.3);
                this.bgFar.fillRect(0, gY * 0.8, W, gY * 0.2);
                break;
            case 1: // Mars Colony - layered mountains with depth
                for (let layer = 0; layer < 3; layer++) {
                    const alpha = 0.2 + layer * 0.15;
                    const speed = 0.1 + layer * 0.1;
                    const baseY = gY * (0.6 - layer * 0.1);
                    this.bgFar.fillStyle(0x662200 + layer * 0x111100, alpha);
                    for (let i = 0; i < 6; i++) {
                        const mx = ((i * 200 + layer * 50) - scrollFar * speed) % (W + 400) - 200;
                        const mh = 60 + layer * 30 + (i * 17) % 40;
                        this.bgFar.fillTriangle(mx, baseY + mh, mx + mh * 0.6, baseY, mx + mh * 1.2, baseY + mh);
                    }
                }
                // Dust haze at horizon
                this.bgFar.fillStyle(0xff6633, 0.06);
                this.bgFar.fillRect(0, gY * 0.7, W, gY * 0.3);
                break;
            case 2: // Neon City - detailed skyline with varied buildings
                // Distant glow
                this.bgFar.fillStyle(0x001133, 0.5);
                this.bgFar.fillRect(0, gY * 0.4, W, gY * 0.6);
                // Buildings (3 layers)
                for (let layer = 0; layer < 3; layer++) {
                    const layerAlpha = 0.5 + layer * 0.2;
                    const layerSpeed = 0.08 + layer * 0.06;
                    for (let i = 0; i < 10; i++) {
                        const bx = ((i * (70 + layer * 20) + layer * 30) - scrollFar * layerSpeed) % (W + 200) - 100;
                        const bh = 50 + layer * 40 + (i * 31) % 80;
                        const bw = 30 + (i * 13) % 25;
                        this.bgFar.fillStyle(0x0a0a20 + layer * 0x050510, layerAlpha);
                        this.bgFar.fillRect(bx, gY - bh, bw, bh);
                        // Windows (varied)
                        if (layer > 0) {
                            for (let wy = gY - bh + 8; wy < gY - 8; wy += 12) {
                                const wColor = [0x00ffff, 0x0774FF, 0xff44aa, 0xffcc00][(i + Math.floor(wy/12)) % 4];
                                this.bgFar.fillStyle(wColor, 0.3 + Math.sin(this.bgScrollX * 0.01 + i + wy) * 0.15);
                                this.bgFar.fillRect(bx + 4, wy, 4, 3);
                                if (bw > 35) this.bgFar.fillRect(bx + bw - 8, wy, 4, 3);
                            }
                        }
                    }
                }
                break;
            case 3: // Toxic Swamp - layered fog, dead trees, murky atmosphere
                // Murky atmosphere gradient
                this.bgFar.fillStyle(0x112200, 0.4);
                this.bgFar.fillRect(0, gY * 0.5, W, gY * 0.5);
                // Dead tree silhouettes
                for (let i = 0; i < 8; i++) {
                    const tx = ((i * 150) - scrollFar * 0.12) % (W + 200) - 50;
                    const th = 40 + (i * 19) % 60;
                    this.bgFar.fillStyle(0x1a2a10, 0.6);
                    this.bgFar.fillRect(tx, gY - th, 4, th);
                    // Branches
                    this.bgFar.fillRect(tx - 10, gY - th + 10, 12, 2);
                    this.bgFar.fillRect(tx + 2, gY - th + 20, 10, 2);
                }
                // Fog layers (multiple depths)
                for (let f = 0; f < 4; f++) {
                    this.bgFar.fillStyle(0x22ff44, 0.03 + f * 0.01);
                    const fy = gY * (0.6 + f * 0.08);
                    for (let i = 0; i < 5; i++) {
                        const fx = ((i * 250 + f * 80) - scrollFar * (0.05 + f * 0.03)) % (W + 400) - 200;
                        this.bgFar.fillEllipse(fx, fy, 180 - f * 20, 30 - f * 4);
                    }
                }
                break;
            case 4: // Lava Fields - volcanic mountains, lava rivers, heat glow
                // Volcanic mountains
                for (let i = 0; i < 5; i++) {
                    const vx = ((i * 220) - scrollFar * 0.15) % (W + 300) - 100;
                    const vh = 80 + (i * 23) % 60;
                    this.bgFar.fillStyle(0x2a0000, 0.8);
                    this.bgFar.fillTriangle(vx, gY * 0.9, vx + vh * 0.5, gY * 0.9 - vh, vx + vh, gY * 0.9);
                    // Lava glow at peak
                    this.bgFar.fillStyle(0xff4400, 0.3);
                    this.bgFar.fillCircle(vx + vh * 0.5, gY * 0.9 - vh + 5, 6);
                }
                // Heat glow from bottom
                this.bgFar.fillStyle(0xff2200, 0.08);
                this.bgFar.fillRect(0, gY * 0.6, W, gY * 0.4);
                this.bgFar.fillStyle(0xff6600, 0.05);
                this.bgFar.fillRect(0, gY * 0.75, W, gY * 0.25);
                break;
            case 5: // Ice World - ice mountains, aurora borealis effect
                // Aurora bands
                for (let a = 0; a < 3; a++) {
                    const ay = gY * 0.15 + a * 30;
                    const aOffset = Math.sin(this.bgScrollX * 0.003 + a) * 30;
                    this.bgFar.fillStyle(0x44ffaa, 0.04);
                    this.bgFar.fillEllipse(W * 0.5 + aOffset, ay, W * 0.6, 15);
                    this.bgFar.fillStyle(0x22aaff, 0.03);
                    this.bgFar.fillEllipse(W * 0.4 - aOffset, ay + 20, W * 0.4, 10);
                }
                // Ice peaks
                for (let i = 0; i < 7; i++) {
                    const ix = ((i * 140) - scrollFar * 0.2) % (W + 300) - 100;
                    const ih = 40 + (i * 17) % 80;
                    this.bgFar.fillStyle(0x88ccee, 0.25 + (i % 2) * 0.1);
                    this.bgFar.fillTriangle(ix, gY * 0.85, ix + ih * 0.4, gY * 0.85 - ih, ix + ih * 0.8, gY * 0.85);
                    // Ice shine
                    this.bgFar.fillStyle(0xeeffff, 0.15);
                    this.bgFar.fillTriangle(ix + ih * 0.35, gY * 0.85 - ih + 5, ix + ih * 0.4, gY * 0.85 - ih, ix + ih * 0.45, gY * 0.85 - ih + 10);
                }
                break;
            case 6: // Deep Space - rich nebula with multiple color clouds
                // Large nebula clouds
                this.bgFar.fillStyle(0x4400aa, 0.12);
                this.bgFar.fillEllipse(W * 0.25, gY * 0.35, 280, 140);
                this.bgFar.fillStyle(0xaa2266, 0.08);
                this.bgFar.fillEllipse(W * 0.65, gY * 0.25, 220, 100);
                this.bgFar.fillStyle(0x2244cc, 0.06);
                this.bgFar.fillEllipse(W * 0.5, gY * 0.5, 300, 80);
                // Distant galaxies (small bright spots)
                for (let i = 0; i < 5; i++) {
                    const gx = (i * W / 5 + 50 + Math.sin(i * 2.1) * 30);
                    const gy = gY * 0.2 + (i * 43) % (gY * 0.4);
                    this.bgFar.fillStyle(0xffffff, 0.15);
                    this.bgFar.fillCircle(gx, gy, 3);
                    this.bgFar.fillStyle(0xccaaff, 0.06);
                    this.bgFar.fillCircle(gx, gy, 8);
                }
                break;
            case 7: // Solar Flare - massive sun, lens flare, corona
                // Sun
                const sunX = W * 0.85, sunY = gY * 0.12;
                this.bgFar.fillStyle(0xffee88, 0.03); this.bgFar.fillCircle(sunX, sunY, 150);
                this.bgFar.fillStyle(0xffcc00, 0.06); this.bgFar.fillCircle(sunX, sunY, 100);
                this.bgFar.fillStyle(0xffaa00, 0.12); this.bgFar.fillCircle(sunX, sunY, 60);
                this.bgFar.fillStyle(0xffffff, 0.2); this.bgFar.fillCircle(sunX, sunY, 30);
                // Lens flare dots
                for (let f = 1; f < 5; f++) {
                    const fx = sunX - f * 80, fy = sunY + f * 40;
                    this.bgFar.fillStyle(0xffcc44, 0.04 / f);
                    this.bgFar.fillCircle(fx, fy, 10 + f * 5);
                }
                // Heat shimmer across sky
                this.bgFar.fillStyle(0xff9900, 0.03);
                this.bgFar.fillRect(0, gY * 0.6, W, gY * 0.3);
                break;
            case 8: // Void Station - industrial interior panels, warning lights
                // Wall panels
                this.bgFar.lineStyle(1, 0x2a3a4a, 0.4);
                for (let i = 0; i < 25; i++) {
                    const py = i * (gY / 24);
                    this.bgFar.lineBetween(0, py, W, py);
                }
                for (let i = 0; i < 18; i++) {
                    const px = ((i * 90) - scrollFar * 0.05) % W;
                    this.bgFar.lineBetween(px, 0, px, gY);
                }
                // Warning lights (blinking)
                for (let i = 0; i < 4; i++) {
                    const wx = ((i * W / 4 + 50) - scrollFar * 0.08) % W;
                    const on = Math.sin(this.bgScrollX * 0.02 + i) > 0;
                    this.bgFar.fillStyle(0xff4400, on ? 0.3 : 0.05);
                    this.bgFar.fillCircle(wx, gY * 0.15, 4);
                }
                break;
            case 9: // Final Run - ominous clouds, lightning, red atmosphere
                // Swirling dark clouds
                for (let c = 0; c < 6; c++) {
                    const cx = ((c * 200 + 50) - scrollFar * 0.2) % (W + 300) - 100;
                    const cy = gY * (0.2 + c * 0.08);
                    this.bgFar.fillStyle(0x220000, 0.4);
                    this.bgFar.fillEllipse(cx, cy, 160 + c * 20, 40 + c * 5);
                }
                // Lightning flash (random)
                if (Math.sin(this.bgScrollX * 0.07) > 0.98) {
                    this.bgFar.fillStyle(0xffffff, 0.2);
                    this.bgFar.fillRect(0, 0, W, gY);
                    // Lightning bolt
                    const lx = W * 0.3 + Math.random() * W * 0.4;
                    this.bgFar.lineStyle(2, 0xffffff, 0.8);
                    this.bgFar.lineBetween(lx, 0, lx + 10, gY * 0.3);
                    this.bgFar.lineBetween(lx + 10, gY * 0.3, lx - 5, gY * 0.5);
                }
                // Red glow
                this.bgFar.fillStyle(0xff0000, 0.04);
                this.bgFar.fillRect(0, gY * 0.7, W, gY * 0.3);
                break;
        }
    }

    drawMidElements(lvl, W, gY) {
        const scrollMid = this.bgScrollX * 0.3;
        switch(lvl) {
            case 0: // Moon - craters
                for (let i = 0; i < 5; i++) {
                    const x = ((i * 250) - scrollMid) % (W + 300) - 100;
                    this.bgMid.lineStyle(2, 0x445566, 0.3);
                    this.bgMid.strokeCircle(x, gY - 10, 20 + i * 5);
                }
                break;
            case 1: // Mars - dust clouds
                for (let i = 0; i < 4; i++) {
                    const x = ((i * 300) - scrollMid) % (W + 400) - 100;
                    this.bgMid.fillStyle(0x884422, 0.2);
                    this.bgMid.fillEllipse(x, gY * 0.8, 120, 30);
                }
                break;
            case 2: // Neon - mid buildings with signs
                for (let i = 0; i < 8; i++) {
                    const x = ((i * 120) - scrollMid) % (W + 300) - 100;
                    const h = 40 + i * 15;
                    this.bgMid.fillStyle(0x111133, 0.7);
                    this.bgMid.fillRect(x, gY - h, 60, h);
                    this.bgMid.fillStyle(0x0774FF, 0.5);
                    this.bgMid.fillRect(x + 5, gY - h + 5, 50, 3);
                }
                break;
            case 3: // Swamp - bubbling pools
                for (let i = 0; i < 6; i++) {
                    const x = ((i * 200) - scrollMid) % (W + 300) - 100;
                    this.bgMid.fillStyle(0x33ff33, 0.15);
                    this.bgMid.fillEllipse(x, gY - 5, 60, 10);
                }
                break;
            case 4: // Lava - cracks
                this.bgMid.lineStyle(2, 0xff4400, 0.4);
                for (let i = 0; i < 5; i++) {
                    const x = ((i * 200) - scrollMid) % (W + 300) - 50;
                    this.bgMid.lineBetween(x, gY - 8, x + 40, gY - 3);
                    this.bgMid.lineBetween(x + 40, gY - 3, x + 60, gY - 10);
                }
                break;
            case 5: // Ice - crystal formations
                for (let i = 0; i < 5; i++) {
                    const x = ((i * 220) - scrollMid) % (W + 300) - 50;
                    this.bgMid.fillStyle(0xaaeeff, 0.3);
                    this.bgMid.fillTriangle(x, gY - 5, x + 12, gY - 35, x + 24, gY - 5);
                }
                break;
            case 6: // Deep Space - asteroids
                for (let i = 0; i < 6; i++) {
                    const x = ((i * 180) - scrollMid) % (W + 300) - 50;
                    const y = gY * 0.3 + i * 40;
                    this.bgMid.fillStyle(0x555577, 0.5);
                    this.bgMid.fillCircle(x, y, 8 + i * 2);
                }
                break;
            case 7: // Solar - heat shimmer waves
                this.bgMid.lineStyle(1, 0xffcc00, 0.1);
                for (let i = 0; i < 8; i++) {
                    const y = gY * 0.4 + i * 30;
                    const offset = Math.sin((this.bgScrollX + i * 50) * 0.01) * 20;
                    this.bgMid.lineBetween(0, y + offset, W, y + offset + 5);
                }
                break;
            case 8: // Void Station - pipes/ducts
                this.bgMid.fillStyle(0x2a3a4a, 0.5);
                for (let i = 0; i < 4; i++) {
                    const x = ((i * 250) - scrollMid) % (W + 300) - 50;
                    this.bgMid.fillRect(x, gY * 0.6, 8, gY * 0.4);
                    this.bgMid.fillRect(x - 10, gY * 0.6, 28, 6);
                }
                break;
            case 9: // Final Run - red streaks
                this.bgMid.lineStyle(2, 0xff0033, 0.3);
                for (let i = 0; i < 6; i++) {
                    const x = ((i * 160) - scrollMid * 1.5) % (W + 200) - 50;
                    this.bgMid.lineBetween(x, 0, x - 40, gY);
                }
                break;
        }
    }

    drawCloseElements(lvl, W, gY) {
        const scrollClose = this.bgScrollX * 0.6;
        switch(lvl) {
            case 0: // Moon - surface rocks
                for (let i = 0; i < 8; i++) {
                    const x = ((i * 150) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0x4a5568, 0.5);
                    this.bgClose.fillCircle(x, gY - 3, 4 + (i % 3) * 2);
                }
                break;
            case 1: // Mars - small rocks
                for (let i = 0; i < 10; i++) {
                    const x = ((i * 120) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0x8b5c3a, 0.5);
                    this.bgClose.fillEllipse(x, gY - 3, 8 + (i % 4) * 2, 4);
                }
                break;
            case 2: // Neon - floor grid lines
                this.bgClose.lineStyle(1, 0x06b6d4, 0.2);
                for (let i = 0; i < 20; i++) {
                    const x = ((i * 60) - scrollClose) % (W + 100) - 50;
                    this.bgClose.lineBetween(x, gY - 10, x, gY);
                }
                break;
            case 3: // Swamp - ground vegetation
                for (let i = 0; i < 12; i++) {
                    const x = ((i * 100) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0x227722, 0.6);
                    this.bgClose.fillTriangle(x, gY - 2, x + 4, gY - 12, x + 8, gY - 2);
                }
                break;
            case 4: // Lava - ground glow
                for (let i = 0; i < 6; i++) {
                    const x = ((i * 180) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0xff4400, 0.3);
                    this.bgClose.fillEllipse(x, gY - 2, 40, 6);
                }
                break;
            case 5: // Ice - snow mounds
                for (let i = 0; i < 10; i++) {
                    const x = ((i * 130) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0xeeffff, 0.4);
                    this.bgClose.fillEllipse(x, gY - 2, 20, 6);
                }
                break;
            case 6: // Deep Space - floating debris
                for (let i = 0; i < 5; i++) {
                    const x = ((i * 200) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0x444466, 0.6);
                    this.bgClose.fillRect(x, gY - 15 - i * 5, 6, 6);
                }
                break;
            case 7: // Solar - heat spots
                for (let i = 0; i < 6; i++) {
                    const x = ((i * 160) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0xffaa00, 0.15);
                    this.bgClose.fillCircle(x, gY - 5, 15);
                }
                break;
            case 8: // Void Station - floor panels
                for (let i = 0; i < 15; i++) {
                    const x = ((i * 80) - scrollClose) % (W + 200) - 50;
                    this.bgClose.lineStyle(1, 0x4a5568, 0.4);
                    this.bgClose.strokeRect(x, gY - 12, 60, 12);
                    // Panel light
                    if (i % 3 === 0) {
                        this.bgClose.fillStyle(0x818cf8, this.ledState ? 0.4 : 0.1);
                        this.bgClose.fillRect(x + 25, gY - 8, 4, 4);
                    }
                }
                break;
            case 9: // Final Run - sparking ground
                for (let i = 0; i < 8; i++) {
                    const x = ((i * 140) - scrollClose) % (W + 200) - 50;
                    this.bgClose.fillStyle(0xff0044, Math.random() * 0.4);
                    this.bgClose.fillRect(x, gY - 4, 2, 4);
                }
                break;
        }

        // Floating theme particles (rendered as graphics for performance)
        const curTheme = getTheme();
        const particleCount = Math.min(curTheme.particleCount || 10, 20);
        for (let i = 0; i < particleCount; i++) {
            const seed = i * 137.5 + this.bgScrollX * 0.05;
            const px = ((Math.sin(seed) * 0.5 + 0.5) * W + i * 80 - scrollClose * 0.4) % W;
            const py = (Math.cos(seed * 0.7) * 0.5 + 0.5) * (gY - 40) + 20;
            this.bgClose.fillStyle(curTheme.particleColor, 0.3 + Math.sin(seed * 2) * 0.2);
            this.bgClose.fillCircle(px, py, 1.5);
        }
    }
}


// ============================================
// UI MANAGEMENT FUNCTIONS
// ============================================
function updateHUD() {
    const scoreEl = document.getElementById('score');
    const levelEl = document.getElementById('level');
    const hsEl = document.getElementById('highscore');
    if (scoreEl) scoreEl.textContent = score;
    if (levelEl) levelEl.textContent = level;
    if (hsEl) hsEl.textContent = highScore;
}

function showScreen(id) {
    document.querySelectorAll('.ui-screen').forEach(s => s.classList.remove('active'));
    if (id) document.getElementById(id).classList.add('active');
}

function showGameOver() {
    const isRecord = score > highScore;
    if (isRecord) { highScore = score; localStorage.setItem('astro-hs', highScore); }
    document.getElementById('final-score').textContent = score;
    document.getElementById('final-level').textContent = level;
    document.getElementById('final-highscore').textContent = highScore;
    document.getElementById('new-record').classList.toggle('d-none', !isRecord);
    showScreen('gameover-screen');
    pauseBGM();
}

function startGame() {
    initSFX();
    gameStarted = true;
    showScreen(null);
    ensureHUD();
    updateHUD();

    // Switch to GameScene
    if (game.scene.isActive('MenuScene')) {
        game.scene.stop('MenuScene');
    }
    if (game.scene.isActive('GameScene')) {
        game.scene.stop('GameScene');
    }
    game.scene.start('GameScene');
    playBGM();
}

function pauseGame() {
    if (isGameOver) return;
    isPaused = true;
    if (window.phaserScene) window.phaserScene.scene.pause();
    showScreen('pause-screen');
    pauseBGM();
}

function resumeGame() {
    isPaused = false;
    if (window.phaserScene) window.phaserScene.scene.resume();
    showScreen(null);
    playBGM();
}

function quitToMenu() {
    isPaused = false; isGameOver = true; gameStarted = false;
    if (game.scene.isActive('GameScene')) {
        game.scene.stop('GameScene');
    }
    if (!game.scene.isActive('MenuScene')) {
        game.scene.start('MenuScene');
    }
    showScreen('start-screen');
    hideHUD();
    pauseBGM();
    animateStartScreen();
}

function ensureHUD() {
    let hud = document.getElementById('game-hud');
    if (!hud) {
        hud = document.createElement('div');
        hud.id = 'game-hud';
        hud.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:15;display:flex;align-items:center;justify-content:space-between;padding:10px 16px;pointer-events:none;font-family:"Press Start 2P",monospace;';
        hud.innerHTML = `
            <div style="pointer-events:all;display:flex;gap:8px;align-items:center;">
                <div class="hud-box"><i class="fa-solid fa-road" style="color:#fbbf24;font-size:0.5rem"></i> <span id="score" style="color:#fff;font-size:0.6rem">0</span></div>
            </div>
            <div style="pointer-events:all;">
                <div class="hud-box hud-level"><i class="fa-solid fa-star" style="color:#0774FF;font-size:0.5rem"></i> LV <span id="level" style="font-size:0.6rem">1</span></div>
            </div>
            <div style="pointer-events:all;display:flex;gap:8px;align-items:center;">
                <div class="hud-box"><i class="fa-solid fa-trophy" style="color:#fbbf24;font-size:0.5rem"></i> <span id="highscore" style="font-size:0.6rem">${highScore}</span></div>
                <button id="pause-btn-hud" class="hud-pause" onclick="pauseGame()"><i class="fa-solid fa-pause"></i></button>
            </div>
        `;
        document.body.appendChild(hud);
    }
    hud.style.display = 'flex';
}

function hideHUD() {
    const hud = document.getElementById('game-hud');
    if (hud) hud.style.display = 'none';
}

// === MUSIC ===
function playBGM() {
    const b = document.getElementById('bgm');
    if (b) { b.volume = musicVol; b.play().catch(() => {}); }
}
function pauseBGM() {
    const b = document.getElementById('bgm');
    if (b) b.pause();
}

// === GSAP START SCREEN ANIMATION ===
function animateStartScreen() {
    const content = document.querySelector('.start-content');
    if (!content) return;
    gsap.set(content, { opacity: 1 });
    const tl = gsap.timeline();
    tl.from('.retro-badge', { opacity: 0, y: -15, duration: 0.4, ease: 'back.out(1.7)' })
      .from('.retro-title', { opacity: 0, scale: 0.7, duration: 0.5, ease: 'elastic.out(1, 0.6)' }, '-=0.15')
      .from('.retro-tagline', { opacity: 0, y: 10, duration: 0.3 }, '-=0.1')
      .from('#start-btn', { opacity: 0, y: 15, duration: 0.3, ease: 'power2.out' }, '-=0.05')
      .from('.retro-controls span', { opacity: 0, y: 8, stagger: 0.08, duration: 0.25 }, '-=0.1');
}

// === BUTTON HANDLERS ===
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);
document.getElementById('resume-btn').addEventListener('click', resumeGame);
document.getElementById('settings-btn').addEventListener('click', () => showScreen('settings-screen'));
document.getElementById('settings-back-btn').addEventListener('click', () => {
    showScreen(isPaused ? 'pause-screen' : null);
});
document.getElementById('quit-btn').addEventListener('click', quitToMenu);
document.getElementById('menu-btn').addEventListener('click', quitToMenu);

// Settings sliders
document.getElementById('volume-slider').addEventListener('input', e => {
    sfxVol = e.target.value / 100;
    document.getElementById('volume-val').textContent = e.target.value + '%';
});
document.getElementById('music-slider').addEventListener('input', e => {
    musicVol = e.target.value / 100;
    document.getElementById('music-val').textContent = e.target.value + '%';
    const b = document.getElementById('bgm');
    if (b) b.volume = musicVol;
});

// ESC key (global fallback)
document.addEventListener('keydown', e => {
    if (e.code === 'Escape') {
        if (isPaused && !isGameOver) resumeGame();
        else if (!isGameOver && !isPaused && gameStarted) pauseGame();
    }
});

// === INITIALIZE PHASER ===
config.scene = [BootScene, MenuScene, GameScene];
game = new Phaser.Game(config);

// Animate start screen on load
window.addEventListener('load', () => {
    setTimeout(animateStartScreen, 300);
});

console.log('%c🚀 ASTRO RUNNER Premium | Phaser 3.87 | 7G Studio', 'color:#0774FF;font-size:14px;font-weight:bold');


const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let score = 0;
let best = Number(localStorage.getItem("monkeyBest")) || 0;
let playerName = "";
let running = false;
let paused = false;
let branches = [];
let enemies = [];
let coconuts = [];
let particles = [];
let monkey;
let camera = 0;
let frame;
let level = 1;
let lives = 3;
let remaining = 180000;
let gameClock = 0;
let lastFrame = 0;
let nextMilestone = 15;
let message = "";
let messageUntil = 0;
let nextEnemy = 0;
let nextCoconut = 0;
let wind = 0;
let nextWind = 0;
let invincibleUntil = 0;
let audio;
let highestY = 530;

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");

bestText.textContent = best;

// BUTONLAR VE GOSTERGELER

let pauseBtn = document.getElementById("pauseBtn");

if (!pauseBtn) {
    pauseBtn = document.createElement("button");
    pauseBtn.id = "pauseBtn";
    canvas.parentElement.before(pauseBtn);
}

pauseBtn.textContent = "⏸ DURAKLAT";
pauseBtn.style.padding = "10px 20px";
pauseBtn.style.marginBottom = "10px";
pauseBtn.style.fontSize = "15px";
pauseBtn.classList.add("hidden");

let levelText = document.getElementById("levelText");

if (!levelText) {
    levelText = document.createElement("p");
    levelText.id = "levelText";
    pauseBtn.after(levelText);
}

// YARDIMCI FONKSIYONLAR

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function random(min, max) {
    return min + Math.random() * (max - min);
}

function showMessage(text, duration = 2000) {
    message = text;
    messageUntil = gameClock + duration;
}

// SES EFEKTLERI

function playSound(frequency, duration = 0.1) {
    try {
        if (!audio) {
            audio = new (
                window.AudioContext ||
                window.webkitAudioContext
            )();
        }

        const oscillator = audio.createOscillator();
        const gain = audio.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(
            0.06,
            audio.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audio.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audio.destination);

        oscillator.start();
        oscillator.stop(audio.currentTime + duration);

    } catch (error) {}
}

// OYUNU BASLAT

function startGame() {
    playerName = document
        .getElementById("playerName")
        .value.trim();

    if (!playerName) {
        alert("Lütfen oyuncu adını gir!");
        return;
    }

    cancelAnimationFrame(frame);

    score = 0;
    level = 1;
    lives = 3;
    remaining = 180000;
    gameClock = 0;
    nextMilestone = 15;

    message = "";
    messageUntil = 0;

    nextEnemy = 4500;
    nextCoconut = 7000;
    nextWind = 12000;

    wind = 0;
    invincibleUntil = 0;

    particles = [];
    enemies = [];
    coconuts = [];

    running = true;
    paused = false;

    resetMonkey();
    updateScore();

    document.getElementById("startScreen")
        .classList.add("hidden");

    document.getElementById("gameOver")
        .classList.add("hidden");

    document.getElementById("winScreen")
        .classList.add("hidden");

    pauseBtn.classList.remove("hidden");
    pauseBtn.textContent = "⏸ DURAKLAT";

    playSound(600);

    lastFrame = performance.now();
    frame = requestAnimationFrame(loop);
}

// BASLANGIC NOKTASI

function resetMonkey() {
    camera = 0;
    highestY = 530;

    enemies = [];
    coconuts = [];

    branches = [{
        x: 140,
        baseX: 140,
        y: 530,
        w: 120,
        type: "normal",
        banana: false,
        broken: false
    }];

    monkey = {
        x: 200,
        y: 510,
        vx: 0,
        vy: 0,
        grounded: true,
        platform: branches[0],
        landedAt: gameClock
    };

    for (let i = 0; i < 9; i++) {
        addBranchRow();
    }
}

// DAL OLUSTURMA

function createBranch(x, y, w, type) {
    branches.push({
        x: x,
        baseX: x,
        y: y,
        w: w,
        type: type,
        banana: true,
        broken: false,
        phase: random(0, Math.PI * 2)
    });
}

function randomBranchType() {
    const r = Math.random();

    if (r < 0.08) return "gold";
    if (r < 0.11) return "heart";
    if (r < 0.30) return "moving";
    if (r < 0.43) return "breaking";
    if (r < 0.58) return "vanishing";

    return "normal";
}

function addBranchRow() {
    highestY -= 90;

    const w = Math.max(55, 110 - level * 5);

    // Iki farkli yol

    if (Math.random() < 0.55) {
        createBranch(
            random(25, 175 - w),
            highestY,
            w,
            "normal"
        );

        createBranch(
            random(220, 375 - w),
            highestY,
            w,
            randomBranchType()
        );

    } else {
        createBranch(
            random(25, 375 - w),
            highestY,
            w,
            randomBranchType()
        );
    }
}

// ZIPLAMA

function jump(targetX) {
    if (!running || paused || !monkey.grounded) {
        return;
    }

    targetX = clamp(targetX, 15, 385);

    monkey.vy = -12;
    monkey.vx = (targetX - monkey.x) / 43;
    monkey.grounded = false;

    playSound(350, 0.12);
}

// SKOR VE REKOR

function updateScore() {
    scoreText.textContent = score;

    if (score > best) {
        best = score;
        localStorage.setItem("monkeyBest", best);
    }

    bestText.textContent = best;

    levelText.textContent =
        "⚡ Seviye: " + level +
        " | " + "❤️".repeat(lives);
}

// KONFETI

function createConfetti() {
    for (let i = 0; i < 50; i++) {
        particles.push({
            x: 200,
            y: 120,
            vx: random(-6, 6),
            vy: random(-9, -2),
            life: 100,
            color: [
                "#ffdf40",
                "#ff6384",
                "#6cff80",
                "#ffffff",
                "#42c5ff"
            ][Math.floor(Math.random() * 5)]
        });
    }
}

// MUZ TOPLAMA

function collectBanana(amount) {
    score += amount;

    playSound(amount === 5 ? 1000 : 750);

    if (amount === 5) {
        showMessage("🌟 Altın muz! +5");
    }

    if (score >= nextMilestone) {
        while (score >= nextMilestone) {
            level++;
            nextMilestone += 15;
        }

        showMessage(
            "Tebrikler Monkecan " + playerName + "!",
            2500
        );

        createConfetti();
        playSound(1200, 0.3);
    }

    updateScore();
}

// CAN KAYBETME

function loseLife() {
    lives--;

    playSound(150, 0.3);
    updateScore();

    if (lives <= 0) {
        endGame("Can hakların bitti!");
        return;
    }

    resetMonkey();

    invincibleUntil = gameClock + 2500;

    showMessage("Bir can kaybettin!");
}

// MUZ KAYBETME

function loseBananas(amount, text) {
    if (gameClock < invincibleUntil) return;

    score = Math.max(0, score - amount);

    invincibleUntil = gameClock + 1800;

    showMessage(text);
    playSound(180);
    updateScore();
}

// DURAKLATMA

function togglePause() {
    if (!running) return;

    paused = !paused;

    pauseBtn.textContent = paused
        ? "▶ DEVAM ET"
        : "⏸ DURAKLAT";

    if (paused) {
        cancelAnimationFrame(frame);
        draw();
    } else {
        lastFrame = performance.now();
        frame = requestAnimationFrame(loop);
    }
}

pauseBtn.addEventListener("click", togglePause);

// ARI VE PAPAGAN

function spawnEnemy() {
    const left = Math.random() < 0.5;
    const type = Math.random() < 0.6
        ? "bee"
        : "parrot";

    enemies.push({
        x: left ? -40 : 440,
        y: clamp(monkey.y + camera - 90, 120, 470),
        vx: (left ? 1 : -1) *
            (2.2 + Math.min(level * 0.25, 3)),
        type: type
    });
}

// HINDISTAN CEVIZI

function spawnCoconut() {
    coconuts.push({
        x: random(35, 365),
        y: -35,
        speed: random(2.5, 4) +
            Math.min(level * 0.15, 2)
    });
}

// OYUN MEKANIKLERI

function update(dt) {
    if (!running || paused) return;

    gameClock += dt;
    remaining -= dt;

    if (remaining <= 0) {
        remaining = 0;
        endGame("Süre doldu!");
        return;
    }

    const step = Math.min(dt / 16.67, 2);

    // RUZGAR

    if (gameClock >= nextWind) {
        wind = Math.random() < 0.5
            ? -0.035
            : 0.035;

        nextWind = gameClock + 10000;

        showMessage(
            wind > 0
                ? "🌪️ Sağa doğru rüzgâr!"
                : "🌪️ Sola doğru rüzgâr!"
        );
    }

    if (nextWind - gameClock < 6000) {
        wind = 0;
    }

    // HAREKETLI DALLAR

    for (const b of branches) {
        if (b.type === "moving" && !b.broken) {
            const oldX = b.x;

            b.x = clamp(
                b.baseX +
                Math.sin(
                    gameClock / 600 *
                    (1 + level * 0.08) + b.phase
                ) * 35,
                15,
                385 - b.w
            );

            if (
                monkey.grounded &&
                monkey.platform === b
            ) {
                monkey.x += b.x - oldX;
            }
        }
    }

    // KIRILAN DALLAR

    if (
        monkey.grounded &&
        monkey.platform.type === "breaking" &&
        gameClock - monkey.landedAt >= 2000
    ) {
        monkey.platform.broken = true;
        monkey.grounded = false;
        monkey.vy = 0;
        monkey.vx = 0;

        showMessage("🪵 Dal kırıldı!");
    }

    // ZIPLAMA FIZIGI

    if (!monkey.grounded) {
        const oldY = monkey.y;

        monkey.vy += 0.45 * step;
        monkey.vx += wind * step;

        monkey.y += monkey.vy * step;
        monkey.x += monkey.vx * step;

        if (monkey.vy > 0) {
            const ordered = [...branches]
                .sort((a, b) => a.y - b.y);

            for (const b of ordered) {
                if (b.broken) continue;

                if (
                    oldY + 20 <= b.y &&
                    monkey.y + 20 >= b.y &&
                    monkey.x >= b.x &&
                    monkey.x <= b.x + b.w
                ) {
                    monkey.y = b.y - 20;
                    monkey.vy = 0;
                    monkey.vx = 0;
                    monkey.grounded = true;
                    monkey.platform = b;
                    monkey.landedAt = gameClock;

                    if (b.banana) {
                        if (b.type === "vanishing") {
                            if (bananaVisible(b)) {
                                b.banana = false;
                                collectBanana(1);
                            }
                        } else {
                            b.banana = false;

                            if (b.type === "gold") {
                                collectBanana(5);

                            } else if (b.type === "heart") {
                                lives = Math.min(5, lives + 1);

                                showMessage("❤️ Ekstra can!");
                                updateScore();

                            } else {
                                collectBanana(1);
                            }
                        }
                    }

                    break;
                }
            }
        }
    }

    // KAMERA

    if (monkey.y + camera < 280) {
        camera = 280 - monkey.y;
    }

    while (highestY + camera > -100) {
        addBranchRow();
    }

    branches = branches.filter(
        b => b.y + camera < 750
    );

    // DUSME KONTROLU

    if (
        monkey.y + camera > 650 ||
        monkey.x < -30 ||
        monkey.x > 430
    ) {
        loseLife();
        return;
    }

    // YENI ENGELLER

    if (gameClock >= nextEnemy) {
        spawnEnemy();

        nextEnemy = gameClock +
            Math.max(2200, 6500 - level * 300);
    }

    if (gameClock >= nextCoconut) {
        spawnCoconut();

        nextCoconut = gameClock +
            Math.max(2500, 8000 - level * 350);
    }

    const mx = monkey.x;
    const my = monkey.y + camera;

    // ARI VE PAPAGAN CARPISMALARI

    for (const e of enemies) {
        e.x += e.vx * step;

        if (
            Math.abs(e.x - mx) < 26 &&
            Math.abs(e.y - my) < 28 &&
            gameClock >= invincibleUntil
        ) {
            if (e.type === "bee") {
                loseBananas(2, "🐝 Arı! -2 muz");
            } else {
                loseBananas(3, "🦜 Papağan! -3 muz");
            }

            e.hit = true;
        }
    }

    enemies = enemies.filter(
        e => !e.hit && e.x > -60 && e.x < 460
    );

    // HINDISTAN CEVIZI CARPISMASI

    for (const c of coconuts) {
        c.y += c.speed * step;

        if (
            Math.abs(c.x - mx) < 24 &&
            Math.abs(c.y - my) < 28 &&
            gameClock >= invincibleUntil
        ) {
            loseLife();
            return;
        }
    }

    coconuts = coconuts.filter(c => c.y < 650);

    // KONFETI

    for (const p of particles) {
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vy += 0.15 * step;
        p.life -= step;
    }

    particles = particles.filter(p => p.life > 0);
}

// KAYBOLAN MUZ

function bananaVisible(b) {
    return Math.sin(
        gameClock / 450 + b.phase
    ) > -0.2;
}

// OYUNU CIZ

function draw() {
    const sky = ctx.createLinearGradient(
    0, 0, 0, 600
);

sky.addColorStop(0, "#65c9f5");
sky.addColorStop(0.45, "#b5efb0");
sky.addColorStop(1, "#164b2c");

ctx.fillStyle = sky;
ctx.fillRect(0, 0, 400, 600);

const forestTime = performance.now() / 1000;

// PARLAYAN GUNES

const sunlight = ctx.createRadialGradient(
    320, 105, 10,
    320, 105, 110
);

sunlight.addColorStop(0, "#fff9b0");
sunlight.addColorStop(0.4, "#ffe78588");
sunlight.addColorStop(1, "#ffe78500");

ctx.fillStyle = sunlight;
ctx.fillRect(0, 0, 400, 600);

ctx.fillStyle = "#fff3a0";
ctx.beginPath();
ctx.arc(320, 105, 40, 0, Math.PI * 2);
ctx.fill();

// HAREKETLI BULUTLAR

ctx.save();
ctx.globalAlpha = 0.65;
ctx.fillStyle = "#ffffff";

for (let i = 0; i < 4; i++) {
    const x = ((forestTime * 9 + i * 145) % 540) - 70;
    const y = 45 + i * 35;

    ctx.beginPath();
    ctx.ellipse(x, y, 35, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 25, y - 10, 28, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 50, y, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
}

ctx.restore();
    // HAREKETLI ORMAN

    for (let i = 0; i < 7; i++) {
        const x = i * 70;
        const sway = Math.sin(forestTime * 1.5 + i) * 8;

        ctx.save();
        ctx.translate(x + 12, 600);
        ctx.rotate(sway * 0.003);

        ctx.fillStyle = "#286b43";
        ctx.fillRect(-12, -500, 25, 500);

        ctx.strokeStyle = "#286b43";
        ctx.lineWidth = 10;

        ctx.beginPath();
        ctx.moveTo(0, -320);
        ctx.lineTo(-45, -400);
        ctx.moveTo(0, -380);
        ctx.lineTo(45, -460);
        ctx.stroke();

        for (let j = 0; j < 5; j++) {
            ctx.fillStyle = j % 2 === 0
                ? "#37945b"
                : "#49ad65";

            ctx.beginPath();
            ctx.arc(
                Math.sin(j * 2) * 35,
                -480 + j * 18,
                45, 0, Math.PI * 2
            );
            ctx.fill();
        }

        ctx.restore();
    }

    // AGAC GOVDELERI

    ctx.fillStyle = "#654321";
    ctx.fillRect(0, 0, 18, 600);
    ctx.fillRect(382, 0, 18, 600);

    // DALLAR VE MUZLAR

    for (const b of branches) {
        if (b.broken) continue;

        const y = b.y + camera;

        if (y < -50 || y > 650) continue;

        const colors = {
            normal: "#79502c",
            moving: "#38bdf8",
            breaking: "#ef4444",
            vanishing: "#a855f7",
            gold: "#eab308",
            heart: "#ec4899"
        };

        ctx.fillStyle = colors[b.type] || "#79502c";

        ctx.beginPath();
        ctx.roundRect(b.x, y, b.w, 13, 6);
        ctx.fill();

        ctx.fillStyle = "#ffffff33";
        ctx.fillRect(b.x + 5, y + 2, b.w - 10, 3);

        ctx.fillStyle = "#65a30d";

        ctx.beginPath();
        ctx.ellipse(
            b.x + 5, y - 3,
            10, 5, -0.5,
            0, Math.PI * 2
        );
        ctx.fill();

        if (b.banana) {
            if (
                b.type === "vanishing" &&
                !bananaVisible(b)
            ) continue;

            ctx.font = "27px Arial";
            ctx.textAlign = "center";

            const symbol =
                b.type === "gold" ? "🌟" :
                b.type === "heart" ? "❤️" :
                "🍌";

            ctx.fillText(
                symbol,
                b.x + b.w / 2,
                y - 13
            );
        }
    }

    // ARILAR VE PAPAGANLAR

    for (const e of enemies) {
        ctx.font = "32px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            e.type === "bee" ? "🐝" : "🦜",
            e.x,
            e.y + 10
        );
    }

    // HINDISTAN CEVIZLERI

    for (const c of coconuts) {
        ctx.font = "30px Arial";
        ctx.textAlign = "center";

        ctx.fillText("🥥", c.x, c.y + 10);
    }

    

        // MAYMUN

    if (monkey) {
        ctx.save();

        if (gameClock < invincibleUntil) {
            ctx.globalAlpha =
                Math.floor(gameClock / 100) % 2
                    ? 0.4
                    : 1;
        }

        ctx.font = "42px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            "🐒",
            monkey.x,
            monkey.y + camera + 18
        );

        const outfit = costumes.find(
            c => c.id === selectedCostume
        );

        if (outfit && outfit.id !== "normal") {
            const x = monkey.x;
            const y = monkey.y + camera;

            ctx.fillStyle = outfit.colors[0];
            ctx.fillRect(x - 12, y + 3, 24, 15);

            ctx.fillStyle = outfit.colors[1];
            ctx.fillRect(x - 4, y + 3, 8, 15);

            ctx.fillStyle = outfit.colors[0];
            ctx.fillRect(x - 17, y + 3, 5, 8);
            ctx.fillRect(x + 12, y + 3, 5, 8);
        }

        const accessories = {
            ninja: "🥷",
            pirate: "🏴‍☠️",
            astronaut: "🪖",
            king: "👑"
        };

        if (accessories[selectedCostume]) {
            ctx.font = "24px Arial";
            ctx.textAlign = "center";

            ctx.fillText(
                accessories[selectedCostume],
                monkey.x,
                monkey.y + camera - 15
            );
        }

        ctx.restore();
    }

    // UCUSAN YAPRAKLAR

    ctx.save();

    for (let i = 0; i < 15; i++) {
        const leafX =
            ((i * 83 + forestTime * 22) % 440) - 20;

        const leafY =
            ((i * 57 + forestTime * 14) % 640) - 20
            + Math.sin(forestTime * 2 + i) * 15;

        ctx.save();

        ctx.translate(leafX, leafY);
        ctx.rotate(forestTime * 0.8 + i);

        ctx.globalAlpha = 0.7;

        ctx.fillStyle = i % 2 === 0
            ? "#84cc16"
            : "#22c55e";

        ctx.beginPath();
        ctx.ellipse(
            0, 0, 9, 4, 0, 0, Math.PI * 2
        );
        ctx.fill();

        ctx.strokeStyle = "#365314";
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();

        ctx.restore();
    }

    ctx.restore();

   
    // KONFETI

    for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 6, 6);
    }

    // SURE

    const timeLeft = Math.max(
        0,
        Math.ceil(remaining / 1000)
    );

    const minutes = String(
        Math.floor(timeLeft / 60)
    ).padStart(2, "0");

    const seconds = String(
        timeLeft % 60
    ).padStart(2, "0");

    ctx.fillStyle = "#103e29";
    ctx.beginPath();
    ctx.roundRect(110, 10, 180, 42, 12);
    ctx.fill();

    ctx.fillStyle =
        timeLeft <= 15 ? "#ff5555" : "#ffdf40";

    ctx.font = "bold 23px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "⏱ " + minutes + ":" + seconds,
        200,
        39
    );

    // SURE CUBUGU

    ctx.fillStyle = "#103e29";
    ctx.fillRect(20, 60, 360, 8);

    ctx.fillStyle =
        timeLeft <= 15 ? "#ff5555" : "#ffdf40";

    ctx.fillRect(
        20,
        60,
        360 * remaining / 180000,
        8
    );

    // SONRAKI HEDEF

    ctx.fillStyle = "white";
    ctx.font = "bold 14px Arial";

    ctx.fillText(
        "Sonraki hedef: " + nextMilestone + " 🍌",
        200,
        85
    );

    // TEBRIK MESAJLARI

    if (gameClock < messageUntil) {
        ctx.fillStyle = "#103e29";

        ctx.beginPath();
        ctx.roundRect(10, 100, 380, 65, 15);
        ctx.fill();

        ctx.strokeStyle = "#ffdf40";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#ffdf40";
        ctx.font = "bold 19px Arial";

        ctx.fillText(message, 200, 127, 355);

        ctx.fillStyle = "white";
        ctx.font = "15px Arial";

        ctx.fillText(
            "🍌 " + score + " | Seviye " + level,
            200,
            152
        );
    }

    // DURAKLATMA EKRANI

    if (paused) {
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(0, 0, 400, 600);

        ctx.fillStyle = "#ffdf40";
        ctx.font = "bold 30px Arial";

        ctx.fillText(
            "⏸ DURAKLATILDI",
            200,
            280
        );

        ctx.fillStyle = "white";
        ctx.font = "17px Arial";

        ctx.fillText(
            "Devam etmek için butona bas.",
            200,
            320
        );
    }
}

// OYUN DONGUSU

function loop(now) {
    if (!running || paused) return;

    const dt = Math.max(0, now - lastFrame);

    lastFrame = now;

    update(dt);
    draw();

    if (running && !paused) {
        frame = requestAnimationFrame(loop);
    }
}

// OYUN SONU

function endGame(reason) {
        saveOnlineScore();
        bananaWallet += score;

    localStorage.setItem("bananaWallet", bananaWallet);
    savePlayerData();

    walletText.textContent = "🍌 Cüzdan: " + bananaWallet;
    running = false;
    paused = false;

    cancelAnimationFrame(frame);

    pauseBtn.classList.add("hidden");

    const winScreen =
        document.getElementById("winScreen");

    document.getElementById("congratsText")
        .textContent =
        "Tebrikler Monkecan " + playerName + "!";

    const paragraphs =
        winScreen.querySelectorAll("p");

    paragraphs[0].textContent =
        "🍌 Topladığın muz: " + score +
        " | Seviye: " + level;

    paragraphs[1].textContent =
        "🏆 Rekor: " + best + " | " + reason;

    document.getElementById("startScreen")
        .classList.add("hidden");

    document.getElementById("gameOver")
        .classList.add("hidden");

    winScreen.classList.remove("hidden");
}

// FARE VE TELEFON KONTROLU

canvas.addEventListener("pointerdown", function(e) {
    if (!running || paused) return;

    const rect = canvas.getBoundingClientRect();

    const targetX =
        (e.clientX - rect.left) *
        canvas.width / rect.width;

    jump(targetX);
});

// KLAVYE KONTROLU

document.addEventListener("keydown", function(e) {
    if (
        e.code === "Escape" ||
        e.code === "KeyP"
    ) {
        if (!e.repeat) togglePause();
        return;
    }

    if (!running || paused) return;

    if (e.code === "Space") {
        e.preventDefault();
        jump(monkey.x);
    }

    if (e.code === "ArrowLeft") {
        e.preventDefault();
        jump(monkey.x - 110);
    }

    if (e.code === "ArrowRight") {
        e.preventDefault();
        jump(monkey.x + 110);
    }
});

// BASLATMA BUTONLARI

document.getElementById("startBtn")
    .addEventListener("click", startGame);

document.getElementById("restartBtn")
    .addEventListener("click", startGame);

document.getElementById("playAgainBtn")
    .addEventListener("click", startGame);
// KOSTUM MAGAZASI

const costumes = [
    { id: "normal", name: "Klasik Maymun", price: 0, colors: ["#88512d", "#88512d"] },
    { id: "bjk", name: "Beşiktaş", price: 150, colors: ["#000000", "#ffffff"] },
    { id: "gs", name: "Galatasaray", price: 150, colors: ["#a90432", "#ffb900"] },
    { id: "fb", name: "Fenerbahçe", price: 150, colors: ["#14234c", "#ffdf00"] },
    { id: "ts", name: "Trabzonspor", price: 150, colors: ["#800020", "#42b9e8"] },
    { id: "ninja", name: "Ninja", price: 300, colors: ["#222222", "#ff0000"] },
    { id: "pirate", name: "Korsan", price: 400, colors: ["#663300", "#ffffff"] },
    { id: "astronaut", name: "Astronot", price: 500, colors: ["#ffffff", "#aaaaaa"] },
    { id: "king", name: "Kral", price: 750, colors: ["#800080", "#ffd700"] }
];

let bananaWallet = 0;
let ownedCostumes = ["normal"];
let selectedCostume = "normal";
// MAGAZA ARAYUZU

const shopBtn = document.createElement("button");
shopBtn.textContent = "🛒 Kostüm Mağazası";
shopBtn.style.margin = "8px";
shopBtn.style.padding = "10px";

const walletText = document.createElement("p");
walletText.textContent = "🍌 Cüzdan: 0";

const shopPanel = document.createElement("div");

shopPanel.style.cssText = `
    display: none;
    position: fixed;
    inset: 0;
    background: #092e20;
    color: white;
    z-index: 9999;
    padding: 20px;
    overflow-y: auto;
    text-align: center;
`;

document.body.appendChild(shopPanel);

const startScreen = document.getElementById("startScreen");

startScreen.appendChild(walletText);
startScreen.appendChild(shopBtn);

function openShop() {
    shopPanel.style.display = "block";
    renderShop();
}

function renderShop() {
    shopPanel.innerHTML = `
        <h2>🛒 Kostüm Mağazası</h2>
        <h3>🍌 Bakiyen: ${bananaWallet}</h3>
        <button id="closeShop">❌ Kapat</button>
        <div id="costumeList"></div>
    `;

    document.getElementById("closeShop").onclick = () => {
        shopPanel.style.display = "none";
    };

    const list = document.getElementById("costumeList");
    list.style.cssText = `
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    max-width: 650px;
    margin: 15px auto;
`;

    costumes.forEach(costume => {
        const item = document.createElement("div");

        item.style.cssText = `
            background: #176b39;
            border-radius: 15px;
            padding: 15px;
            margin: 12px auto;
            max-width: 300px;
        `;

        const owned = ownedCostumes.includes(costume.id);

        item.innerHTML = `
            <div style="position:relative;width:100px;height:100px;margin:auto;">

    <div style="font-size:75px;line-height:100px;">
        🐒
    </div>

    ${costume.id !== "normal" ? `
    <div style="
        position:absolute;
        top:51px;
        left:29px;
        width:42px;
        height:32px;
        clip-path:polygon(
            20% 0%,80% 0%,100% 25%,
            85% 45%,80% 35%,80% 100%,
            20% 100%,20% 35%,15% 45%,0% 25%
        );
        background:repeating-linear-gradient(
            90deg,
            ${costume.colors[0]} 0px,
            ${costume.colors[0]} 8px,
            ${costume.colors[1]} 8px,
            ${costume.colors[1]} 16px
        );
    "></div>
    ` : ""}

</div>
            <div style="
                width:45px;
                height:30px;
                margin:auto;
                border-radius:5px;
                background:linear-gradient(
                    90deg,
                    ${costume.colors[0]} 50%,
                    ${costume.colors[1]} 50%
                );
            "></div>

            <div style="font-size:35px;">
    ${({
        ninja: "🥷",
        pirate: "🏴‍☠️",
        astronaut: "🚀",
        king: "👑",
        bjk: "⚫⚪",
        gs: "🔴🟡",
        fb: "🟡🔵",
        ts: "🔴🔵"
    })[costume.id] || ""}
</div>
            <h3>${costume.name}</h3>
            <p>${owned ? "Sahipsin" : "🍌 " + costume.price}</p>
        `;

        const btn = document.createElement("button");

        btn.textContent =
            selectedCostume === costume.id
                ? "✅ Kullanılıyor"
                : owned
                    ? "Kuşan"
                    : "Satın Al";

        btn.disabled = selectedCostume === costume.id;

        btn.onclick = () => {
            if (!owned) {
                if (bananaWallet < costume.price) {
                    alert("Yeterli muzun yok!");
                    return;
                }

                bananaWallet -= costume.price;
                ownedCostumes.push(costume.id);
            }

            selectedCostume = costume.id;
            localStorage.setItem("bananaWallet", bananaWallet);
            savePlayerData();
localStorage.setItem("ownedCostumes", JSON.stringify(ownedCostumes));
localStorage.setItem("selectedCostume", selectedCostume);

            walletText.textContent =
                "🍌 Cüzdan: " + bananaWallet;

            renderShop();
        };

        item.appendChild(btn);
        list.appendChild(item);
    });
}

shopBtn.onclick = openShop;
// KAYITLI MUZ BAKIYESI

bananaWallet = Number(localStorage.getItem("bananaWallet")) || 0;

walletText.textContent = "🍌 Cüzdan: " + bananaWallet;
// KOSTUMLERI GERI YUKLE

ownedCostumes = JSON.parse(
    localStorage.getItem("ownedCostumes") || '["normal"]'
);

selectedCostume =
    localStorage.getItem("selectedCostume") || "normal";
    // FIREBASE BAGLANTISI

let onlineUser = null;

async function connectFirebase() {
    try {
        const result = await window.firebaseLogin;
        onlineUser = result.user;
        await loadPlayerData();

        console.log("Firebase bağlantısı başarılı!");
    } catch (error) {
        console.error("Firebase bağlantı hatası:", error);
    }
}

if (window.firebaseLogin) {
    connectFirebase();
} else {
    window.addEventListener(
        "firebaseReady",
        connectFirebase,
        { once: true }
    );
}
// ONLINE SKOR TABLOSU

const leaderboardBtn = document.createElement("button");
leaderboardBtn.textContent = "🏆 Liderlik Tablosu";
leaderboardBtn.style.margin = "8px";
leaderboardBtn.style.padding = "10px";

startScreen.appendChild(leaderboardBtn);

const leaderboardPanel = document.createElement("div");

leaderboardPanel.style.cssText = `
    display: none;
    position: fixed;
    inset: 0;
    background: #092e20;
    color: white;
    z-index: 9999;
    padding: 20px;
    overflow-y: auto;
    text-align: center;
`;

document.body.appendChild(leaderboardPanel);

async function openLeaderboard() {
    leaderboardPanel.style.display = "block";

    leaderboardPanel.innerHTML = `
        <h2>🏆 Liderlik Tablosu</h2>
        <button id="closeLeaderboard">❌ Kapat</button>
        <div id="rankingList">Yükleniyor...</div>
    `;

    document.getElementById("closeLeaderboard").onclick = () => {
        leaderboardPanel.style.display = "none";
    };

    const list = document.getElementById("rankingList");

    try {
        if (!onlineUser) {
            list.textContent = "Firebase bağlantısı bekleniyor.";
            return;
        }

        const { collection, query, orderBy, limit, getDocs }
            = window.firebaseTools;

        const q = query(
            collection(window.firebaseDB, "leaderboard"),
            orderBy("score", "desc"),
            limit(50)
        );

        const snapshot = await getDocs(q);

        list.textContent = "";

        let rank = 1;

        snapshot.forEach(record => {
            const data = record.data();
            const row = document.createElement("div");

            row.style.cssText = `
                background: #176b39;
                padding: 15px;
                margin: 10px auto;
                border-radius: 12px;
                max-width: 400px;
            `;

            const medal =
                rank === 1 ? "🥇" :
                rank === 2 ? "🥈" :
                rank === 3 ? "🥉" :
                rank + ".";

            row.textContent =
                medal + " " + data.name +
                " | 🍌 " + data.score;

            list.appendChild(row);
            rank++;
        });

        if (snapshot.empty) {
            list.textContent = "Henüz kayıtlı skor yok.";
        }

    } catch (error) {
        list.textContent = "Skor tablosu yüklenemedi.";
        console.error(error);
    }
}

leaderboardBtn.onclick = openLeaderboard;
// ONLINE SKOR KAYDETME
async function saveOnlineScore() {
    const finalScore = score;
    const finalName = playerName.trim().slice(0, 24);

    try {
        if (!onlineUser && window.firebaseLogin) {
            onlineUser = (await window.firebaseLogin).user;
        }

        if (!onlineUser || !finalName) return;

        const { doc, runTransaction } = window.firebaseTools;

        const ref = doc(
            window.firebaseDB,
            "leaderboard",
            onlineUser.uid
        );

        await runTransaction(window.firebaseDB, async transaction => {
            const old = await transaction.get(ref);

            const oldScore = old.exists()
                ? old.data().score
                : 0;

            transaction.set(ref, {
                name: finalName,
                score: Math.max(finalScore, oldScore)
            });
        });

        console.log("Skor başarıyla kaydedildi!");

    } catch (error) {
        console.error("Skor kayıt hatası:", error);
    }
}

// OYUN SONU MAGAZA VE LIDERLIK TABLOSU

const resultScreen = document.getElementById("winScreen");

const resultShopBtn = document.createElement("button");
resultShopBtn.textContent = "🛒 Kostüm Mağazası";
resultShopBtn.style.margin = "8px";
resultShopBtn.onclick = openShop;

const resultRankBtn = document.createElement("button");
resultRankBtn.textContent = "🏆 Liderlik Tablosu";
resultRankBtn.style.margin = "8px";
resultRankBtn.onclick = openLeaderboard;

resultScreen.appendChild(resultShopBtn);
resultScreen.appendChild(resultRankBtn);
// OYUNCU VERILERINI FIREBASE'E KAYDET

async function savePlayerData() {
    try {
        if (!onlineUser) return;

        const { doc, setDoc } = window.firebaseTools;

        await setDoc(
            doc(window.firebaseDB, "players", onlineUser.uid),
            {
                bananas: bananaWallet,
                costumes: ownedCostumes,
                selected: selectedCostume
            },
            { merge: true }
        );

        console.log("Oyuncu verileri kaydedildi!");

    } catch (error) {
        console.error("Kayıt hatası:", error);
    }
}

// OYUNCU VERILERINI GERI YUKLE

async function loadPlayerData() {
    try {
        if (!onlineUser) return;

        const { doc, getDoc } = window.firebaseTools;

        const ref = doc(
            window.firebaseDB,
            "players",
            onlineUser.uid
        );

        const snapshot = await getDoc(ref);

        if (snapshot.exists()) {
            const data = snapshot.data();

            bananaWallet = data.bananas ?? 0;
            ownedCostumes = data.costumes ?? ["normal"];
            selectedCostume = data.selected ?? "normal";

            localStorage.setItem("bananaWallet", bananaWallet);
            localStorage.setItem("ownedCostumes", JSON.stringify(ownedCostumes));
            localStorage.setItem("selectedCostume", selectedCostume);

            walletText.textContent = "🍌 Cüzdan: " + bananaWallet;
        }

        console.log("Oyuncu verileri yüklendi!");

    } catch (error) {
        console.error("Veri yükleme hatası:", error);
    }
}
    const fullBtn = document.createElement("button");
fullBtn.textContent = "⛶ Tam Ekran";

startScreen.appendChild(fullBtn);

fullBtn.onclick = async function () {
    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen();
        } else if (document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
        } else {
            alert("Oyunu ana ekrana ekleyerek aç.");
        }
    } catch {
        alert("Tam ekran desteklenmiyor.");
    }
};
let musicContext;
let musicTimer;
let musicPlaying = false;

const melody = [
    523, 659, 784, 659,
    587, 698, 880, 698,
    659, 784, 1047, 784,
    587, 698, 784, 523
];

let musicNote = 0;

function playMusicNote() {
    const osc = musicContext.createOscillator();
    const gain = musicContext.createGain();

    osc.type = "sine";
    osc.frequency.value = melody[musicNote];

    osc.connect(gain);
    gain.connect(musicContext.destination);

    gain.gain.setValueAtTime(
        0.06, musicContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001, musicContext.currentTime + 0.25
    );

    osc.start();
    osc.stop(musicContext.currentTime + 0.25);

    musicNote = (musicNote + 1) % melody.length;
}

async function startMusic() {
    if (musicPlaying) return;

    musicContext = musicContext ||
        new (window.AudioContext ||
        window.webkitAudioContext)();

    await musicContext.resume();

    musicPlaying = true;
    musicTimer = setInterval(playMusicNote, 300);
}

function stopMusic() {
    clearInterval(musicTimer);
    musicPlaying = false;
}
const musicBtn = document.createElement("button");

musicBtn.textContent = "🔇 Müzik Kapalı";

startScreen.appendChild(musicBtn);

musicBtn.onclick = async function () {
    if (musicPlaying) {
        stopMusic();
        musicBtn.textContent = "🔇 Müzik Kapalı";
    } else {
        await startMusic();
        musicBtn.textContent = "🔊 Müzik Açık";
    }
};
const accountPanel = document.createElement("div");

accountPanel.style.cssText = `
    padding: 12px;
    background: #ffffff22;
    border-radius: 15px;
    margin: 10px;
`;

accountPanel.innerHTML = `
    <h3>🐒 Oyuncu Hesabı</h3>

    <input id="accountEmail"
        type="email"
        placeholder="E-posta"
        autocomplete="email">

    <input id="accountPassword"
        type="password"
        placeholder="Şifre">

    <button id="registerBtn">Kayıt Ol</button>

    <button id="loginBtn">Giriş Yap</button>

    <button id="logoutBtn">Çıkış Yap</button>

    <p id="accountStatus"></p>
`;
accountPanel.style.cssText = `
    display: none;
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: #103d29;
    padding: 20px;
    overflow-y: auto;
    box-sizing: border-box;
`;

document.body.appendChild(accountPanel);

const accountBtn = document.createElement("button");
accountBtn.textContent = "👤 Hesabım";
startScreen.appendChild(accountBtn);

accountBtn.onclick = () => {
    accountPanel.style.display = "block";
};

const closeAccountBtn = document.createElement("button");
closeAccountBtn.textContent = "❌ Kapat";
accountPanel.appendChild(closeAccountBtn);

closeAccountBtn.onclick = () => {
    accountPanel.style.display = "none";
};
document.getElementById("registerBtn").onclick = async function () {
    const email = document.getElementById("accountEmail").value.trim();
    const password = document.getElementById("accountPassword").value;
    const status = document.getElementById("accountStatus");

    if (!email || password.length < 8) {
        status.textContent = "E-posta ve en az 8 karakterli şifre gir.";
        return;
    }

    try {
        await window.firebaseLogin;

        const auth = window.firebaseAuth;
        const tools = window.firebaseAuthTools;

        if (auth.currentUser && auth.currentUser.isAnonymous) {
            const credential = tools.EmailAuthProvider.credential(
                email, password
            );

            await tools.linkWithCredential(
                auth.currentUser, credential
            );
        } else {
            status.textContent = "Zaten bir hesabın var.";
            return;
        }

        onlineUser = auth.currentUser;
        status.textContent = "Hesabın başarıyla oluşturuldu!";

        document.getElementById("accountPassword").value = "";

    } catch (error) {
        status.textContent = "Kayıt başarısız: " + error.code;
    }
};
document.getElementById("loginBtn").onclick = async function () {
    const email = document.getElementById("accountEmail").value.trim();
    const password = document.getElementById("accountPassword").value;
    const status = document.getElementById("accountStatus");

    try {
        await window.firebaseLogin;

        const result = await window.firebaseAuthTools
            .signInWithEmailAndPassword(
                window.firebaseAuth,
                email,
                password
            );

        onlineUser = result.user;

        bananaWallet = 0;
        ownedCostumes = ["normal"];
        selectedCostume = "normal";

        window.firebaseLogin = Promise.resolve(result);

        await loadPlayerData();

        walletText.textContent = "🍌 Muz: " + bananaWallet;

        status.textContent = "Giriş başarılı!";

        document.getElementById("accountPassword").value = "";

    } catch (error) {
        status.textContent = "Giriş başarısız: " + error.code;
    }
};
document.getElementById("logoutBtn").onclick = async function () {
    const status = document.getElementById("accountStatus");

    try {
        await window.firebaseAuthTools.signOut(
            window.firebaseAuth
        );

        onlineUser = null;
        bananaWallet = 0;
        ownedCostumes = ["normal"];
        selectedCostume = "normal";

        localStorage.removeItem("bananaWallet");
        localStorage.removeItem("ownedCostumes");
        localStorage.removeItem("selectedCostume");

        location.reload();

    } catch (error) {
        status.textContent = "Çıkış yapılamadı: " + error.code;
    }
};
function updateAccountUI(user) {
    const loggedIn = user && !user.isAnonymous;

    document.getElementById("accountEmail").hidden = loggedIn;
    document.getElementById("accountPassword").hidden = loggedIn;
    document.getElementById("registerBtn").hidden = loggedIn;
    document.getElementById("loginBtn").hidden = loggedIn;
    document.getElementById("logoutBtn").hidden = !loggedIn;

    document.getElementById("accountStatus").textContent =
        loggedIn
        ? "🟢 Hesap: " + user.email
        : "🟡 Misafir oyuncu";
}

function watchAccount() {
    window.firebaseAuthTools.onAuthStateChanged(
        window.firebaseAuth,
        updateAccountUI
    );
}

if (window.firebaseAuthTools) {
    watchAccount();
} else {
    window.addEventListener("firebaseReady", watchAccount, {
        once: true
    });
}
const resetBtn = document.createElement("button");

resetBtn.textContent = "🔑 Şifremi Unuttum";

accountPanel.appendChild(resetBtn);

resetBtn.onclick = async function () {
    const email = document
        .getElementById("accountEmail").value.trim();

    const status = document
        .getElementById("accountStatus");

    if (!email) {
        status.textContent = "Önce e-posta adresini gir.";
        return;
    }

    try {
        await window.firebaseAuthTools
            .sendPasswordResetEmail(
                window.firebaseAuth, email
            );

        status.textContent =
            "Hesap mevcutsa şifre yenileme bağlantısı gönderildi.";

    } catch (error) {
        status.textContent =
            "İşlem başarısız. E-posta adresini kontrol et.";
    }
};
const homeBtn = document.createElement("button");

homeBtn.textContent = "🏠 Ana Menüye Dön";

homeBtn.style.cssText = `
    width: 85%;
    padding: 12px;
    margin: 8px auto;
    background: linear-gradient(135deg, #facc15, #f97316);
    color: #422006;
    border: 2px solid #fde68a;
    border-radius: 16px;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    box-shadow: 0 4px 0 #92400e;
`;

document.getElementById("winScreen").appendChild(homeBtn);

homeBtn.onclick = function () {
    location.reload();
};
// DURAKLATMA EKRANI ANA MENU BUTONU

const pauseHomeBtn = document.createElement("button");

pauseHomeBtn.textContent = "🏠 Ana Menüye Dön";

pauseHomeBtn.style.cssText = `
    position: absolute;
    top: 65%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 160px;
    padding: 10px;
    font-size: 13px;
    border-radius: 12px;
    background: linear-gradient(135deg, #facc15, #f97316);
    color: #422006;
    border: 2px solid #fde68a;
    box-shadow: 0 4px 10px #0006;
    z-index: 100;
    display: none;
`;

canvas.parentElement.appendChild(pauseHomeBtn);

function updatePauseHomeButton() {
    pauseHomeBtn.style.display =
        running && paused ? "block" : "none";
}

pauseBtn.addEventListener("click", updatePauseHomeButton);

document.addEventListener("keydown", updatePauseHomeButton);

pauseHomeBtn.onclick = function () {
    const confirmed = confirm(
        "Ana menüye dönmek istiyor musun? Bu turdaki ilerlemen kaybolacak."
    );

    if (confirmed) {
        running = false;
        paused = false;
        cancelAnimationFrame(frame);
        location.reload();
    }
};
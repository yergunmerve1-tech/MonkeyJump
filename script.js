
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

    sky.addColorStop(0, "#a0e8c0");
    sky.addColorStop(1, "#164b2c");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 400, 600);

    // GUNES

    ctx.fillStyle = "#ffe785";
    ctx.beginPath();
    ctx.arc(320, 105, 40, 0, Math.PI * 2);
    ctx.fill();

    // ORMAN

    for (let i = 0; i < 7; i++) {
        const x = i * 70;

        ctx.fillStyle = "#286b43";
        ctx.fillRect(x, 100, 25, 500);

        ctx.fillStyle = "#37945b";
        ctx.beginPath();
        ctx.arc(x + 10, 100, 65, 0, Math.PI * 2);
        ctx.fill();
    }

    // AGAC GOVDELERI

    ctx.fillStyle = "#654321";
    ctx.fillRect(0, 0, 18, 600);
    ctx.fillRect(382, 0, 18, 600);

    // DALLAR

    for (const b of branches) {
        if (b.broken) continue;

        const y = b.y + camera;

        ctx.fillStyle =
            b.type === "breaking" ? "#b66b35" :
            b.type === "moving" ? "#527da3" :
            b.type === "gold" ? "#e3a500" :
            b.type === "vanishing" ? "#9357ba" :
            "#70401c";

        ctx.beginPath();
        ctx.roundRect(b.x, y, b.w, 15, 7);
        ctx.fill();

        ctx.fillStyle = "#58b947";
        ctx.fillRect(b.x + 5, y, b.w - 10, 5);

        ctx.font = "26px Arial";
        ctx.textAlign = "center";

        if (b.banana) {
            let item = "🍌";

            if (b.type === "gold") item = "🌟";
            if (b.type === "heart") item = "❤️";

            if (
                b.type !== "vanishing" ||
                bananaVisible(b)
            ) {
                ctx.fillText(
                    item,
                    b.x + b.w / 2,
                    y - 10
                );
            }
        }

        // HAREKETLI DAL ISARETI

        if (b.type === "moving") {
            ctx.fillStyle = "white";
            ctx.font = "bold 15px Arial";

            ctx.fillText(
                "↔",
                b.x + b.w / 2,
                y + 13
            );
        }

        // CATLAK DAL

        if (b.type === "breaking") {
            ctx.strokeStyle = "#39200e";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(b.x + b.w / 2, y);
            ctx.lineTo(b.x + b.w / 2 - 5, y + 5);
            ctx.lineTo(b.x + b.w / 2 + 5, y + 10);
            ctx.lineTo(b.x + b.w / 2, y + 15);
            ctx.stroke();

            if (
                monkey.grounded &&
                monkey.platform === b
            ) {
                const ratio = Math.max(
                    0,
                    1 - (
                        gameClock - monkey.landedAt
                    ) / 2000
                );

                ctx.fillStyle = "#ff4040";

                ctx.fillRect(
                    b.x,
                    y + 18,
                    b.w * ratio,
                    5
                );
            }
        }
    }

    // UCAN ENGELLER

    ctx.textAlign = "center";
    ctx.font = "32px Arial";

    for (const e of enemies) {
        ctx.fillText(
            e.type === "bee" ? "🐝" : "🦜",
            e.x,
            e.y + 10
        );
    }

    // HINDISTAN CEVIZLERI

    for (const c of coconuts) {
        ctx.font = "30px Arial";
        ctx.fillText("🥥", c.x, c.y + 10);
    }

    // RUZGAR EFEKTI

    if (wind !== 0) {
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 2;

        for (let i = 0; i < 8; i++) {
            const x = (
                gameClock * (wind > 0 ? 0.2 : -0.2)
                + i * 73
            ) % 500;

            const y = 100 + i * 60;

            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 45, y);
            ctx.stroke();
        }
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

        ctx.restore();
    }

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

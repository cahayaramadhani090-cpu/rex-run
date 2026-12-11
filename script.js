
var isMoving = false;
let isJumping = false;
let gameSpeed = 1;
let lastSpeedLevel = 0;

// POWER-UP
let magnetActive = false;
let shieldActive = false;
let doubleCoinActive = false;

const POWER_UP_DURATION = 8000;

let magnetTimer;
let shieldTimer;
let doubleCoinTimer;
let powerUpTimeout = null;

const audio_coin = new Audio("audio/coin.wav");
const audio_jump = new Audio("audio/jump.wav");
const audio_lose = new Audio("audio/lose.wav");
const audio_explosion = new Audio("audio/explosion.ogg");

const area = document.getElementById("area");
const dino = document.getElementById("dino");

let selectedCharacter = "green";

// PILIH KARAKTER
function selectCharacter(character) {
    selectedCharacter = character;
    dino.dataset.character = character;

    document.querySelectorAll(".character-card").forEach(function (card) {
        card.classList.remove("selected");
    });

    const cards = document.querySelectorAll(".character-card");
    const characterOrder = ["green", "blue", "red", "pink"];
    const index = characterOrder.indexOf(character);

    if (index !== -1) {
        cards[index].classList.add("selected");
    }
}

function startGame() {
    if (isMoving) return;

    dino.dataset.character = selectedCharacter;
    document.getElementById("character-select").style.display = "none";

    isMoving = true;

    setBackgroundMoving();
    startBoxMovement();
    scheduleBird();
    schedulePowerUp();
}

// BACKGROUND
const backgrounds = {
    0: "url('images/background/bg-desert.jpg')",
    1: "url('images/background/bg-snow.jpg')",
    2: "url('images/background/bg-graveyard.jpg')",
    3: "url('images/background/bg-mountain.jpg')"
};

// BEST SCORE
const bestScoreElement = document.getElementById("best-score");

let bestScore = Number(localStorage.getItem("dinoBestScore")) || 0;

if (bestScoreElement) {
    bestScoreElement.textContent = bestScore;
}

function updateBestScore() {
    const currentScore =
        Number(document.getElementById("score").textContent) || 0;

    if (currentScore > bestScore) {
        bestScore = currentScore;
        localStorage.setItem("dinoBestScore", bestScore);

        if (bestScoreElement) {
            bestScoreElement.textContent = bestScore;
        }
    }
}

// PENINGKATAN KECEPATAN
function updateGameSpeed() {
    const score =
        Number(document.getElementById("score").textContent) || 0;

    const speedLevel = Math.floor(score / 1000);

    gameSpeed = Math.min(1 + speedLevel * 0.1, 1.8);
}

function getObstacleSpeed() {
    return gameSpeed * 1.5;
}

// BACKGROUND DAN SKOR
function setBackgroundMoving() {
    if (!isMoving) return;

    setTimeout(function () {
        if (!isMoving) return;

        const bg = document.getElementById("board");
        const currentPosition =
            parseInt(bg.style.backgroundPositionX) || 0;

        bg.style.backgroundPositionX =
            (currentPosition - gameSpeed) + "px";

        const scoreElement = document.getElementById("score");

        scoreElement.textContent =
            (Number(scoreElement.textContent) || 0) + 1;

        updateGameSpeed();
        updateBestScore();

        const score = Number(scoreElement.textContent);
        const key = Math.floor((score / 2000) % 4);

        bg.style.backgroundImage = backgrounds[key];

        setBackgroundMoving();
    }, Math.max(1, 3 / gameSpeed));
}

// EFEK LEDAKAN
function show_explode(box) {
    const explode = document.createElement("div");
    explode.className = "explode";
    explode.style.marginLeft = "80px";
    explode.style.bottom = "7px";

    area.appendChild(explode);

    explode.addEventListener("animationend", function () {
        explode.remove();
    });
}

function showBirdExplosion(bird) {
    const rect = bird.getBoundingClientRect();
    const areaRect = area.getBoundingClientRect();

    const explode = document.createElement("div");
    explode.className = "explode";
    explode.style.marginLeft = "0";
    explode.style.left = (rect.left - areaRect.left) + "px";
    explode.style.bottom = (areaRect.bottom - rect.bottom) + "px";

    area.appendChild(explode);

    explode.addEventListener("animationend", function () {
        explode.remove();
    });
}

// =============================================
// POWER-UP
// =============================================

function schedulePowerUp() {
    if (!isMoving) return;

    powerUpTimeout = setTimeout(function () {
        if (!isMoving) return;

        createPowerUp();
        schedulePowerUp();
    }, 5000 + Math.random() * 3000);
}

function createPowerUp() {
    if (!isMoving) return;

    const types = ["magnet", "shield", "double-coin"];
    const type = types[Math.floor(Math.random() * types.length)];

    const powerUp = document.createElement("div");
    powerUp.classList.add("power-up", type);
    powerUp.dataset.type = type;

    // Muncul dari jauh seperti coin
    powerUp.style.marginLeft = "1400px";
    powerUp.style.bottom = "100px";

    area.appendChild(powerUp);

    movePowerUp(powerUp);
}

function movePowerUp(powerUp) {
    function move() {
        if (!isMoving || !powerUp.isConnected) {
            powerUp.remove();
            return;
        }

        const currentPosition =
            parseFloat(powerUp.style.marginLeft) || 0;

        powerUp.style.marginLeft =
            (currentPosition - getObstacleSpeed()) + "px";

        if (parseFloat(powerUp.style.marginLeft) < -100) {
            powerUp.remove();
            return;
        }

        if (isColliding(dino, powerUp)) {
            const messages = {
                magnet: "MAGNET ACTIVATED!",
                shield: "SHIELD ACTIVE!",
                "double-coin": "DOUBLE COIN ACTIVE!"
            };

            showPickupEffect(
                powerUp,
                messages[powerUp.dataset.type] || "POWER-UP!"
            );

            activatePowerUp(powerUp.dataset.type);

            audio_coin.currentTime = 0;
            audio_coin.play().catch(() => {});

            powerUp.remove();
            return;
        }

        setTimeout(move, 3);
    }

    move();
}

// MENGAKTIFKAN POWER-UP
function activatePowerUp(type) {
    if (type === "magnet") {
        magnetActive = true;

        clearTimeout(magnetTimer);
        dino.classList.add("magnet-active");

        magnetTimer = setTimeout(function () {
            magnetActive = false;
            dino.classList.remove("magnet-active");
        }, POWER_UP_DURATION);
    }

    if (type === "shield") {
        shieldActive = true;

        clearTimeout(shieldTimer);
        dino.classList.add("shield-active");

        shieldTimer = setTimeout(function () {
            shieldActive = false;
            dino.classList.remove("shield-active");
        }, POWER_UP_DURATION);
    }

    if (type === "double-coin") {
        doubleCoinActive = true;

        clearTimeout(doubleCoinTimer);
        dino.classList.add("double-coin-active");

        doubleCoinTimer = setTimeout(function () {
            doubleCoinActive = false;
            dino.classList.remove("double-coin-active");
        }, POWER_UP_DURATION);
    }
}

// =============================================
// KOIN
// =============================================

function createCoin(box, bottom, marginLeft) {
    const coin = document.createElement("div");
    coin.className = "coin_sprite";

    const boxPosition = parseFloat(box.style.marginLeft) || 1400;

    coin.style.marginLeft = (boxPosition + marginLeft) + "px";
    coin.style.bottom = bottom + "px";

    area.appendChild(coin);

    moveCoin(coin);
}

function moveCoin(coin) {
    function move() {
        if (!isMoving || !coin.isConnected) return;

        const currentPosition = parseFloat(coin.style.marginLeft) || 0;

        let coinSpeed = getObstacleSpeed();

        if (magnetActive) {
            const dinoRect = dino.getBoundingClientRect();
            const coinRect = coin.getBoundingClientRect();

            const distance = Math.abs(coinRect.left - dinoRect.left);

            if (distance < 350) {
                coinSpeed += 2.5;

                const coinBottom = parseFloat(coin.style.bottom) || 0;
                const targetBottom = 80;

                if (coinBottom > targetBottom) {
                    coin.style.bottom =
                        Math.max(targetBottom, coinBottom - 2) + "px";
                } else if (coinBottom < targetBottom) {
                    coin.style.bottom =
                        Math.min(targetBottom, coinBottom + 2) + "px";
                }
            }
        }

        coin.style.marginLeft = (currentPosition - coinSpeed) + "px";

        if (parseFloat(coin.style.marginLeft) < -100) {
            coin.remove();
            return;
        }

        if (isColliding(dino, coin)) {
            const coinElement = document.getElementById("coin");
            const coinValue = doubleCoinActive ? 2 : 1;

            // EFEK SPARKLE DAN TEKS COIN
            showPickupEffect(
                coin,
                coinValue === 2 ? "+2 COINS!" : "+1 COIN!"
            );

            coinElement.textContent =
                (Number(coinElement.textContent) || 0) + coinValue;

            audio_coin.currentTime = 0;
            audio_coin.play().catch(() => {});

            coin.remove();
        } else {
            setTimeout(move, 3);
        }
    }

    move();
}

// =============================================
// KOTAK MERAH
// =============================================

function createBox() {
    if (!isMoving) return;

    const box = document.createElement("div");
    box.className = "box";
    box.style.marginLeft = "1400px";
    box.style.bottom = "7px";

    area.appendChild(box);

    moveBox(box);

    // POLA COIN LAMA TETAP ACAK
    if (Math.random() < 0.4) {
        createCoin(box, 10, -170);
        createCoin(box, 10, -120);
        createCoin(box, 10, -70);
        createCoin(box, 80, -30);
        createCoin(box, 120, 30);
        createCoin(box, 80, 90);
        createCoin(box, 10, 120);
        createCoin(box, 10, 170);
        createCoin(box, 10, 220);
    }
}

function moveBox(box) {
    function move() {
        if (!isMoving || !box.isConnected) return;

        const currentPosition = parseFloat(box.style.marginLeft) || 0;

        box.style.marginLeft =
            (currentPosition - getObstacleSpeed()) + "px";

        if (parseFloat(box.style.marginLeft) < -100) {
            box.remove();
            return;
        }

        if (
            dino.offsetLeft + 85 > box.offsetLeft + 8 &&
            dino.offsetLeft + 20 < box.offsetLeft + 52 &&
            dino.offsetTop + 90 > box.offsetTop + 8 &&
            dino.offsetTop + 25 < box.offsetTop + 58
        ) {
            if (shieldActive) {
                show_explode(box);
                box.remove();
                return;
            }

            endGame(box);
        } else {
            setTimeout(move, 3);
        }
    }

    move();
}

function startBoxMovement() {
    createBox();

    setInterval(function () {
        if (!isMoving) return;

        const boxes = document.querySelectorAll(".box");

        if (boxes.length > 0) {
            const lastBox = boxes[boxes.length - 1];
            const lastPosition = parseFloat(lastBox.style.marginLeft);

            if (lastPosition <= window.innerWidth - 850) {
                createBox();
            }
        } else {
            createBox();
        }
    }, 1);
}

// =============================================
// DETEKSI TABRAKAN
// =============================================

function isColliding(a, b) {
    const A = a.getBoundingClientRect();
    const B = b.getBoundingClientRect();

    return (
        A.left < B.right &&
        A.right > B.left &&
        A.top < B.bottom &&
        A.bottom > B.top
    );
}

// =============================================
// EFEK SPARKLE DAN TEKS REWARD
// =============================================

function showPickupEffect(target, message) {
    if (!target || !target.isConnected) return;

    const targetRect = target.getBoundingClientRect();
    const areaRect = area.getBoundingClientRect();

    const x = targetRect.left - areaRect.left + targetRect.width / 2;
    const y = targetRect.top - areaRect.top + targetRect.height / 2;

    const effect = document.createElement("div");
    effect.className = "pickup-effect";
    effect.style.left = x + "px";
    effect.style.top = y + "px";

    const text = document.createElement("div");
    text.className = "pickup-text";
    text.textContent = message;

    effect.appendChild(text);

    for (let i = 0; i < 9; i++) {
        const sparkle = document.createElement("span");
        sparkle.className = "pickup-sparkle";

        const angle = (Math.PI * 2 * i) / 9;
        const distance = 25 + Math.random() * 25;

        sparkle.style.setProperty(
            "--sparkle-x",
            Math.cos(angle) * distance + "px"
        );

        sparkle.style.setProperty(
            "--sparkle-y",
            Math.sin(angle) * distance + "px"
        );

        effect.appendChild(sparkle);
    }

    area.appendChild(effect);

    setTimeout(function () {
        effect.remove();
    }, 900);
}

// =============================================
// GAME OVER
// =============================================

function endGame(obstacle) {
    if (!isMoving) return;

    // Simpan nilai sebelum memperbarui best score
    const previousBest = bestScore;

    const finalScoreValue =
        Number(document.getElementById("score").textContent) || 0;

    const finalCoinValue =
        Number(document.getElementById("coin").textContent) || 0;

    isMoving = false;

    clearTimeout(powerUpTimeout);

    updateBestScore();

    const gameOverPanel = document.getElementById("game-over");

    gameOverPanel.style.display = "flex";
    gameOverPanel.style.flexDirection = "column";
    gameOverPanel.style.alignItems = "center";

    document.getElementById("final_score").textContent =
        finalScoreValue;

    // Tambahkan ringkasan tanpa menghapus tombol lama
    let stats = gameOverPanel.querySelector(".game-over-stats");

    if (!stats) {
        stats = document.createElement("div");
        stats.className = "game-over-stats";
        gameOverPanel.appendChild(stats);
    }

    const newRecord = finalScoreValue > previousBest;

    stats.innerHTML = `
        <div class="game-over-title">GAME OVER</div>

        <div class="game-over-message">
            ${newRecord ? "🏆 NEW BEST!" : "KEEP TRYING!"}
        </div>

        <div class="game-over-stat">
            <span>⭐ SCORE</span>
            <strong>${finalScoreValue.toLocaleString("id-ID")}</strong>
        </div>

        <div class="game-over-stat">
            <span>🪙 COINS</span>
            <strong>${finalCoinValue.toLocaleString("id-ID")}</strong>
        </div>

        <div class="game-over-stat">
            <span>🏆 BEST SCORE</span>
            <strong>${bestScore.toLocaleString("id-ID")}</strong>
        </div>
    `;

    gameOverPanel.classList.remove("game-over-animate");
    void gameOverPanel.offsetWidth;
    gameOverPanel.classList.add("game-over-animate");

    if (obstacle) {
        const rect = obstacle.getBoundingClientRect();
        const areaRect = area.getBoundingClientRect();

        const explode = document.createElement("div");
        explode.className = "explode";

        explode.style.marginLeft =
            (rect.left - areaRect.left) + "px";

        explode.style.bottom =
            (areaRect.bottom - rect.bottom) + "px";

        area.appendChild(explode);

        explode.addEventListener("animationend", () => explode.remove());

        obstacle.remove();
    }

    dino.className = "freeze";

    audio_explosion.currentTime = 0;
    audio_explosion.play().catch(() => {});

    audio_explosion.onended = function () {
        audio_lose.play().catch(() => {});
    };
}

function retryGame() {
    location.reload();
}

// =============================================
// LOMPAT DINO
// =============================================

window.addEventListener("keydown", function (e) {
    if (e.code === "Space") {
        e.preventDefault();
        jump();
    }

    if (e.key.toLowerCase() === "f" && !e.repeat) {
        shootFireball();
    }
});

function jump() {
    if (isJumping || !isMoving) return;

    isJumping = true;

    audio_jump.currentTime = 0;
    audio_jump.play().catch(() => {});

    dino.className = "freeze";
    dino.style.marginBottom = "360px";

    setTimeout(function () {
        dino.style.marginBottom = "55px";
    }, 850);

    setTimeout(function () {
        isJumping = false;

        if (isMoving) {
            dino.className = "";

            if (shieldActive) dino.classList.add("shield-active");
            if (magnetActive) dino.classList.add("magnet-active");
            if (doubleCoinActive) dino.classList.add("double-coin-active");
        }
    }, 1200);
}

// =============================================
// BURUNG TERBANG
// =============================================

function createBird() {
    if (!isMoving) return;

    const bird = document.createElement("div");

    bird.className = "bird";
    bird.style.left = window.innerWidth + "px";
    bird.style.bottom = "145px";
    bird.style.backgroundImage = "url('images/obstacle/bird1.png')";

    area.appendChild(bird);

    let wingsUp = false;

    const wingTimer = setInterval(function () {
        if (!bird.isConnected || !isMoving) {
            clearInterval(wingTimer);
            return;
        }

        wingsUp = !wingsUp;

        bird.style.backgroundImage = wingsUp
            ? "url('images/obstacle/bird1.png')"
            : "url('images/obstacle/bird2.png')";
    }, 150);

    moveBird(bird, wingTimer);
}

function moveBird(bird, wingTimer) {
    function move() {
        if (!isMoving || !bird.isConnected) {
            clearInterval(wingTimer);
            bird.remove();
            return;
        }

        bird.style.left =
            (parseFloat(bird.style.left) - 3 * gameSpeed) + "px";

        if (parseFloat(bird.style.left) < -120) {
            clearInterval(wingTimer);
            bird.remove();
            return;
        }

        if (isColliding(dino, bird)) {
            clearInterval(wingTimer);

            if (shieldActive) {
                showBirdExplosion(bird);
                bird.remove();
                return;
            }

            showBirdExplosion(bird);
            bird.remove();

            endGame();
            return;
        }

        setTimeout(move, 20);
    }

    move();
}

function scheduleBird() {
    if (!isMoving) return;

    const delay = 4000 + Math.random() * 5000;

    setTimeout(function () {
        if (!isMoving) return;

        createBird();
        scheduleBird();
    }, delay);
}

// =============================================
// BOLA API - TEKAN F
// =============================================

function shootFireball() {
    if (!isMoving) return;

    const fireball = document.createElement("div");
    fireball.className = "fireball";

    const dinoRect = dino.getBoundingClientRect();
    const areaRect = area.getBoundingClientRect();

    fireball.style.left =
        (dinoRect.right - areaRect.left - 10) + "px";

    fireball.style.top =
        (dinoRect.top - areaRect.top + 35) + "px";

    area.appendChild(fireball);

    moveFireball(fireball);
}

function moveFireball(fireball) {
    function move() {
        if (!isMoving || !fireball.isConnected) {
            fireball.remove();
            return;
        }

        fireball.style.left =
            (parseFloat(fireball.style.left) + 8 * gameSpeed) + "px";

        if (parseFloat(fireball.style.left) > window.innerWidth) {
            fireball.remove();
            return;
        }

        const birds = document.querySelectorAll(".bird");

        for (const bird of birds) {
            if (isColliding(fireball, bird)) {
                showBirdExplosion(bird);
                bird.remove();
                fireball.remove();
                return;
            }
        }

        setTimeout(move, 15);
    }

    move();
}

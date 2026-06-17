const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Nastavení mřížky světa
const BLOCK_SIZE = 32; // Každá kostka má 32x32 pixelů
const COLS = 50;       // Svět bude široký 50 kostek
const ROWS = 30;       // Svět bude hluboký 30 kostek

// Vytvoření prázdného světa (2D pole)
let world = [];
for (let r = 0; r < ROWS; r++) {
    world[r] = [];
    for (let c = 0; c < COLS; c++) {
        if (r < 12) {
            world[r][c] = 0; // Vzduch (nahoře)
        } else if (r === 12) {
            world[r][c] = 1; // Tráva a hlína (povrch)
        } else if (r > 12 && r < 20) {
            world[r][c] = 1; // Čistá hlína pod povrchem
        } else {
            world[r][c] = 2; // Kámen hluboko v zemi
        }
    }
}

// Vygenerujeme jeden strom pro okrasu
world[11][8] = 3; world[10][8] = 3; world[9][8] = 3; // Kmen
world[8][8] = 4; world[8][7] = 4; world[8][9] = 4; world[7][8] = 4; // Listí

// NASTAVENÍ PANÁČKA (HRÁČE)
let player = {
    x: 100,
    y: 200,
    width: 20,
    height: 28,
    vx: 0,  // Rychlost doprava/doleva
    vy: 0,  // Rychlost pádu/skoku
    speed: 3,
    jumpForce: 7.5,
    grounded: false
};

const gravity = 0.35;

// Inventář a stavění
let currentSelectedBlock = 1; // Výchozí je hlína (1)
const items = {
    'item-dirt': 1,
    'item-stone': 2,
    'item-wood': 3
};

Object.keys(items).forEach(id => {
    document.getElementById(id).addEventListener('click', (e) => {
        document.querySelectorAll('.inv-item').forEach(el => el.classList.remove('selected'));
        e.target.classList.add('selected');
        currentSelectedBlock = items[id];
    });
});

// OVLÁDÁNÍ (Klávesnice + Mobilní tlačítka)
let keys = {};
window.addEventListener('keydown', (e) => keys[e.key] = true);
window.addEventListener('keyup', (e) => keys[e.key] = false);

// Mobilní tlačítka
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnUp = document.getElementById('btn-up');

let moveLeft = false, moveRight = false, moveJump = false;
btnLeft.addEventListener('touchstart', () => moveLeft = true); btnLeft.addEventListener('touchend', () => moveLeft = false);
btnRight.addEventListener('touchstart', () => moveRight = true); btnRight.addEventListener('touchend', () => moveRight = false);
btnUp.addEventListener('touchstart', () => moveJump = true); btnUp.addEventListener('touchend', () => moveJump = false);

// KLIKÁNÍ MYŠÍ NEBO PRSTEM (Stavění a bourání kostek)
canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    // Přepočet kliknutí na souřadnice plátna
    const clickX = (e.clientX - rect.left) * (canvas.width / rect.width) + camX;
    const clickY = (e.clientY - rect.top) * (canvas.height / rect.height) + camY;

    // Přepočet na řádek a sloupec v mřížce
    const c = Math.floor(clickX / BLOCK_SIZE);
    const r = Math.floor(clickY / BLOCK_SIZE);

    // Zkontrolujeme, jestli jsme klikli do mapy
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
        if (world[r][c] > 0) {
            world[r][c] = 0; // Pokud tam byla kostka, zničíme ji (vzduch)
        } else {
            // Pokud tam byl vzduch, postavíme vybraný blok
            // Ale nedovolíme postavit kostku přímo na hráče
            if (!(clickX > player.x && clickX < player.x + player.width && clickY > player.y && clickY < player.y + player.height)) {
                world[r][c] = currentSelectedBlock;
            }
        }
    }
});

// Kamera sledující hráče
let camX = 0;
let camY = 0;

// LOGIKA (UPDATE)
function update() {
    // Horizontální pohyb (Doprava / Doleva)
    player.vx = 0;
    if (keys['ArrowLeft'] || keys['a'] || moveLeft) player.vx = -player.speed;
    if (keys['ArrowRight'] || keys['d'] || moveRight) player.vx = player.speed;

    // Gravitace a skok
    player.vy += gravity;
    if ((keys['ArrowUp'] || keys['w'] || keys[' '] || moveJump) && player.grounded) {
        player.vy = -player.jumpForce;
        player.grounded = false;
    }

    // Aplikace pohybu
    player.x += player.vx;
    checkCollision('x');
    player.y += player.vy;
    player.grounded = false;
    checkCollision('y');

    // Hranice světa
    if (player.x < 0) player.x = 0;
    if (player.x > COLS * BLOCK_SIZE - player.width) player.x = COLS * BLOCK_SIZE - player.width;

    // Nastavení kamery podle hráče
    camX = player.x - canvas.width / 2;
    camY = player.y - canvas.height / 2;

    // Omezení kamery hranicemi světa
    if (camX < 0) camX = 0; if (camX > COLS * BLOCK_SIZE - canvas.width) camX = COLS * BLOCK_SIZE - canvas.width;
    if (camY < 0) camY = 0; if (camY > ROWS * BLOCK_SIZE - canvas.height) camY = ROWS * BLOCK_SIZE - canvas.height;
}

// KONTROLA KOLIZÍ S KOSTKAMI (Aby hráč nepropadl zemí nebo neprošel zdí)
function checkCollision(dir) {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (world[r][c] > 0) { // Pokud je to pevný blok
                let bx = c * BLOCK_SIZE;
                let by = r * BLOCK_SIZE;

                // Klasický test, jestli se překrývá obdélník hráče a obdélník kostky
                if (player.x < bx + BLOCK_SIZE && player.x + player.width > bx &&
                    player.y < by + BLOCK_SIZE && player.y + player.height > by) {
                    
                    if (dir === 'x') {
                        if (player.vx > 0) player.x = bx - player.width;
                        if (player.vx < 0) player.x = bx + BLOCK_SIZE;
                    }
                    if (dir === 'y') {
                        if (player.vy > 0) {
                            player.y = by - player.height;
                            player.vy = 0;
                            player.grounded = true;
                        }
                        if (player.vy < 0) {
                            player.y = by + BLOCK_SIZE;
                            player.vy = 0;
                        }
                    }
                }
            }
        }
    }
}

// VYKRESLOVÁNÍ (DRAW)
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-camX, -camY); // Posuneme svět podle kamery

    // Kreslení všech kostek světa
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (world[r][c] === 1) {
                ctx.fillStyle = '#8d6e63'; // Hlína
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
                ctx.fillStyle = '#4caf50'; // Zelený vršek trávy
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, 6);
            } else if (world[r][c] === 2) {
                ctx.fillStyle = '#78909c'; // Kámen
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
                // Detaily kamene
                ctx.strokeStyle = '#546e7a';
                ctx.strokeRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            } else if (world[r][c] === 3) {
                ctx.fillStyle = '#5d4037'; // Dřevo
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            } else if (world[r][c] === 4) {
                ctx.fillStyle = '#2e7d32'; // Listí
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
    }

    // Kreslení panáčka (Hráče)
    ctx.fillStyle = '#e91e63'; // Růžový hrdina
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    // Oči hrdiny, abychom viděli kam kouká
    ctx.fillStyle = '#000';
    ctx.fillRect(player.x + 12, player.y + 4, 4, 4);

    ctx.restore();
}

// Hlavní smyčka
(function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
})();
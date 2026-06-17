const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const BLOCK_SIZE = 32; 
const COLS = 40;       
const ROWS = 25;       

// Generování světa
let world = [];
for (let r = 0; r < ROWS; r++) {
    world[r] = [];
    for (let c = 0; c < COLS; c++) {
        if (r < 12) {
            world[r][c] = 0; 
        } else if (r === 12) {
            world[r][c] = 1; 
        } else if (r > 12 && r < 18) {
            world[r][c] = 1; 
        } else {
            world[r][c] = 2; 
        }
    }
}

// Strom na začátku mapy
world[11][5] = 3; world[10][5] = 3; world[9][5] = 3;
world[8][5] = 4; world[8][4] = 4; world[8][6] = 4; world[7][5] = 4;

// Hráč
let player = {
    x: 100,
    y: 200,
    width: 20,
    height: 28,
    vx: 0,  
    vy: 0,  
    speed: 3,
    jumpForce: 7,
    grounded: false
};

const gravity = 0.35;
let currentSelectedBlock = 1; 
let camX = 0;
let camY = 0;

// Inventář - klikání na výběr bloků
document.getElementById('item-dirt').addEventListener('click', () => { selectBlock('item-dirt', 1); });
document.getElementById('item-stone').addEventListener('click', () => { selectBlock('item-stone', 2); });
document.getElementById('item-wood').addEventListener('click', () => { selectBlock('item-wood', 3); });

function selectBlock(id, value) {
    document.querySelectorAll('.inv-item').forEach(el => el.classList.remove('selected'));
    document.getElementById(id).classList.add('selected');
    currentSelectedBlock = value;
}

// Ovládání z klávesnice
let keys = {};
window.addEventListener('keydown', (e) => keys[e.key] = true);
window.addEventListener('keyup', (e) => keys[e.key] = false);

// Ovládání pro mobil
let moveLeft = false, moveRight = false, moveJump = false;
document.getElementById('btn-left').addEventListener('touchstart', () => moveLeft = true);
document.getElementById('btn-left').addEventListener('touchend', () => moveLeft = false);
document.getElementById('btn-right').addEventListener('touchstart', () => moveRight = true);
document.getElementById('btn-right').addEventListener('touchend', () => moveRight = false);
document.getElementById('btn-up').addEventListener('touchstart', () => moveJump = true);
document.getElementById('btn-up').addEventListener('touchend', () => moveJump = false);

// Kopání a stavění (Opravené pro mobilní dotyky i myš)
function handleAction(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const clickX = (clientX - rect.left) * (canvas.width / rect.width) + camX;
    const clickY = (clientY - rect.top) * (canvas.height / rect.height) + camY;

    const c = Math.floor(clickX / BLOCK_SIZE);
    const r = Math.floor(clickY / BLOCK_SIZE);

    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
        if (world[r][c] > 0) {
            world[r][c] = 0; 
        } else {
            if (!(clickX > player.x && clickX < player.x + player.width && clickY > player.y && clickY < player.y + player.height)) {
                world[r][c] = currentSelectedBlock;
            }
        }
    }
}

canvas.addEventListener('mousedown', (e) => { handleAction(e.clientX, e.clientY); });
canvas.addEventListener('touchstart', (e) => { handleAction(e.touches[0].clientX, e.touches[0].clientY); });

function checkCollision(dir) {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (world[r][c] === 1 || world[r][c] === 2 || world[r][c] === 3) { 
                let bx = c * BLOCK_SIZE;
                let by = r * BLOCK_SIZE;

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

function update() {
    player.vx = 0;
    if (keys['ArrowLeft'] || keys['a'] || moveLeft) player.vx = -player.speed;
    if (keys['ArrowRight'] || keys['d'] || moveRight) player.vx = player.speed;

    player.vy += gravity;
    if ((keys['ArrowUp'] || keys['w'] || keys[' '] || moveJump) && player.grounded) {
        player.vy = -player.jumpForce;
        player.grounded = false;
    }

    player.x += player.vx;
    checkCollision('x');
    player.y += player.vy;
    player.grounded = false;
    checkCollision('y');

    if (player.x < 0) player.x = 0;
    if (player.x > COLS * BLOCK_SIZE - player.width) player.x = COLS * BLOCK_SIZE - player.width;

    camX = player.x - canvas.width / 2;
    camY = player.y - canvas.height / 2;

    if (camX < 0) camX = 0; if (camX > COLS * BLOCK_SIZE - canvas.width) camX = COLS * BLOCK_SIZE - canvas.width;
    if (camY < 0) camY = 0; if (camY > ROWS * BLOCK_SIZE - canvas.height) camY = ROWS * BLOCK_SIZE - canvas.height;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-camX, -camY);

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (world[r][c] === 1) {
                ctx.fillStyle = '#8d6e63'; 
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
                ctx.fillStyle = '#4caf50'; 
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, 6);
            } else if (world[r][c] === 2) {
                ctx.fillStyle = '#78909c'; 
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
                ctx.strokeStyle = '#546e7a';
                ctx.strokeRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            } else if (world[r][c] === 3) {
                ctx.fillStyle = '#5d4037'; 
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            } else if (world[r][c] === 4) {
                ctx.fillStyle = '#2e7d32'; 
                ctx.fillRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
    }

    ctx.fillStyle = '#e91e63'; 
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    ctx.fillStyle = '#000';
    ctx.fillRect(player.x + 12, player.y + 4, 4, 4);

    ctx.restore();
}

(function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
})();

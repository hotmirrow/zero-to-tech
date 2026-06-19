/* ================================================================
   🐍  贪 吃 蛇  —  完 整 游 戏 逻 辑
   ================================================================ */

// -------- DOM 引用 --------
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('scoreDisplay');
const finalScoreSpan = document.getElementById('finalScore');
const statusText = document.getElementById('statusText');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const overlay = document.getElementById('gameoverOverlay');

// -------- 游戏配置 --------
const BOARD_SIZE = 20;
const CELL_SIZE = canvas.width / BOARD_SIZE;

const DIR = {
    UP: 'up',
    DOWN: 'down',
    LEFT: 'left',
    RIGHT: 'right'
};

const DIR_VECTOR = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 }
};

const OPPOSITE = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left'
};

// -------- 游戏状态 --------
let snake = [];
let food = null;
let direction = DIR.RIGHT;
let nextDirection = DIR.RIGHT;
let score = 0;
let gameState = 'idle'; // 'idle' | 'playing' | 'paused' | 'gameover'
let gameInterval = null;
let speedMs = 150;

// -------- 初始化 / 重置 --------
function initGame() {
    const mid = Math.floor(BOARD_SIZE / 2);
    snake = [
        { x: mid, y: mid },
        { x: mid - 1, y: mid },
        { x: mid - 2, y: mid }
    ];
    direction = DIR.RIGHT;
    nextDirection = DIR.RIGHT;
    score = 0;
    updateScore();
    generateFood();
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    gameState = 'idle';
    overlay.classList.remove('show');
    setStatus('⏳ 按 <span class="highlight">空格</span> 开始', '#9dc0b0');
    pauseBtn.textContent = '⏸ 暂停';
    draw();
}

// -------- 生成食物 --------
function generateFood() {
    const maxAttempts = 1000;
    for (let i = 0; i < maxAttempts; i++) {
        const x = Math.floor(Math.random() * BOARD_SIZE);
        const y = Math.floor(Math.random() * BOARD_SIZE);
        if (!snake.some(seg => seg.x === x && seg.y === y)) {
            food = { x, y };
            return;
        }
    }
    for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
            if (!snake.some(seg => seg.x === x && seg.y === y)) {
                food = { x, y };
                return;
            }
        }
    }
    food = { x: 0, y: 0 };
}

// -------- 更新分数显示 --------
function updateScore() {
    scoreDisplay.textContent = score;
    scoreDisplay.classList.remove('bump');
    void scoreDisplay.offsetWidth;
    scoreDisplay.classList.add('bump');
    setTimeout(() => scoreDisplay.classList.remove('bump'), 200);
}

// -------- 设置状态文字 --------
function setStatus(html, color = '#9dc0b0') {
    statusText.innerHTML = html;
    statusText.style.color = color;
}

// -------- 绘制游戏 --------
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 网格
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= BOARD_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(canvas.width, i * CELL_SIZE);
        ctx.stroke();
    }

    // 食物
    if (food) {
        const fx = food.x * CELL_SIZE + CELL_SIZE / 2;
        const fy = food.y * CELL_SIZE + CELL_SIZE / 2;
        const r = CELL_SIZE * 0.4;

        const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, CELL_SIZE * 0.9);
        grad.addColorStop(0, 'rgba(255, 80, 80, 0.4)');
        grad.addColorStop(1, 'rgba(255, 80, 80, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx, fy, CELL_SIZE * 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = 'rgba(255, 60, 60, 0.5)';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#ff3b3b';
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(fx - r * 0.25, fy - r * 0.3, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3dbf6e';
        ctx.shadowBlur = 6;
        ctx.shadowColor = 'rgba(60, 200, 100, 0.3)';
        ctx.beginPath();
        ctx.ellipse(fx + r * 0.4, fy - r * 0.6, r * 0.2, r * 0.35, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // 蛇
    if (snake.length === 0) return;
    for (let i = 0; i < snake.length; i++) {
        const seg = snake[i];
        const x = seg.x * CELL_SIZE;
        const y = seg.y * CELL_SIZE;
        const pad = i === 0 ? 1 : 2;
        const radius = 6;

        const ratio = i / snake.length;
        const r = Math.round(30 + 50 * ratio);
        const g = Math.round(200 - 60 * ratio);
        const b = Math.round(80 + 70 * ratio);

        if (i === 0) {
            ctx.shadowColor = 'rgba(80, 255, 140, 0.3)';
            ctx.shadowBlur = 22;
        } else {
            ctx.shadowColor = 'rgba(60, 200, 120, 0.08)';
            ctx.shadowBlur = 8;
        }

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4, radius);
        ctx.fill();

        // 眼睛 (头部)
        if (i === 0) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'white';
            let ex1, ey1, ex2, ey2;
            const eyeOff = 6;
            const eyeSize = 4;
            if (direction === DIR.RIGHT) {
                ex1 = x + 16;
                ey1 = y + 5;
                ex2 = x + 16;
                ey2 = y + 16;
            } else if (direction === DIR.LEFT) {
                ex1 = x + 5;
                ey1 = y + 5;
                ex2 = x + 5;
                ey2 = y + 16;
            } else if (direction === DIR.UP) {
                ex1 = x + 5;
                ey1 = y + 5;
                ex2 = x + 16;
                ey2 = y + 5;
            } else {
                ex1 = x + 5;
                ey1 = y + 16;
                ex2 = x + 16;
                ey2 = y + 16;
            }
            ctx.beginPath();
            ctx.arc(ex1, ey1, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex2, ey2, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1a2a2a';
            ctx.beginPath();
            ctx.arc(ex1 + (direction === DIR.RIGHT ? 2 : direction === DIR.LEFT ? -2 : 0),
                ey1 + (direction === DIR.DOWN ? 2 : direction === DIR.UP ? -2 : 0),
                2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex2 + (direction === DIR.RIGHT ? 2 : direction === DIR.LEFT ? -2 : 0),
                ey2 + (direction === DIR.DOWN ? 2 : direction === DIR.UP ? -2 : 0),
                2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.shadowBlur = 0;
}

// roundRect 辅助
CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    if (r > w / 2) r = w / 2;
    if (r > h / 2) r = h / 2;
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    this.closePath();
    return this;
};

// -------- 核心移动逻辑 --------
function step() {
    if (gameState !== 'playing') return;

    const newDir = nextDirection;
    if (OPPOSITE[newDir] !== direction || snake.length === 1) {
        direction = newDir;
    }

    const vec = DIR_VECTOR[direction];
    const head = snake[0];
    const newHead = {
        x: head.x + vec.dx,
        y: head.y + vec.dy
    };

    const ateFood = (food && newHead.x === food.x && newHead.y === food.y);

    let newSnake = [newHead, ...snake];
    if (!ateFood) {
        newSnake.pop();
    }

    const headCollision =
        newHead.x < 0 || newHead.x >= BOARD_SIZE || newHead.y < 0 || newHead.y >= BOARD_SIZE ||
        newSnake.slice(1).some(seg => seg.x === newHead.x && seg.y === newHead.y);

    if (headCollision) {
        gameOver();
        return;
    }

    snake = newSnake;

    if (ateFood) {
        score++;
        updateScore();
        generateFood();
        if (snake.length === BOARD_SIZE * BOARD_SIZE) {
            setStatus('🎉 你赢了！ 太棒了！', '#ffd966');
            gameState = 'gameover';
            if (gameInterval) {
                clearInterval(gameInterval);
                gameInterval = null;
            }
            overlay.classList.add('show');
            finalScoreSpan.textContent = score;
            draw();
            return;
        }
    }

    draw();
}

// -------- 游戏结束 --------
function gameOver() {
    gameState = 'gameover';
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    overlay.classList.add('show');
    finalScoreSpan.textContent = score;
    setStatus('💀 游戏结束 — 按 <span class="highlight">空格</span> 重新开始', '#ffb3b3');
    draw();
}

// -------- 开始游戏 --------
function startGame() {
    if (gameState === 'playing') return;
    if (gameState === 'idle' || gameState === 'paused') {
        gameState = 'playing';
        overlay.classList.remove('show');
        setStatus('▶ 游戏中 ...', '#b7e4c7');
        pauseBtn.textContent = '⏸ 暂停';
        if (gameInterval) {
            clearInterval(gameInterval);
        }
        gameInterval = setInterval(step, speedMs);
        draw();
    } else if (gameState === 'gameover') {
        initGame();
        startGame();
    }
}

// -------- 暂停 --------
function togglePause() {
    if (gameState === 'playing') {
        gameState = 'paused';
        if (gameInterval) {
            clearInterval(gameInterval);
            gameInterval = null;
        }
        pauseBtn.textContent = '▶ 继续';
        setStatus('⏸ 已暂停', '#8bb4a3');
        draw();
    } else if (gameState === 'paused') {
        startGame();
    }
}

// -------- 重置游戏 --------
function restartGame() {
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    initGame();
}

// -------- 键盘控制 --------
function handleKeydown(e) {
    const key = e.key;

    if (key === ' ' || key === 'Space') {
        e.preventDefault();
        if (gameState === 'gameover' || gameState === 'idle') {
            startGame();
        } else if (gameState === 'paused') {
            startGame();
        }
        return;
    }

    const dirMap = {
        'ArrowUp': DIR.UP,
        'ArrowDown': DIR.DOWN,
        'ArrowLeft': DIR.LEFT,
        'ArrowRight': DIR.RIGHT
    };
    if (key in dirMap) {
        e.preventDefault();
        const newDir = dirMap[key];
        if (OPPOSITE[newDir] !== direction || snake.length === 1) {
            nextDirection = newDir;
        }
    }

    if (key === 'p' || key === 'P') {
        e.preventDefault();
        togglePause();
    }
}

// -------- 触摸方向按钮 --------
function setupTouchButtons() {
    document.querySelectorAll('.touch-btn[data-dir]').forEach(btn => {
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const dir = btn.dataset.dir;
            if (OPPOSITE[dir] !== direction || snake.length === 1) {
                nextDirection = dir;
            }
            if (gameState === 'idle' || gameState === 'paused') {
                startGame();
            }
        });
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const dir = btn.dataset.dir;
            if (OPPOSITE[dir] !== direction || snake.length === 1) {
                nextDirection = dir;
            }
            if (gameState === 'idle' || gameState === 'paused') {
                startGame();
            }
        });
    });
}

// -------- 窗口失焦自动暂停 --------
document.addEventListener('visibilitychange', () => {
    if (document.hidden && gameState === 'playing') {
        togglePause();
    }
});

// -------- 初始化 --------
function init() {
    initGame();
    setupTouchButtons();

    window.addEventListener('keydown', handleKeydown);
    restartBtn.addEventListener('click', restartGame);
    pauseBtn.addEventListener('click', togglePause);

    canvas.addEventListener('click', () => {
        if (gameState === 'idle' || gameState === 'paused') {
            startGame();
        } else if (gameState === 'gameover') {
            restartGame();
            startGame();
        }
    });

    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }
    }, { passive: false });
}

// 启动
init();
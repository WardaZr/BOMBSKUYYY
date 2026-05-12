"use strict";
 
// ================================== CONSTANTS ==================================
const TILE_SIZE = 68;
const BOMB_TIMER = 5000;
const FREEZE_DURATION = 5000;
const BLINK_DURATION = 1000;
const WALL_SPAWN_CHANCE = 0.5;
const INITIAL_TIME_LIMIT = 120;
 
// ================================== STATE ==================================
const history = [];
const wallBricks = [];
const enemies = [];
 
let timeLimit = INITIAL_TIME_LIMIT;
let elementIndex = 0;
 
const gameState = {
    isGameOver: false,
    isPlayed: false,
};
 
const playerInfo = {
    name: "",
    level: 0, // 1 = easy, 2 = medium, 3 = hard
    heart: 3,
    isInvincible: false,
    isFrozen: false,
    posX: TILE_SIZE,
    posY: TILE_SIZE,
};
 
const playerScore = {
    walls: 0,
    tnt: 0,
    ice: 0,
};
 
// ================================== DOM REFERENCES ==================================
const welcomeScreen = document.getElementById("welcome-screen");
const gamePanel = document.getElementById("game-panel");
const gameBoard = document.getElementById("game-board");
const playerEl = document.getElementById("player");
 
// ================================== INITIALIZATION ==================================
const initHearts = () => {
    const container = document.getElementById("hearts-container");
    for (let i = 0; i < playerInfo.heart; i++) {
        const heart = document.createElement("img");
        heart.src = "Images/heart2.png";
        heart.id = `heart-${i}`;
        container.appendChild(heart);
    }
};
 
initHearts();
 
// ================================== RENDERING ==================================
const draw = () => {
    playerEl.style.left = `${playerInfo.posX}px`;
    playerEl.style.top = `${playerInfo.posY}px`;
};
 
draw();
 
const createElement = (elementName, src) => {
    const element = document.createElement("img");
    element.src = src;
    element.className = `${elementName} element`;
    element.id = `${elementName}-${elementIndex}`;
    gameBoard.appendChild(element);
    elementIndex++;
    return element;
};
 
// ================================== SCORE & HUD ==================================
const updateScore = (wall, tnt, ice) => {
    playerScore.walls += wall;
    playerScore.tnt += tnt;
    playerScore.ice += ice;
    drawScoreBar("");
};
 
const drawScoreBar = (suffix) => {
    document.getElementById(`score-walls${suffix}`).innerHTML = playerScore.walls;
    document.getElementById(`score-tnt${suffix}`).innerHTML = playerScore.tnt;
    document.getElementById(`score-ice${suffix}`).innerHTML = playerScore.ice;
};
 
const convertTimeToText = () => {
    const minutes = String(Math.floor(timeLimit / 60)).padStart(2, "0");
    const seconds = String(timeLimit % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
};
 
// ================================== PLAYER STATUS ==================================
const decreaseHeart = (char, element) => {
    if (char.isInvincible || char.heart <= 0) return;
 
    char.heart--;
 
    if (element.id === "player") {
        document.getElementById(`heart-${char.heart}`)?.remove();
    }
 
    blinkAnim(char, element);
};
 
const blinkAnim = (char, element) => {
    char.isInvincible = true;
    element.classList.add("blink");
 
    setTimeout(() => {
        char.isInvincible = false;
        element.classList.remove("blink");
    }, BLINK_DURATION);
};
 
const freeze = () => {
    playerInfo.isFrozen = true;
    playerEl.classList.add("freeze");
    playerEl.src = "Images/char_down.png";
 
    setTimeout(() => {
        playerInfo.isFrozen = false;
        playerEl.classList.remove("freeze");
    }, FREEZE_DURATION);
};
 
// ================================== COLLISION ==================================
const getObjectTouch = (x, y, objects) => {
    for (const obj of objects) {
        if (x === parseInt(obj.style.left) && y === parseInt(obj.style.top)) {
            return obj;
        }
    }
    return null;
};
 
const getEnemy = (x, y) => {
    return enemies.find(
        (enemy) =>
            x === parseInt(enemy.element.style.left) &&
            y === parseInt(enemy.element.style.top)
    ) ?? null;
};
 
const isStoneCell = (x, y) =>
    (x / TILE_SIZE) % 2 === 0 && (y / TILE_SIZE) % 2 === 0;
 
const canMoveTo = (nextX, nextY) => {
    const inBounds =
        nextX >= TILE_SIZE &&
        nextX < TILE_SIZE * 10 &&
        nextY >= TILE_SIZE &&
        nextY < TILE_SIZE * 8;
 
    if (!inBounds) return false;
    if (isStoneCell(nextX, nextY)) return false;
    if (getObjectTouch(nextX, nextY, wallBricks)) return false;
    if (getObjectTouch(nextX, nextY, document.querySelectorAll(".bomb"))) return false;
 
    return true;
};
 
// ================================== ITEMS ==================================
const ITEM_LIST = [
    { name: "heart_break", src: "Images/heart_break.png" },
    { name: "tnt",         src: "Images/tnt.png" },
    { name: "ice",         src: "Images/ice.png" },
];
 
const spawnItem = (index, x, y) => {
    const item = createElement(ITEM_LIST[index].name, ITEM_LIST[index].src);
    item.style.left = `${x}px`;
    item.style.top = `${y}px`;
};
 
const removeObj = (x, y, selector) => {
    const obj = getObjectTouch(x, y, document.querySelectorAll(selector));
    obj?.remove();
};
 
const itemInspect = (x, y) => {
    if (getObjectTouch(x, y, document.querySelectorAll(".heart_break"))) {
        decreaseHeart(playerInfo, playerEl);
        removeObj(x, y, ".heart_break");
    } else if (getObjectTouch(x, y, document.querySelectorAll(".tnt"))) {
        updateScore(0, 1, 0);
        removeObj(x, y, ".tnt");
    } else if (getObjectTouch(x, y, document.querySelectorAll(".ice"))) {
        updateScore(0, 0, 1);
        removeObj(x, y, ".ice");
        freeze();
    }
};
 
// ================================== BOMB ==================================
const spawnBomb = () => {
    const bomb = createElement("bomb", "Images/bomb.png");
    bomb.style.left = `${playerInfo.posX}px`;
    bomb.style.top = `${playerInfo.posY}px`;
 
    setTimeout(() => {
        bomb.remove();
        explodeBomb(parseInt(bomb.style.left), parseInt(bomb.style.top));
    }, BOMB_TIMER);
};
 
const getExplosionPoints = (centerX, centerY, range) => {
    const points = [{ x: centerX, y: centerY }];
 
    for (let i = 1; i <= range + 1; i++) {
        points.push({ x: centerX,              y: centerY - TILE_SIZE * i }); // up
        points.push({ x: centerX,              y: centerY + TILE_SIZE * i }); // down
        points.push({ x: centerX - TILE_SIZE * i, y: centerY });              // left
        points.push({ x: centerX + TILE_SIZE * i, y: centerY });              // right
    }
 
    return points;
};
 
const explodeBomb = (centerX, centerY) => {
    const points = getExplosionPoints(centerX, centerY, playerScore.tnt);
 
    points.forEach(({ x, y }) => {
        const vfx = createElement("explosion", "Images/explosion.png");
        vfx.style.left = `${x}px`;
        vfx.style.top = `${y}px`;
 
        setTimeout(() => vfx.remove(), 1000);
 
        applyExplosionDamage(x, y);
    });
};
 
const applyExplosionDamage = (x, y) => {
    // Damage to player
    if (x === playerInfo.posX && y === playerInfo.posY) {
        decreaseHeart(playerInfo, playerEl);
    }
 
    // Damage to wall
    const wall = getObjectTouch(x, y, wallBricks);
    if (wall) {
        updateScore(1, 0, 0);
        spawnItem(Math.floor(Math.random() * ITEM_LIST.length), x, y);
        wallBricks.splice(wallBricks.indexOf(wall), 1);
        wall.remove();
    }
 
    // Damage to enemy
    const enemy = getEnemy(x, y);
    if (enemy) {
        decreaseHeart(enemy, enemy.element);
        if (enemy.heart < 1) {
            enemy.element.remove();
            enemies.splice(enemies.indexOf(enemy), 1);
        }
    }
};
 
// ================================== ENEMY ==================================
const spawnEnemies = () => {
    for (let i = 0; i < playerInfo.level; i++) {
        const enemy = {
            element: createElement("dog", "Images/dog_down.png"),
            posX: TILE_SIZE * 4,
            posY: TILE_SIZE * 4,
            canMove: true,
            heart: 3,
            isInvincible: false,
        };
 
        // Find a valid spawn position away from the player's start
        while (
            !canMoveTo(enemy.posX, enemy.posY) ||
            (enemy.posX === TILE_SIZE && enemy.posY === TILE_SIZE)
        ) {
            enemy.posX = (Math.floor(Math.random() * 7) + 4) * TILE_SIZE;
            enemy.posY = (Math.floor(Math.random() * 7) + 4) * TILE_SIZE;
        }
 
        enemy.element.style.left = `${enemy.posX}px`;
        enemy.element.style.top = `${enemy.posY}px`;
        enemies.push(enemy);
    }
};
 
const getNextMove = (start, target) => {
    const speed = TILE_SIZE;
    const directions = [
        { x: 0,      y: -speed },
        { x: 0,      y:  speed },
        { x: -speed, y: 0 },
        { x:  speed, y: 0 },
    ];
 
    let bestMove = { x: start.posX, y: start.posY };
    let minDistance = Infinity;
 
    if (!start.canMove) return bestMove;
 
    directions.forEach(({ x: dx, y: dy }) => {
        const nextX = start.posX + dx;
        const nextY = start.posY + dy;
 
        if (!canMoveTo(nextX, nextY)) return;
 
        // Euclidean distance toward player
        const dist = Math.hypot(nextX - target.posX, nextY - target.posY);
        if (dist < minDistance) {
            minDistance = dist;
            bestMove = { x: nextX, y: nextY };
        }
    });
 
    start.canMove = false;
    const delay = ((enemies.indexOf(start) + 2) * 1000) / 2;
    setTimeout(() => { start.canMove = true; }, delay);
 
    return bestMove;
};
 
const enemyMove = (enemy) => {
    const { x, y } = getNextMove(enemy, playerInfo);
    enemy.posX = x;
    enemy.posY = y;
    enemy.element.style.left = `${x}px`;
    enemy.element.style.top = `${y}px`;
 
    if (x === playerInfo.posX && y === playerInfo.posY) {
        decreaseHeart(playerInfo, playerEl);
    }
};
 
// ================================== MAP GENERATION ==================================
const generateWalls = () => {
    for (let x = 2; x < 10; x++) {
        for (let y = 2; y < 8; y++) {
            if (canMoveTo(x * TILE_SIZE, y * TILE_SIZE) && Math.random() < WALL_SPAWN_CHANCE) {
                const wall = createElement("wall", "Images/wall.png");
                wall.style.left = `${x * TILE_SIZE}px`;
                wall.style.top = `${y * TILE_SIZE}px`;
                wallBricks.push(wall);
            }
        }
    }
};
 
generateWalls();
 
// ================================== INPUT ================================== 
document.addEventListener("keydown", (e) => {
    if (gameState.isGameOver || !gameState.isPlayed || playerInfo.isFrozen) return;

    let nextX = playerInfo.posX;
    let nextY = playerInfo.posY;

    if (e.key === 'ArrowUp' || e.key === 'w') {
        nextY -= TILE_SIZE;
        playerEl.src = 'Images/char_up.png';
    } else if (e.key === 'ArrowDown' || e.key === 's') {
        nextY += TILE_SIZE;
        playerEl.src = 'Images/char_down.png';
    } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        nextX -= TILE_SIZE;
        playerEl.src = 'Images/char_left.png';
    } else if (e.key === 'ArrowRight' || e.key === 'd') {
        nextX += TILE_SIZE;
        playerEl.src = 'Images/char_right.png';
    }
    else if (e.key === ' ' || e.code === 'Space') {
        spawnBomb();
    }
    else if (e.key === 'Escape') {
        pause("game-panel");
    }

    if (canMoveTo(nextX, nextY)) {
        playerInfo.posX = nextX;
        playerInfo.posY = nextY;
    
        itemInspect(nextX, nextY);

        draw();
    }
});
 
// ================================== PANELS ==================================
const openPanel = (panelId) => {
    document.getElementById(panelId).style.display = "flex";
};
 
const closePanel = (panelId) => {
    document.getElementById(panelId).style.display = "none";
};
 
const pause = () => {
    gameState.isPlayed = false;
    openPanel("game-pause");
};
 
const returnGame = () => {
    closePanel("game-pause");
    gameState.isPlayed = true;
};
 
// ================================== DATA ==================================
const getData = () => JSON.parse(localStorage.getItem("history"));
 
const loadData = (data) => data.forEach((d) => history.push(d));
 
// ================================== GAME FLOW ==================================
const startGame = (event) => {
    event.preventDefault();
 
    const playerName = document.getElementById("name").value.trim();
    const playerLevel = document.getElementById("level").value;
 
    if (!playerName || !playerLevel || playerLevel === "-") return;
 
    playerInfo.name = playerName;
    playerInfo.level = Number(playerLevel);
    gameState.isPlayed = true;
 
    const savedData = getData();
    if (savedData) loadData(savedData);
 
    document.getElementById("player-name").innerHTML = playerInfo.name;
 
    welcomeScreen.style.display = "none";
    gamePanel.style.display = "flex";
 
    spawnEnemies();
};
 
const gameOver = () => {
    gameState.isGameOver = true;
    gameState.isPlayed = false;
 
    document.getElementById("timer-final").innerHTML = convertTimeToText();
    drawScoreBar("-final");
 
    openPanel("game-over");
};
 
const printLeaderboard = () => {
    closePanel("game-over");
    openPanel("leaderboards");
 
    const rows = history
        .map(
            (d) => `<tr>
                <td>${d.name}</td>
                <td>${d.time}</td>
                <td>${d.walls}</td>
                <td>${d.tnt}</td>
                <td>${d.ice}</td>
            </tr>`
        )
        .join("");
 
    document.getElementById("history-list").innerHTML = rows;
};
 
const saveScore = () => {
    const data = {
        name: playerInfo.name,
        time: convertTimeToText(),
        walls: playerScore.walls,
        tnt: playerScore.tnt,
        ice: playerScore.ice,
    };
 
    history.push(data);
    localStorage.setItem("history", JSON.stringify(history));
    alert(`Berhasil menyimpan skor: ${data.name} — ${data.time}`);
};
 
const resetLeaderboard = () => {
    localStorage.clear();
    history.length = 0;
    printLeaderboard();
};
 
// ================================== TIMER ==================================
const timer = setInterval(() => {
    if (gameState.isPlayed) {
        timeLimit--;
        document.getElementById("timer").innerHTML = convertTimeToText();
    }
 
    if (timeLimit <= 0) {
        clearInterval(timer);
        gameState.isGameOver = true;
    }
}, 1000);
 
// ================================== GAME LOOP ==================================
const gameLoop = () => {
    if (gameState.isGameOver || playerInfo.heart < 1) {
        gameOver();
        return;
    }
 
    if (gameState.isPlayed) {
        enemies.forEach(enemyMove);
    }
 
    requestAnimationFrame(gameLoop);
};
 
requestAnimationFrame(gameLoop);
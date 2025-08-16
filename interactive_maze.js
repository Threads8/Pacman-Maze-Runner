const canvas = document.getElementById("mazeCanvas");
const ctx = canvas.getContext("2d");
const speedSlider = document.getElementById("speedSlider");
const algorithmSelect = document.getElementById("algorithmSelect");
const gridSizeInput = document.getElementById("gridSizeInput");
const statsDisplay = document.getElementById("stats");

let rows = 12, cols = 12;
let cellSize = canvas.width / cols;
let grid = [];
let visited = [];
let start = [0, 0];
let end = [rows - 1, cols - 1];

function createGrid() {
    grid = Array.from({ length: rows }, () => Array(cols).fill(1));
    visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    drawGrid();
}

function drawGrid(path = [], exploredOrder = []) {
    // Fill background as dark path area
    ctx.fillStyle = "#10141c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Pac-Man style walls: blue rounded squares
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            if (grid[i][j] === 0) {
                drawRoundedRect(
                    j * cellSize + cellSize * 0.03, i * cellSize + cellSize * 0.03,
                    cellSize * 0.94, cellSize * 0.94, cellSize * 0.28,
                    "#1976d2"
                );
                ctx.shadowColor = "#2ebcff";
                ctx.shadowBlur = 10;
                drawRoundedRect(
                    j * cellSize + cellSize * 0.20, i * cellSize + cellSize * 0.20,
                    cellSize * 0.6, cellSize * 0.6, cellSize * 0.19,
                    "#3ec7fd"
                );
                ctx.shadowBlur = 0;
            }
        }
    }

    // Draw explored cells as blue glowing dots (for Pac-Man "ghostly" effect)
    for (let i = 0; i < exploredOrder.length; i++) {
        let [x, y] = exploredOrder[i];
        let alpha = 0.14 + 0.57 * (i / exploredOrder.length);
        ctx.fillStyle = `rgba(50,195,250,${alpha})`;
        drawCircleCentered(y * cellSize + cellSize/2, x * cellSize + cellSize/2, cellSize * 0.22);
    }

    // Draw the shortest path as orange dots
    for (let [x, y] of path) {
        ctx.fillStyle = "#ffa500";
        drawCircleCentered(y * cellSize + cellSize/2, x * cellSize + cellSize/2, cellSize * 0.28);
    }

    // Draw Pac-Man (start) as yellow mouth
    drawPacMan(
        start[1] * cellSize + cellSize / 2,
        start[0] * cellSize + cellSize / 2,
        cellSize * 0.40
    );

    // End cell as white pellet
    ctx.fillStyle = "#fffad1";
    drawCircleCentered(end[1] * cellSize + cellSize / 2, end[0] * cellSize + cellSize / 2, cellSize * 0.15);

    // Faint white grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= rows; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(canvas.width, i * cellSize);
        ctx.stroke();
    }
    for (let j = 0; j <= cols; j++) {
        ctx.beginPath();
        ctx.moveTo(j * cellSize, 0);
        ctx.lineTo(j * cellSize, canvas.height);
        ctx.stroke();
    }
}

function drawRoundedRect(x, y, width, height, radius, fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
}

function drawCircleCentered(cx, cy, r) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
}

function drawPacMan(cx, cy, r) {
    let mouthAngle = 0.32 * Math.PI;
    ctx.fillStyle = "#ffef2e";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, mouthAngle, 2 * Math.PI - mouthAngle);
    ctx.closePath();
    ctx.fill();
    // Eye
    ctx.fillStyle = "#252525";
    ctx.beginPath();
    ctx.arc(cx + r * 0.25, cy - r * 0.43, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
}

// Search logic: BFS (shortest path) and DFS
const dirs = [[0,1],[1,0],[0,-1],[-1,0]];

function reconstructPath(parents, end) {
    let path = [];
    let curr = end.toString();
    while (parents[curr]) {
        path.push(parents[curr].pos);
        curr = parents[curr].parent;
    }
    return path.reverse();
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function DFS(x, y) {
    let explored = [];
    let found = false;
    let parents = {};
    let stack = [[x, y]];
    visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    parents[[x, y]] = null;
    while (stack.length && !found) {
        let [cx, cy] = stack.pop();
        if (visited[cx][cy]) continue;
        visited[cx][cy] = true;
        explored.push([cx, cy]);
        drawGrid([], explored);
        await sleep(Number(speedSlider.value));
        if (cx === end[0] && cy === end[1]) {
            found = true;
            break;
        }
        for (let [dx, dy] of dirs) {
            let nx = cx + dx, ny = cy + dy;
            if (nx >= 0 && ny >= 0 && nx < rows && ny < cols && !visited[nx][ny] && grid[nx][ny] === 1) {
                parents[[nx, ny]] = { parent: [cx, cy].toString(), pos: [nx, ny] };
                stack.push([nx, ny]);
            }
        }
    }
    let solutionPath = found ? [[end[0], end[1]]].concat(reconstructPath(parents, [end[0], end[1]])) : [];
    drawGrid(solutionPath, explored);
    showStats(solutionPath, explored);
    return found;
}

async function BFS(x, y) {
    let explored = [];
    let found = false;
    let parents = {};
    let queue = [[x, y]];
    visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    parents[[x, y]] = null;
    while (queue.length && !found) {
        let [cx, cy] = queue.shift();
        if (visited[cx][cy]) continue;
        visited[cx][cy] = true;
        explored.push([cx, cy]);
        drawGrid([], explored);
        await sleep(Number(speedSlider.value));
        if (cx === end[0] && cy === end[1]) {
            found = true;
            break;
        }
        for (let [dx, dy] of dirs) {
            let nx = cx + dx, ny = cy + dy;
            if (nx >= 0 && ny >= 0 && nx < rows && ny < cols && !visited[nx][ny] && grid[nx][ny] === 1) {
                parents[[nx, ny]] = { parent: [cx, cy].toString(), pos: [nx, ny] };
                queue.push([nx, ny]);
            }
        }
    }
    let solutionPath = found ? [[end[0], end[1]]].concat(reconstructPath(parents, [end[0], end[1]])) : [];
    drawGrid(solutionPath, explored);
    showStats(solutionPath, explored);
    return found;
}

function showStats(path, explored) {
    statsDisplay.innerText =
        `Path length: ${path.length}, States explored: ${explored.length}, Path found: ${path.length > 0 ? "Yes" : "No"}`;
}

// Maze editing: left-click toggles wall
canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const row = Math.floor(y / cellSize);
    const col = Math.floor(x / cellSize);
    if ((row === start[0] && col === start[1]) || (row === end[0] && col === end[1])) return;
    grid[row][col] = grid[row][col] === 1 ? 0 : 1;
    drawGrid();
});

document.getElementById("solveBtn").onclick = async () => {
    if (algorithmSelect.value === "dfs") {
        await DFS(start[0], start[1]);
    } else {
        await BFS(start[0], start[1]);
    }
};

document.getElementById("resetBtn").onclick = () => {
    createGrid();
    drawGrid();
    showStats([], []);
};

gridSizeInput.onchange = () => {
    rows = cols = Math.min(50, Math.max(5, Number(gridSizeInput.value)));
    cellSize = canvas.width / cols;
    end = [rows - 1, cols - 1];
    createGrid();
    drawGrid();
    showStats([], []);
};

window.onload = () => {
    createGrid();
    drawGrid();
    showStats([], []);
};

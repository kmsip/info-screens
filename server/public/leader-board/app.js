const socket = io();
socket.emit("auth", { role: "public" });

const leaderboardEl = document.getElementById("leaderboard");
const timerEl = document.getElementById("timer");
const modeEl = document.getElementById("race-mode");

socket.on("auth:success", () => {
    socket.emit("state:request");
});

socket.on("state:full", state => {
    updateMode(state.mode);
    renderLeaderboard(state.current);
});

socket.on("session:update", session => {
    renderLeaderboard(session);
});

socket.on("race:timer", seconds => {
    const m = String(Math.floor(seconds / 60)).padStart(2, "0");
    const s = String(seconds % 60).padStart(2, "0");
    timerEl.textContent = `${m}:${s}`;

    timerEl.classList.toggle("warn", seconds <= 30);
    timerEl.classList.toggle("urgent", seconds <= 10);
});

function updateMode(mode) {
    modeEl.textContent = mode.toUpperCase();
    modeEl.className = `header-mode ${mode}`;
}

function renderLeaderboard(session) {
    if (!session || !session.cars) return;

    leaderboardEl.innerHTML = "";

    const sorted = [...session.cars].sort(
        (a, b) => (a.fastestLap || Infinity) - (b.fastestLap || Infinity)
    );

    sorted.forEach((car, index) => {
        const row = document.createElement("div");
        row.className = "leaderboard-row" + (index === 0 ? " fastest" : "");

        row.innerHTML = `
            <div>#${car.number} ${car.driver}</div>
            <div>${car.fastestLap ? (car.fastestLap / 1000).toFixed(3) + "s" : "--.--"}</div>
        `;

        leaderboardEl.appendChild(row);
    });
}

// Fullscreen
document.getElementById("fs-btn").onclick = () => {
    document.documentElement.requestFullscreen();
};
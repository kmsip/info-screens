const socket = io();

const leaderboardEl = document.getElementById("leaderboard");
const timerEl = document.getElementById("timer");
const modeEl = document.getElementById("race-mode");

socket.on("state:full", state => {
    updateMode(state.raceMode);
    updateTimer(state.remainingTime);
    renderLeaderboard(state.leaderboard);
});

socket.on("race:timer", seconds => {
    updateTimer(seconds);
});

function updateTimer(seconds) {
    const s = Number(seconds) || 0;
    const m = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    timerEl.textContent = `${m}:${ss}`;

    timerEl.classList.toggle("warn", s <= 30 && s > 0);
    timerEl.classList.toggle("urgent", s <= 10 && s > 0);
}

function updateMode(mode) {
    const m = mode || "danger";
    modeEl.textContent = m.toUpperCase();
    modeEl.className = `header-mode ${m}`;
}

function renderLeaderboard(leaderboard) {
    if (!Array.isArray(leaderboard)) return;

    leaderboardEl.innerHTML = "";

    leaderboard.forEach((car, index) => {
        const row = document.createElement("div");
        row.className = "leaderboard-row" + (index === 0 ? " fastest" : "");

        row.innerHTML = `
            <div>#${car.carNumber} ${car.driver}</div>
            <div>${car.fastestLap ? car.fastestLap.toFixed(3) + "s" : "--.--"}</div>
        `;

        leaderboardEl.appendChild(row);
    });
}

// Fullscreen
document.getElementById("fs-btn").onclick = () => {
    document.documentElement.requestFullscreen();
};
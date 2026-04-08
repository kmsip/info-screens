const socket = io();
socket.emit("auth", { role: "public" });

socket.on("auth:success", () => {
    socket.emit("state:request");
});

socket.on("state:full", state => {
    updateLeaderboard(state.current);
    updateFlag(state.mode);
});

socket.on("session:update", session => {
    updateLeaderboard(session);
});

socket.on("race:timer", timer => {
    document.getElementById("timer").innerText = `Time Left: ${timer}s`;
});

function updateFlag(mode) {
    const div = document.getElementById("flag");
    const colors = {
        safe: "green",
        hazard: "yellow",
        danger: "red",
        finish: "black"
    };
    div.innerHTML = `<div class="flag" style="background:${colors[mode]}"></div>`;
}

function updateLeaderboard(session) {
    if (!session) return;
    const div = document.getElementById("board");

    const sorted = [...session.cars].sort((a, b) => (a.fastestLap || 999999) - (b.fastestLap || 999999));

    div.innerHTML = sorted.map(c => `
        <div class="row">
            Car ${c.number} — Fastest: ${c.fastestLap ? (c.fastestLap / 1000).toFixed(3) : "---"}s 
            — Laps: ${c.laps}
        </div>
    `).join("");
}
const fastest = state.leaderboard[0]?.fastestLap;

state.leaderboard.forEach(p => {
    const row = document.createElement("div");
    row.className = "leaderboard-row";

    if (p.fastestLap === fastest && fastest !== null) {
        row.classList.add("fastest");
    }

    row.innerHTML = `
        <span>#${p.carNumber} ${p.driver}</span>
        <span>${p.fastestLap ? p.fastestLap.toFixed(2) + "s" : "-"}</span>
    `;

    container.appendChild(row);
});
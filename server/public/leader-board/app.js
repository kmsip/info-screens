const leaderboardEl = document.getElementById("leaderboard");

const socket = io();

socket.emit("auth", {
    role: "observer",
    key: "OBSERVER_KEY" // muuda vastavaks env võtmekeseks
});

socket.on("state:full", (state) => {
    render(state.leaderboard || []);
});

function render(leaderboard) {
    leaderboardEl.innerHTML = "";

    if (!leaderboard.length) {
        leaderboardEl.innerHTML =
            '<div class="no-session">NO LAP DATA</div>';
        return;
    }

    leaderboard.forEach((row, index) => {
        const div = document.createElement("div");
        div.className = "leaderboard-row";

        if (index === 0 && row.fastestLap) {
            div.classList.add("fastest");
        }

        div.innerHTML = `
      <div>#${row.carNumber} ${row.driver}</div>
      <div>
        ${row.fastestLap ? row.fastestLap.toFixed(2) + "s" : "--"}
      </div>
    `;

        leaderboardEl.appendChild(div);
    });
}
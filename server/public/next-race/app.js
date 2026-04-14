const nextRaceEl = document.getElementById("next-race");

const socket = io();

socket.emit("auth", {
    role: "observer",
    key: "OBSERVER_KEY"
});

socket.on("state:full", (state) => {
    render(state.nextSession);
});

function render(session) {
    nextRaceEl.innerHTML = "";

    if (!session) {
        nextRaceEl.innerHTML =
            '<div class="no-session">NO UPCOMING RACE</div>';
        return;
    }

    const list = document.createElement("div");
    list.className = "driver-list";

    Object.entries(session.cars).forEach(([carNumber, car]) => {
        const row = document.createElement("div");
        row.className = "driver-row";

        row.innerHTML = `
      <div class="car-number">${carNumber}</div>
      <div class="driver-name">${car.driver}</div>
    `;

        list.appendChild(row);
    });

    nextRaceEl.appendChild(list);
}
const driversEl = document.getElementById("drivers");
let state = null;

const socket = io();

socket.emit("auth", {
    role: "observer",
    key: "OBSERVER_KEY" // muuda vastavaks env keyks
});

socket.on("state:full", (data) => {
    state = data;
    render();
});

function render() {
    driversEl.innerHTML = "";

    if (!state || !state.currentSession) {
        driversEl.innerHTML =
            '<div class="no-session">NO ACTIVE RACE</div>';
        return;
    }

    Object.entries(state.currentSession.cars).forEach(
        ([carNumber, car]) => {

            const btn = document.createElement("button");
            btn.className = "btn btn-large btn-full";
            btn.textContent = `${carNumber} – ${car.driver}`;
            btn.disabled = state.raceMode === "danger";

            btn.onclick = () => {
                socket.emit("lap:record", Number(carNumber));
            };

            driversEl.appendChild(btn);
        }
    );
}   
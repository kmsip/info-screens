const socket = io();

const driversEl = document.getElementById("drivers");

socket.on("state:full", (state) => {
    const session = state?.nextSession;

    driversEl.innerHTML = "";

    if (!session) {
        const justEnded = !state?.currentSession && !!state?.lastSession;
        driversEl.innerHTML = `
            <div class="no-session">
                ${justEnded ? "Proceed to the paddock" : "No upcoming races"}
            </div>
        `;
        return;
    }

    const cars = session.cars || {};

    Object.keys(cars)
        .sort((a, b) => Number(a) - Number(b))
        .forEach((carNumber) => {
        const row = document.createElement("div");
        row.className = "driver-row";

        row.innerHTML = `
            <div class="car-number">${carNumber}</div>
            <div class="driver-name">${cars[carNumber]?.driver ?? ""}</div>
        `;

        driversEl.appendChild(row);
    });
});

document.getElementById("fs-btn").onclick = () => {
    document.documentElement.requestFullscreen();
};
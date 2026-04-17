const socket = io();
socket.emit("auth", { role: "public" });

const driversEl = document.getElementById("drivers");

socket.on("auth:success", () => {
    socket.emit("next:request");
});

socket.on("session:update", session => {
    if (!session || !session.cars) return;

    driversEl.innerHTML = "";

    session.cars.forEach(car => {
        const row = document.createElement("div");
        row.className = "driver-row";

        row.innerHTML = `
            <div class="car-number">${car.number}</div>
            <div class="driver-name">${car.driver}</div>
        `;

        driversEl.appendChild(row);
    });
});

document.getElementById("fs-btn").onclick = () => {
    document.documentElement.requestFullscreen();
};
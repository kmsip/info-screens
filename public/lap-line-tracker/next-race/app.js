const socket = io();
socket.emit("auth", { role: "public" });

socket.on("auth:success", () => {
    socket.emit("next:request");
});

socket.on("session:update", session => {
    if (!session) return;
    document.getElementById("list").innerHTML = session.cars
        .map(c => `<div class="driver">${c.driver} — Car ${c.number}</div>`)
        .join("");
});
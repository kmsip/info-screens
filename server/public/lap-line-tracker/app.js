const socket = io();
socket.emit("auth", { role: "public" });

let ended = false;

socket.on("auth:success", () => {
    socket.emit("state:request");
});

socket.on("state:full", state => {
    renderButtons(state);
});

socket.on("session:update", session => {
    renderButtons({ current: session });
});

function renderButtons(state) {
    if (!state.current) return;

    const div = document.getElementById("buttons");
    div.innerHTML = "";

    if (state.current.ended) {
        document.getElementById("ended").style.display = "block";
        return;
    }

    state.current.cars.forEach(car => {
        const btn = document.createElement("button");
        btn.className = "car-btn";
        btn.innerText = car.number;
        btn.onclick = () => {
            socket.emit("lap:record", { car: car.number });
        };
        div.appendChild(btn);
    });
}
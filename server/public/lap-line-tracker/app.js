const socket = io();

/* ---------- DOM ---------- */

const authScreen = document.getElementById("auth-screen");
const app = document.getElementById("app");
const keyInput = document.getElementById("key");
const authError = document.getElementById("auth-error");
const buttonsContainer = document.getElementById("buttons");

/* ---------- AUTH ---------- */

function login() {
    const key = keyInput.value.trim();

    if (!key) return;

    socket.emit("auth", {
        role: "observer",
        key
    });
}

socket.on("auth:success", () => {
    authScreen.style.display = "none";
    app.style.display = "block";

    socket.emit("state:request");
});

socket.on("auth:error", () => {
    authError.textContent = "Invalid access key";
    keyInput.value = "";

    setTimeout(() => {
        authError.textContent = "";
    }, 1500);
});

/* ---------- STATE ---------- */

socket.on("state:full", state => {
    if (!state.current) {
        renderNoSession();
        return;
    }

    renderButtons(state.current);
});

socket.on("session:update", session => {
    if (!session) {
        renderNoSession();
        return;
    }

    renderButtons(session);
});

/* ---------- RENDER ---------- */

function renderNoSession() {
    buttonsContainer.innerHTML = `
        <div class="no-session">
            No active race session
        </div>
    `;
}

function renderButtons(session) {
    buttonsContainer.innerHTML = "";

    // Kui sessioon on lõppenud
    if (session.ended) {
        buttonsContainer.innerHTML = `
            <div class="no-session">
                Session ended
            </div>
        `;
        return;
    }

    session.cars.forEach(car => {
        const btn = document.createElement("button");

        btn.className = "btn btn-large btn-full";
        btn.textContent = car.number;

        btn.onclick = () => {
            socket.emit("lap:record", {
                car: car.number
            });
        };

        buttonsContainer.appendChild(btn);
    });
}
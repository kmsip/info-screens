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
    // Server exposes active race as `currentSession`
    if (!state.currentSession || state.raceMode === "danger" || state.raceMode === "finish") {
        renderNoSession();
        return;
    }

    renderButtons(state.currentSession, state.raceMode);
});

socket.on("session:update", session => {
    // `session:update` is broadcast as the *queue* of upcoming sessions (array).
    // Lap-line tracker cares about the active race, so just refresh full state.
    if (Array.isArray(session)) {
        socket.emit("state:request");
        return;
    }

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

function renderButtons(session, raceMode) {
    buttonsContainer.innerHTML = "";

    // Kui sessioon on lõppenud
    if (raceMode === "finish") {
        buttonsContainer.innerHTML = `
            <div class="no-session">
                Session ended
            </div>
        `;
        return;
    }

    const cars = session?.cars || {};

    Object.keys(cars).forEach((carNumber) => {
        const btn = document.createElement("button");

        btn.className = "btn btn-large btn-full";
        btn.textContent = carNumber;

        btn.onclick = () => {
            socket.emit("lap:record", {
                carNumber: Number(carNumber)
            });
        };

        buttonsContainer.appendChild(btn);
    });
}
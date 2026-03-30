const { raceManager, MODES } = require("./raceManager");

module.exports = function (io) {

    io.on("connection", (socket) => {

        console.log("Client connected:", socket.id);

        let isAuthenticated = false;

        // ----------------------
        // AUTH
        // ----------------------
        socket.on("auth:safety", (key) => {
            if (key === process.env.SAFETY_KEY) {
                isAuthenticated = true;
                socket.emit("auth:success");
                console.log("Safety official authenticated:", socket.id);
                socket.emit("state:full", raceManager.getRaceState());
            } else {
                setTimeout(() => {
                    socket.emit("auth:error", "Invalid key");
                }, 500);
            }
        });

        // ----------------------
        // STATE REQUEST
        // ----------------------
        socket.on("state:request", () => {
            socket.emit("state:full", raceManager.getRaceState());
        });

        // ----------------------
        // RACE CONTROL
        // ----------------------

        socket.on("race:start", () => {
            if (!isAuthenticated) return;

            raceManager.startRace();

            raceManager.startTimer((time) => {
                io.emit("race:timer", time);
            });

            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("mode:safe", () => {
            if (!isAuthenticated) return;

            raceManager.setRaceMode(MODES.SAFE);
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("mode:hazard", () => {
            if (!isAuthenticated) return;

            raceManager.setRaceMode(MODES.HAZARD);
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("mode:danger", () => {
            if (!isAuthenticated) return;

            raceManager.setRaceMode(MODES.DANGER);
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("race:finish", () => {
            if (!isAuthenticated) return;

            raceManager.finishRace();
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("session:end", () => {
            if (!isAuthenticated) return;

            raceManager.endSession();
            io.emit("state:full", raceManager.getRaceState());
        });

        // ----------------------
        // DISCONNECT
        // ----------------------

        socket.on("disconnect", () => {
            console.log("Client disconnected:", socket.id);
        });

    });

};
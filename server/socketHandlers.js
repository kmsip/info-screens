const { raceManager, MODES } = require("./raceManager");

module.exports = function (io) {

    io.on("connection", (socket) => {

        console.log("Client connected:", socket.id);

        socket.isAuthenticated = false;
        socket.role = null;

        // ----------------------
        // UNIFIED AUTH
        // ----------------------
        socket.on("auth", ({ role, key }) => {

            let validKey = null;

            if (role === "safety") {
                validKey = process.env.SAFETY_KEY;
            } else if (role === "receptionist") {
                validKey = process.env.RECEPTIONIST_KEY;
            } else if (role === "observer") {
                validKey = process.env.OBSERVER_KEY;
            }

            if (key === validKey) {
                socket.isAuthenticated = true;
                socket.role = role;

                console.log(`Authenticated ${role}:`, socket.id);

                socket.emit("auth:success");

                // Send initial data based on role
                if (role === "receptionist") {
                    socket.emit("session:update", raceManager.getSessions());
                } else {
                    socket.emit("state:full", raceManager.getRaceState());
                }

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
            if (!socket.isAuthenticated) return;
            socket.emit("state:full", raceManager.getRaceState());
        });

        // ----------------------
        // RACE CONTROL
        // ----------------------

        // Create session
        socket.on("session:create", () => {
            if (!socket.isAuthenticated || socket.role !== "receptionist") return;
            raceManager.createSession();
            io.emit("session:update", raceManager.getSessions());
        });

        // Delete session
        socket.on("session:delete", (sessionId) => {
            if (!socket.isAuthenticated || socket.role !== "receptionist") return;
            raceManager.deleteSession(sessionId);
            io.emit("session:update", raceManager.getSessions());
        });

        socket.on("race:start", () => {
            if (!socket.isAuthenticated || socket.role !== "safety") return;

            raceManager.startRace();

            raceManager.startTimer((time) => {
                io.emit("race:timer", time);
            });

            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("mode:safe", () => {
            if (!socket.isAuthenticated || socket.role !== "safety") return;

            raceManager.setRaceMode(MODES.SAFE);
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("mode:hazard", () => {
            if (!socket.isAuthenticated || socket.role !== "safety") return;

            raceManager.setRaceMode(MODES.HAZARD);
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("mode:danger", () => {
            if (!socket.isAuthenticated || socket.role !== "safety") return;

            raceManager.setRaceMode(MODES.DANGER);
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("race:finish", () => {
            if (!socket.isAuthenticated || socket.role !== "safety") return;

            raceManager.finishRace();
            io.emit("state:full", raceManager.getRaceState());
        });

        socket.on("session:end", () => {
            if (!socket.isAuthenticated || socket.role !== "safety") return;

            raceManager.endSession();
            io.emit("state:full", raceManager.getRaceState());
        });

        // ----------------------
        // DRIVER MANAGEMENT
        // ----------------------

        // Add driver
        socket.on("driver:add", ({ sessionId, driverName }) => {
            if (!socket.isAuthenticated || socket.role !== "receptionist") return;
            try {
                raceManager.addDriver(sessionId, driverName);
                io.emit("session:update", raceManager.getSessions());
            } catch (err) {
                socket.emit("error", err.message);
            }
        });

        // Edit driver
        socket.on("driver:edit", ({ sessionId, oldName, newName }) => {
            if (!socket.isAuthenticated || socket.role !== "receptionist") return;
            try {
                raceManager.editDriver(sessionId, oldName, newName);
                io.emit("session:update", raceManager.getSessions());
            } catch (err) {
                socket.emit("error", err.message);
            }
        });

        // Remove driver
        socket.on("driver:remove", ({ sessionId, driverName }) => {
            if (!socket.isAuthenticated || socket.role !== "receptionist") return;
            raceManager.removeDriver(sessionId, driverName);
            io.emit("session:update", raceManager.getSessions());
        });

        // ----------------------
        // DISCONNECT
        // ----------------------

        socket.on("disconnect", () => {
            console.log("Client disconnected:", socket.id);
        });

    });

};
const { raceManager, MODES } = require("./raceManager");

module.exports = function (io) {

    io.on("connection", (socket) => {

        console.log("Client connected:", socket.id);

        socket.isAuthenticated = false;
        socket.role = null;

        socket.emit("state:full", raceManager.getRaceState());
        socket.emit("session:update", raceManager.getSessions());

        // ----------------------
        // UNIFIED AUTH
        // ----------------------
        socket.on("auth", (data) => {

            if (socket.isAuthenticated) return;

            if (!data || !data.role || !data.key) {
                setTimeout(() => {
                    socket.emit("auth:error", "Invalid request");
                }, 500);
                return;
            }

            const { role, key } = data;
            const validKey = getKeyForRole(role);

            if (key === validKey) {
                socket.isAuthenticated = true;
                socket.role = role;

                console.log(`Authenticated ${role}:`, socket.id);

                socket.emit("auth:success");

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
            if (!requireRole(socket, "receptionist")) return;
            raceManager.createSession();
            io.emit("session:update", raceManager.getSessions());
        });

        // Delete session
        socket.on("session:delete", (sessionId) => {
            if (!requireRole(socket, "receptionist")) return;
            raceManager.deleteSession(sessionId);
            io.emit("session:update", raceManager.getSessions());
        });

        socket.on("race:start", () => {
            if (!requireRole(socket, "safety")) return;

            if (raceManager.currentSession) {
                socket.emit("error", "Race already running");
                console.error("Race already running");
                return;
            }

            if (!raceManager.getSessions().length) {
                socket.emit("error", "No sessions available");
                console.error("No sessions available");
                return;
            }

            raceManager.startRace();

            io.emit("session:update", raceManager.getSessions());

            raceManager.startTimer((time) => {
                io.emit("race:timer", time);
                broadcastState();
            });

            broadcastState();
        });

        socket.on("mode:safe", () => {
            if (!requireRole(socket, "safety")) return;

            raceManager.setRaceMode(MODES.SAFE);
            broadcastState();
        });

        socket.on("mode:hazard", () => {
            if (!requireRole(socket, "safety")) return;

            raceManager.setRaceMode(MODES.HAZARD);
            broadcastState();
        });

        socket.on("mode:danger", () => {
            if (!requireRole(socket, "safety")) return;

            raceManager.setRaceMode(MODES.DANGER);
            broadcastState();
        });

        socket.on("race:finish", () => {
            if (!requireRole(socket, "safety")) return;

            raceManager.finishRace();
            broadcastState();
        });

        socket.on("session:end", () => {
            if (!requireRole(socket, "safety")) return;

            raceManager.endSession();
            broadcastState();
        });

        // ----------------------
        // DRIVER MANAGEMENT
        // ----------------------

        // Add driver
        socket.on("driver:add", ({ sessionId, driverName, carNumber }) => {
            if (!requireRole(socket, "receptionist")) return;
            try {
                raceManager.addDriver(sessionId, driverName, carNumber);
                io.emit("session:update", raceManager.getSessions());
            } catch (err) {
                socket.emit("error", err.message);
                console.error(err);
            }
        });

        // Edit driver
        socket.on("driver:edit", ({ sessionId, oldName, newName }) => {
            if (!requireRole(socket, "receptionist")) return;
            try {
                raceManager.editDriver(sessionId, oldName, newName);
                io.emit("session:update", raceManager.getSessions());
            } catch (err) {
                socket.emit("error", err.message);
                console.error(err);
            }
        });

        // Remove driver
        socket.on("driver:remove", ({ sessionId, driverName }) => {
            if (!requireRole(socket, "receptionist")) return;
            raceManager.removeDriver(sessionId, driverName);
            io.emit("session:update", raceManager.getSessions());
        });

        // ----------------------
        // LAP RECORD
        // ----------------------

        socket.on("lap:record", (data) => {
            if (!requireRole(socket, "observer")) return;

            const carNumber = typeof data === "number" ? data : data.carNumber;

            if (!carNumber) {
                socket.emit("error", "Invalid car number");
                return;
            }

            raceManager.recordLap(carNumber);
            broadcastState();
        });

        // ----------------------
        // DISCONNECT
        // ----------------------

        socket.on("disconnect", () => {
            console.log("Client disconnected:", socket.id);
        });

    });

    function getKeyForRole(role) {
        switch (role) {
            case "safety": return process.env.SAFETY_KEY;
            case "receptionist": return process.env.RECEPTIONIST_KEY;
            case "observer": return process.env.OBSERVER_KEY;
            default: return null;
        }
    }

    function broadcastState() {
        io.emit("state:full", raceManager.getRaceState());
    }

    function requireRole(socket, role) {
        return socket.isAuthenticated && socket.role === role;
    }

    // Resume an in-progress race timer after server restarts.
    raceManager.resumeTimerIfNeeded((time) => {
        io.emit("race:timer", time);
        broadcastState();
    });

};
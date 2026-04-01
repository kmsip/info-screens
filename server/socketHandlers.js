const { raceManager, MODES } = require("./raceManager");

// get the safety official access key from environment variables
const SAFETY_KEY = process.env.SAFETY_KEY;

module.exports = function (io) {

    io.on("connection", (socket) => {

        console.log("Client connected:", socket.id);

        socket.on("disconnect", () => {
            console.log("Client disconnected:", socket.id);
        });

        // Temporary test event to verify Socket.IO connection between client and server
        // Emits a sample "race:update" message to all connected clients
        socket.on("test", () => {
            console.log("Test event received");

            io.emit("race:update", {
                message: "Socket works!"
            });
        });

        // temporary test event to check flag and countdown displays are working
        socket.on("test:mode", (mode) => {
            console.log("test:mode received:", mode);
            io.emit("state:full", { raceMode: mode });
        });

        // verify the safety official access key before allowing race control
        // waits 500ms before responding if the key is wrong, as required by the spec
        socket.on("auth:safety", (key, callback) => {
            setTimeout(() => {
                if (key === SAFETY_KEY) {
                    callback({ success: true });
                } else {
                    callback({ success: false, message: "Invalid access key" });
                }
            }, 500);
        });

        // send the full current race state to a newly connected client
        socket.on("state:request", () => {
            socket.emit("state:full", raceManager.getRaceState());
        });

        // start the race - moves first session to current, sets mode to safe, starts timer
        socket.on("race:start", () => {
            raceManager.startRace();
            io.emit("state:full", raceManager.getRaceState());
        });

        // set race mode to safe - broadcasts green flag to all displays
        socket.on("mode:safe", () => {
            raceManager.setRaceMode(MODES.SAFE);
            io.emit("state:full", raceManager.getRaceState());
        });

        // set race mode to hazard - broadcasts yellow flag to all displays
        socket.on("mode:hazard", () => {
            raceManager.setRaceMode(MODES.HAZARD);
            io.emit("state:full", raceManager.getRaceState());
        });

        // set race mode to danger - broadcasts red flag to all displays
        socket.on("mode:danger", () => {
            raceManager.setRaceMode(MODES.DANGER);
            io.emit("state:full", raceManager.getRaceState());
        });

        // finish the race - sets mode to finish, cannot be changed after this point
        socket.on("race:finish", () => {
            raceManager.finishRace();
            io.emit("state:full", raceManager.getRaceState());
        });

        // end the session - clears current session, sets mode to danger, queues next session
        socket.on("session:end", () => {
            raceManager.endSession();
            io.emit("state:full", raceManager.getRaceState());
        });


    });

    // broadcast the remaining race time to all clients every second
    setInterval(() => {
        if (raceManager.remainingTime > 0) {
            io.emit("race:timer", raceManager.remainingTime);
        }
    }, 1000);

};
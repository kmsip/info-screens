require("dotenv").config();

if (!process.env.SAFETY_KEY || !process.env.RECEPTIONIST_KEY || !process.env.OBSERVER_KEY) {
    console.error("Missing environment variables!");
    process.exit(1);
}

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const setupSockets = require("./socketHandlers");

// ----------------------
// CREATE APP + SERVER
// ----------------------
const app = express();
const server = http.createServer(app);

// ----------------------
// SOCKET.IO SETUP
// ----------------------
const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

// Attach your socket logic
setupSockets(io);

// ----------------------
// MIDDLEWARE
// ----------------------

// Serve static files (VERY IMPORTANT for test.html)
app.use(express.static("public"));

// ----------------------
// ROUTES
// ----------------------

app.get("/", (req, res) => {
    res.send("Racetrack server is running");
});

// ----------------------
// START SERVER
// ----------------------

const PORT = 3000;

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});
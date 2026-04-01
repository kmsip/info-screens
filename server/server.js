const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");


const setupSockets = require("./socketHandlers");

// check that the safety official access key is set before starting the server
const SAFETY_KEY = process.env.SAFETY_KEY;

if (!SAFETY_KEY) {
    console.error("ERROR: SAFETY_KEY environment variable is not set.");
    console.error("Usage: SAFETY_KEY=yourkey npm start");
    process.exit(1);
}

// create express app
const app = express();

// create HTTP server
const server = http.createServer(app);

// create socket.io server
const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

// serve the safety official interfaces as static files
app.use("/race-control", express.static(path.join(__dirname, "../public/race-control")));
app.use("/race-flags", express.static(path.join(__dirname, "../public/race-flags")));
app.use("/race-countdown", express.static(path.join(__dirname, "../public/race-countdown")));

// when a client connects
io.on("connection", (socket) => {
    console.log("A client connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
    });
});

// simple test route
app.get("/", (req, res) => {
    res.send("Racetrack server is running");
});

setupSockets(io);

// start server
const PORT = 3000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const setupSockets = require("./socketHandlers");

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
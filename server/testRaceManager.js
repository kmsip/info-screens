const raceManager = require("./raceManager");

const session = raceManager.createSession();

raceManager.addDriver(session.id, "Alice");
raceManager.addDriver(session.id, "Bob");

raceManager.startRace();

console.log(raceManager.getRaceState());
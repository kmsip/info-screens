const MODES = {
    SAFE: "safe",
    HAZARD: "hazard",
    DANGER: "danger",
    FINISH: "finish"
};

const fs = require("fs");
const path = require("path");

const PERSIST_PATH = path.join(__dirname, "raceState.json");

class RaceManager {
    constructor() {
        this.sessions = [];            // upcoming race sessions
        this.currentSession = null;    // race currently running
        this.lastSession = null;       // previous race

        this.raceMode = MODES.DANGER;
        this.raceTimer = null;
        this.remainingTime = 0;
        this.lastTickAt = null;

        this.maxCars = 8;

        this.loadState();
        this.applyElapsedTime();
    }

    loadState() {
        try {
            if (!fs.existsSync(PERSIST_PATH)) return;
            const raw = fs.readFileSync(PERSIST_PATH, "utf8");
            if (!raw) return;

            const data = JSON.parse(raw);

            this.sessions = Array.isArray(data.sessions) ? data.sessions : [];
            this.currentSession = data.currentSession ?? null;
            this.lastSession = data.lastSession ?? null;
            this.raceMode = data.raceMode ?? MODES.DANGER;
            this.remainingTime = Number(data.remainingTime) || 0;
            this.lastTickAt = typeof data.lastTickAt === "number" ? data.lastTickAt : null;
        } catch (e) {
            // If state is corrupt, fall back to defaults rather than crashing.
            this.sessions = [];
            this.currentSession = null;
            this.lastSession = null;
            this.raceMode = MODES.DANGER;
            this.remainingTime = 0;
            this.lastTickAt = null;
        }
    }

    saveState() {
        const data = {
            sessions: this.sessions,
            currentSession: this.currentSession,
            lastSession: this.lastSession,
            raceMode: this.raceMode,
            remainingTime: this.remainingTime,
            lastTickAt: this.lastTickAt
        };

        try {
            fs.writeFileSync(PERSIST_PATH, JSON.stringify(data, null, 2), "utf8");
        } catch (e) {
            // best-effort persistence; ignore write errors
        }
    }

    applyElapsedTime() {
        // Resume countdown based on wall-clock time since last tick.
        if (!this.currentSession) return;
        if (!this.lastTickAt) return;
        if (this.raceMode === MODES.FINISH) return;
        if (!this.remainingTime || this.remainingTime <= 0) return;

        const elapsedSeconds = Math.floor((Date.now() - this.lastTickAt) / 1000);
        if (elapsedSeconds <= 0) return;

        this.remainingTime = Math.max(0, this.remainingTime - elapsedSeconds);

        if (this.remainingTime <= 0) {
            this.finishRace();
        }

        this.lastTickAt = Date.now();
        this.saveState();
    }

    // ----------------------
    // SESSION MANAGEMENT
    // ----------------------

    createSession() {
        const session = {
            id: Date.now(),
            drivers: [],
            cars: {}
        };

        this.sessions.push(session);
        this.saveState();
        return session;
    }

    deleteSession(sessionId) {
        this.sessions = this.sessions.filter(s => s.id !== sessionId);
        this.saveState();
    }

    getSessions() {
        return this.sessions;
    }

    getNextSession() {
        return this.sessions.length > 0 ? this.sessions[0] : null;
    }

    // ----------------------
    // DRIVER MANAGEMENT
    // ----------------------

    addDriver(sessionId, driverName, preferredCarNumber) {
        const session = this.sessions.find(s => s.id === sessionId);
        if (!session) return;

        if (session.drivers.includes(driverName)) {
            throw new Error("Driver name must be unique");
        }

        if (session.drivers.length >= this.maxCars) {
            throw new Error("Maximum drivers reached");
        }

        session.drivers.push(driverName);

        // assign a car number
        const carNumber = this.getCarAssignment(session, preferredCarNumber);
        session.cars[carNumber] = {
            driver: driverName,
            laps: 0,
            fastestLap: null,
            lastCrossTime: null
        };

        this.saveState();
        return carNumber;
    }

    getCarAssignment(session, preferredCarNumber) {
        if (preferredCarNumber != null) {
            const n = Number(preferredCarNumber);
            if (!Number.isFinite(n) || n < 1 || n > this.maxCars) {
                throw new Error("Invalid car number");
            }
            if (session.cars[n]) {
                throw new Error("Car already assigned");
            }
            return n;
        }

        for (let i = 1; i <= this.maxCars; i++) {
            if (!session.cars[i]) {
                return i;
            }
        }
    }

    editDriver(sessionId, oldName, newName) {
        const session = this.sessions.find(s => s.id === sessionId);
        if (!session) return;

        if (session.drivers.includes(newName)) {
            throw new Error("Driver name must be unique");
        }

        const index = session.drivers.indexOf(oldName);
        if (index === -1) return;

        // update driver list
        session.drivers[index] = newName;

        // update car assignment
        for (const carNumber in session.cars) {
            if (session.cars[carNumber].driver === oldName) {
                session.cars[carNumber].driver = newName;
            }
        }

        this.saveState();
    }

    removeDriver(sessionId, driverName) {
        const session = this.sessions.find(s => s.id === sessionId);
        if (!session) return;

        session.drivers = session.drivers.filter(d => d !== driverName);

        // remove from cars
        for (const carNumber in session.cars) {
            if (session.cars[carNumber].driver === driverName) {
                delete session.cars[carNumber];
            }
        }

        this.saveState();
    }

    getCurrentSessionDrivers() {
        if (!this.currentSession) return [];

        return Object.entries(this.currentSession.cars).map(([carNumber, data]) => ({
            carNumber: Number(carNumber),
            driver: data.driver
        }));
    }

    // ----------------------
    // RACE CONTROL
    // ----------------------

    startRace() {
        if (this.sessions.length === 0) return;

        this.currentSession = this.sessions.shift();
        this.raceMode = MODES.SAFE;

        const raceLength =
            process.env.NODE_ENV === "dev" ? 60 : 600;

        this.remainingTime = raceLength;
        this.lastTickAt = Date.now();

        this.saveState();
    }

    setRaceMode(mode) {
        if (this.raceMode === MODES.FINISH) return;
        this.raceMode = mode;
        this.saveState();
    }

    finishRace() {
        if (this.raceTimer) {
            clearInterval(this.raceTimer);
            this.raceTimer = null;
        }

        this.raceMode = MODES.FINISH;
        this.saveState();
    }

    endSession() {
        if (this.raceTimer) {
            clearInterval(this.raceTimer);
            this.raceTimer = null;
        }

        this.lastSession = JSON.parse(JSON.stringify(this.currentSession));
        this.currentSession = null;
        this.raceMode = MODES.DANGER;
        this.remainingTime = 0;
        this.lastTickAt = null;
        this.saveState();
    }

    // ----------------------
    // LAP TRACKING
    // ----------------------

    recordLap(carNumber) {
        if (!this.currentSession) return;
        if (this.raceMode === MODES.DANGER) return;

        const car = this.currentSession.cars[carNumber];
        if (!car) return;

        const now = Date.now();

        if (car.lastCrossTime) {
            const lapTime = (now - car.lastCrossTime) / 1000;

            if (!car.fastestLap || lapTime < car.fastestLap) {
                car.fastestLap = lapTime;
            }
        }

        car.lastCrossTime = now;
        car.laps += 1;

        this.saveState();
    }

    // ----------------------
    // TIMER
    // ----------------------

    startTimer(onTick) {
        if (this.raceTimer) {
            clearInterval(this.raceTimer);
        }

        this.raceTimer = setInterval(() => {
            this.remainingTime = Math.max(0, this.remainingTime - 1);
            this.lastTickAt = Date.now();

            if (onTick) {
                onTick(this.remainingTime);
            }

            if (this.remainingTime <= 0) {
                clearInterval(this.raceTimer);
                this.finishRace();
            }

            this.saveState();
        }, 1000);
    }

    resumeTimerIfNeeded(onTick) {
        const shouldRun =
            !!this.currentSession &&
            this.raceMode !== MODES.FINISH &&
            this.raceMode !== MODES.DANGER &&
            this.remainingTime > 0;

        if (!shouldRun) return false;
        if (this.raceTimer) return true;

        this.startTimer(onTick);
        return true;
    }


    // ----------------------
    // LEADERBOARD
    // ----------------------

    getLeaderboard() {
        if (!this.currentSession) return [];

        const cars = Object.entries(this.currentSession.cars);

        return cars
            .map(([carNumber, data]) => ({
                carNumber: Number(carNumber),
                driver: data.driver,
                fastestLap: data.fastestLap,
                laps: data.laps
            }))
            .sort((a, b) => {
                if (!a.fastestLap) return 1;
                if (!b.fastestLap) return -1;
                return a.fastestLap - b.fastestLap;
            });
    }

    // ----------------------
    // RACESTATE
    // ----------------------

    getRaceState() {
        return {
            raceMode: this.raceMode,
            remainingTime: this.remainingTime,
            currentSession: this.currentSession,
            nextSession: this.getNextSession(),
            lastSession: this.lastSession,
            leaderboard: this.getLeaderboard()
        };
    }

    // ----------------------
    // DEBUG
    // ----------------------

    reset() {
        this.sessions = [];
        this.currentSession = null;
        this.lastSession = null;
        this.raceMode = MODES.DANGER;
        this.remainingTime = 0;
        this.lastTickAt = null;
        this.saveState();
    }

}

module.exports = {
    raceManager: new RaceManager(),
    MODES
};
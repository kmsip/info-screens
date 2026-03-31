const MODES = {
    SAFE: "safe",
    HAZARD: "hazard",
    DANGER: "danger",
    FINISH: "finish"
};

class RaceManager {
    constructor() {
        this.sessions = [];            // upcoming race sessions
        this.currentSession = null;    // race currently running
        this.lastSession = null;       // previous race

        this.raceMode = MODES.DANGER;
        this.raceTimer = null;
        this.remainingTime = 0;

        this.maxCars = 8;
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
        return session;
    }

    deleteSession(sessionId) {
        this.sessions = this.sessions.filter(s => s.id !== sessionId);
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

    addDriver(sessionId, driverName) {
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
        const carNumber = this.getNextAvailableCar(session);
        session.cars[carNumber] = {
            driver: driverName,
            laps: 0,
            fastestLap: null,
            lastCrossTime: null
        };

        return carNumber;
    }

    getNextAvailableCar(session) {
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

        this.startTimer();
    }

    setRaceMode(mode) {
        if (this.raceMode === MODES.FINISH) return;
        this.raceMode = mode;
    }

    finishRace() {
        if (this.raceTimer) {
            clearInterval(this.raceTimer);
            this.raceTimer = null;
        }

        this.raceMode = MODES.FINISH;
    }

    endSession() {
        if (this.raceTimer) {
            clearInterval(this.raceTimer);
            this.raceTimer = null;
        }

        this.lastSession = JSON.parse(JSON.stringify(this.currentSession));
        this.currentSession = null;
        this.raceMode = MODES.DANGER;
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

            if (onTick) {
                onTick(this.remainingTime);
            }

            if (this.remainingTime <= 0) {
                clearInterval(this.raceTimer);
                this.finishRace();
            }
        }, 1000);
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
    }

}

module.exports = {
    raceManager: new RaceManager(),
    MODES
};
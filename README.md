# BEACHSIDE RACETRACK INFO-SCREENS
---
## SHORT OVERVIEW

The Beachside Racetrack info-screens are a real-time racetrack management system built with Node.js and Socket.IO.

It allows different roles (receptionist, race control, lap tracker, observer screens) to interact with a live race environment, including:
- session management
- lap tracking
- race control (flags & timing)
- live leaderboard display

The system is designed to work across multiple devices on the same network.

---
## FEATURES

- Real-time communication using Socket.IO
- Role-based authentication (Receptionist, Safety Official, Lap-line Observer)
- Session and driver management
- Live race control (Safe / Hazard / Danger / Finish)
- Lap tracking with fastest lap calculation
- Automatic leaderboard sorting
- Countdown timer (10 min production / 1 min dev mode)
- Multi-device support (accessible via local network)
- Fullscreen display support for race screens

---
## INSTALLATION GUIDE

### 1. Clone the repository

```bash
git clone https://gitea.kood.tech/kaisamariesipelgas/info-screens
cd info-screens/server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create environment variables

**IMPORTANT!** The .env file is not included in the repository.

You must create it manually in the /server folder.

Create a file named .env:

```bash
SAFETY_KEY=your_safety_key
RECEPTIONIST_KEY=your_receptionist_key
OBSERVER_KEY=your_observer_key
```

These keys are used for authentication in the interfaces.

### 4. Start the server

Production mode (10 min race):

```bash
npm start
```
Development mode (1 min race):

```bash
npm run dev
```

---
## USAGE GUIDE

### Access the application

Open in browser: http://localhost:3000/

You will reach the application dashboard.

### Access from other devices

1. Find your local IP:
```bash
   ip a
```

2. Open on another device:

```bash
http://<your-ip>:3000
```

Both devices must be on the same network.

### Available interfaces

- **/front-desk** -> manage sessions and drivers
- **/lap-line-tracker** -> record laps
- **/leader-board** -> display race results
- **/next-race** -> display next race
- **/race-control** -> control race modes and timer
- **/race-countdown** -> fullscreen race countdown display
- **/race-flags** -> fullscreen flag display

### Authentication

Each interface requires a key from the .env file:

- Receptionist → RECEPTIONIST_KEY
- Safety Official → SAFETY_KEY
- Lap-line Observer → OBSERVER_KEY

---
## TROUBLESHOOTING

### 1. Server exits with "Missing environment variables"

Make sure you created a `.env` file in the `/server` folder with all required keys.

### 2. Cannot access from another device

- Make sure server is running on `0.0.0.0`
- Use your local IP instead of localhost
- Ensure both devices are on the same network
- Check firewall settings (port 3000)

### 3. Authentication not working

- Ensure correct key is entered
- Check `.env` values
- Verify frontend listens to `auth:error`

### 4. Timer is still 10 minutes in dev mode

Make sure you are running:

```bash
npm run dev
```
and that NODE_ENV=dev is set correctly.

---
## PROJECT STRUCTURE

```bash
.
├── README.md
├── package-lock.json
└── server
    ├── package-lock.json
    ├── package.json
    ├── public
    │   ├── front-desk
    │   │   ├── index.html
    │   │   ├── script.js
    │   │   └── style.css
    │   ├── index.html
    │   ├── lap-line-tracker
    │   │   ├── app.js
    │   │   ├── index.html
    │   │   └── styles.css
    │   ├── leader-board
    │   │   ├── app.js
    │   │   ├── index.html
    │   │   └── styles.css
    │   ├── next-race
    │   │   ├── app.js
    │   │   ├── index.html
    │   │   └── styles.css
    │   ├── race-control
    │   │   └── index.html
    │   ├── race-countdown
    │   │   └── index.html
    │   ├── race-flags
    │   │   └── index.html
    │   └── styles.css
    ├── raceManager.js
    ├── raceState.json
    ├── server.js
    └── socketHandlers.js
```

---
## CREATED BY

**Kaisa Marie Sipelgas** - Team Leader, Backend Server Management, Socket.IO

**Marleen Rohtla** - Frontend Race Control Interface and Race Flags Screen

**Aleksander Püüa** - Frontend Front-Desk Receptionist Interface

**Kairiin Jõemets** - Frontend Lap Tracker, Leaderboard Screen and Next Race functionalities

(With Help from LLMs)

Mentoring by **Viktor Veertee**

2026
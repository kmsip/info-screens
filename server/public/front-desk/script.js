let socket;
let currentSessions = [];

// --- Authentication ---
function handleLogin() {
    const enteredKey = document.getElementById('access-key').value;
    const errorEl = document.getElementById('login-error');

    // Initialize the connection
    socket = io();

    // Send the credentials immediately
    socket.emit("auth", {
        role: "receptionist",
        key: enteredKey
    });

    // Listen for the server's response
    socket.on("auth:success", () => {
        document.getElementById('auth-screen').style.display = 'none';
        document.getElementById('app').style.display = 'block';

        setupDashboardListeners();
    });

    socket.on("auth:error", (msg) => {
        errorEl.style.display = 'block';
        errorEl.textContent = msg;
        socket.disconnect();
    });
}

/**
 * DASHBOARD LOGIC
 * These only start working after successful authentication
 */
function setupDashboardListeners() {
    // Listen for data updates from the server
    socket.on('session:update', (sessions) => {
        currentSessions = sessions;
        renderSessions();
    });

    // Handle generic errors
    socket.on('error', (msg) => alert("Server Error: " + msg));

    // Request initial list of sessions
    socket.emit('get:all_sessions');
}



// --- Core Actions ---
function createSession() {
    socket.emit('session:create');
}

function removeSession(id) {
    if (confirm("Are you sure you want to delete this session?")) {
        socket.emit('session:delete', id);
    }
}

function addDriver(sessionId) {
    const input = document.getElementById(`input-${sessionId}`);
    const name = input.value.trim();

    if (!name) return;

    // Unique name validation
    const session = currentSessions.find(s => s.id === sessionId);
    if (session.drivers.includes(name)) {
        alert("Driver name must be unique within a session!");
        return;
    }

    socket.emit('driver:add', { sessionId, driverName: name });
    input.value = '';
}

function removeDriver(sessionId, driverName) {
    socket.emit('driver:remove', { sessionId, driverName });
}

// --- Edit Driver Logic ---
function openEditModal(sessionId, oldName) {
    document.getElementById('edit-modal').style.display = 'flex';
    document.getElementById('edit-name-input').value = oldName;
    document.getElementById('edit-session-id').value = sessionId;
    document.getElementById('edit-old-name').value = oldName;
}

function saveDriverEdit() {
    const sessionId = Number(document.getElementById('edit-session-id').value);
    const oldName = document.getElementById('edit-old-name').value;
    const newName = document.getElementById('edit-name-input').value.trim();

    if (newName && newName !== oldName) {
        socket.emit('driver:edit', { sessionId, oldName, newName });
    }
    closeEditModal();
}

function closeEditModal() {
    document.getElementById('edit-modal').style.display = 'none';
}

// --- UI Rendering ---
function renderSessions() {
    const list = document.getElementById('sessions-list');

    // Clear list
    list.innerHTML = '';

    // Empty state
    if (currentSessions.length === 0) {
        list.innerHTML = `<div class="no-session">No sessions scheduled</div>`;
        return;
    }

    currentSessions.forEach(session => {

        // Build driver rows
        const driversHtml = session.drivers.map((name, index) => `
            <div class="driver-row">

                <span class="car-number">#${index + 1}</span>
                <span class="driver-name">${name}</span>

                <div class="button-group">
                    <button class="btn btn-white"
                        onclick="openEditModal(${session.id}, '${name}')">
                        Edit
                    </button>

                    <button class="btn btn-red"
                        onclick="removeDriver(${session.id}, '${name}')">
                        Delete
                    </button>
                </div>

            </div>
        `).join('');

        // Session container
        const sessionCard = document.createElement('div');
        sessionCard.className = 'panel';

        sessionCard.innerHTML = `
            <div class="panel-title">
                Session ${session.id}
            </div>

            <div class="driver-list">
                ${driversHtml}
            </div>

            <div class="grid-2" style="margin-top: 16px;">
                <input 
                    class="input"
                    type="text"
                    id="input-${session.id}"
                    placeholder="Add driver name"
                />

                <button 
                    class="btn btn-green"
                    onclick="addDriver(${session.id})">
                    Add Driver
                </button>
            </div>

            <div style="margin-top: 16px;">
                <button 
                    class="btn btn-red btn-full"
                    onclick="removeSession(${session.id})">
                    Delete Session
                </button>
            </div>
        `;

        list.appendChild(sessionCard);
    });
}

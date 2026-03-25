let socket;
let currentSessions = [];

// --- Authentication ---
async function handleLogin() {
    const key = document.getElementById('access-key').value;
    const errorEl = document.getElementById('login-error');

    const response = await fetch('/api/verify-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key })
    });

    if (response.ok) {
        document.getElementById('auth-container').style.display = 'none';
        document.getElementById('dashboard').style.display = 'block';
        initSocket();
    } else {
        // Requirement: 500ms delay for wrong key
        setTimeout(() => {
            errorEl.style.display = 'block';
            document.getElementById('access-key').value = '';
        }, 500);
    }
}

// --- Socket.IO Logic ---
function initSocket() {
    socket = io();

    socket.on('session:update', (sessions) => {
        currentSessions = sessions;
        renderSessions();
    });

    socket.on('error', (msg) => alert("Error: " + msg));
}

// --- Core Actions ---
function createSession() {
    socket.emit('session:create');
}

function removeSession(id) {
    if(confirm("Delete this session?")) socket.emit('session:delete', id);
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
    list.innerHTML = currentSessions.length === 0 ? '<p>No sessions scheduled.</p>' : '';

    currentSessions.forEach(session => {
        const div = document.createElement('div');
        div.className = 'session-card';

        // Auto-assign car display (Index + 1)
        const driversHtml = session.drivers.map((name, index) => `
            <li>
                <span><strong>Car #${index + 1}:</strong> ${name}</span>
                <div class="actions">
                    <button class="btn-edit" onclick="openEditModal(${session.id}, '${name}')">Edit</button>
                    <button class="btn-del" onclick="removeDriver(${session.id}, '${name}')">x</button>
                </div>
            </li>
        `).join('');

        div.innerHTML = `
            <div class="session-header">
                <strong>Session ID: ${session.id}</strong>
                <button class="btn-danger-sm" onclick="removeSession(${session.id})">Delete Session</button>
            </div>
            <ul class="driver-list">${driversHtml}</ul>
            <div class="input-group">
                <input type="text" id="input-${session.id}" placeholder="New Driver Name">
                <button onclick="addDriver(${session.id})">Add</button>
            </div>
        `;
        list.appendChild(div);
    });
}
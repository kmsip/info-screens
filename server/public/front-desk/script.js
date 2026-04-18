let socket;
let currentSessions = [];
let isLocked = false;

// --- 1. AUTHENTICATION ---
function handleLogin() {
    const enteredKey = document.getElementById('auth-input').value;
    const errorEl = document.getElementById('auth-error');

    socket = io();

    socket.emit("auth", {
        role: "receptionist",
        key: enteredKey
    });

    socket.on("auth:success", () => {
        document.getElementById('auth-screen').style.display = 'none';
        document.getElementById('app').style.display = 'flex';
        setupDashboardListeners();
    });

    socket.on("auth:error", (msg) => {
        errorEl.textContent = msg;
        document.getElementById('auth-input').value = '';
        socket.disconnect();
    });
}

document.getElementById('auth-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
});

// --- 2. DASHBOARD LISTENERS ---
function setupDashboardListeners() {
    socket.on('state:full', (state) => {
        // Lock receptionist actions once the race is started (SAFE/HAZARD/DANGER/FINISH with active session)
        // or while an active/finished session exists on track.
        isLocked = !!state?.currentSession || (state?.raceMode && state.raceMode !== "danger");
        renderSessions();
    });

    socket.on('session:update', (sessions) => {
        currentSessions = sessions;
        renderSessions();
    });

    socket.on('error', (msg) => alert("Server Error: " + msg));

    socket.emit('state:request');
}

// --- 3. CORE ACTIONS ---

function createSession() {
    if (isLocked) return;
    socket.emit('session:create');
}

function removeSession(id) {
    if (isLocked) return;
    if(confirm("Delete this session?")) {
        socket.emit('session:delete', id);
    }
}

// Ühtlustatud funktsiooni nimi vastavalt sinu HTML-ile
function addNewDriverToFirstSession() {
    if (isLocked) return alert("Race is locked — cannot edit drivers right now.");
    const nameInput = document.getElementById('driver-name');
    const carInput = document.getElementById('car-number');
    const name = nameInput.value.trim();
    const carNumberRaw = carInput?.value?.trim();

    if (!name) return alert("Enter a name!");
    if (currentSessions.length === 0) return alert("Create a session first!");

    // Kasutame esimest sessiooni (nagu HTML-i nimi vihjab)
    const targetSessionId = currentSessions[0].id;
    
    socket.emit('driver:add', {
        sessionId: targetSessionId,
        driverName: name,
        carNumber: carNumberRaw ? Number(carNumberRaw) : undefined
    });

    nameInput.value = ''; 
    if (carInput) carInput.value = '';
}

function addDriver(sessionId) {
    if (isLocked) return;
    const input = document.getElementById(`input-${sessionId}`);
    const name = input.value.trim();
    if (!name) return;
    socket.emit('driver:add', { sessionId, driverName: name });
    input.value = '';
}

function removeDriver(sessionId, driverName) {
    if (isLocked) return;
    if(confirm(`Remove ${driverName}?`)) {
        socket.emit('driver:remove', { sessionId, driverName });
    }
}

// --- 4. EDIT MODAL LOGIC ---
function openEditModal(sessionId, oldName) {
    if (isLocked) return;
    const modal = document.getElementById('edit-modal');
    modal.style.display = 'flex';
    document.getElementById('edit-name-input').value = oldName;
    window.currentEditData = { sessionId, oldName };
}

function saveDriverEdit() {
    if (isLocked) return;
    if (!window.currentEditData) return;
    const { sessionId, oldName } = window.currentEditData;
    const newName = document.getElementById('edit-name-input').value.trim();
    
    if (newName && newName !== oldName) {
        socket.emit('driver:edit', { sessionId, oldName, newName });
    }
    closeModal();
}

// See funktsioon peab olema 'closeModal', sest HTML kasutab seda nime
function closeModal() {
    document.getElementById('edit-modal').style.display = 'none';
}

// --- 5. UI RENDERING ---
function renderSessions() {
    const list = document.getElementById('sessions-list');
    const createBtn = document.getElementById("btn-create-session");
    const registerBtn = document.getElementById("btn-register-driver");
    const nameInput = document.getElementById("driver-name");

    if (createBtn) createBtn.disabled = isLocked;
    if (registerBtn) registerBtn.disabled = isLocked;
    if (nameInput) nameInput.disabled = isLocked;

    if (isLocked) {
        list.innerHTML = '<div style="color: #333; letter-spacing: 2px; padding: 20px;">RACE_LOCKED: QUEUE HIDDEN</div>';
        return;
    }

    list.innerHTML = currentSessions.length === 0 ?
        '<div style="color: #333; letter-spacing: 2px; padding: 20px;">TERMINAL_IDLE: NO SESSIONS</div>' : '';

    currentSessions.forEach(session => {
        const div = document.createElement('div');
        div.className = 'session-card';

        let driversHtml = "";
        const cars = session.cars || {};
        
        Object.entries(cars).forEach(([carNum, data]) => {
            driversHtml += `
                <div class="driver-row">
                    <span class="car-num">${carNum}</span>
                    <span class="driver-name">${data.driver}</span>
                    <div class="actions">
                        <button class="btn-icon" style="background:none; border:none; color:var(--accent-orange); cursor:pointer; font-size:9px;" onclick="openEditModal(${session.id}, '${data.driver}')">EDIT</button>
                        <button class="btn-icon" style="background:none; border:none; color: #d50000; cursor:pointer; font-size:9px;" onclick="removeDriver(${session.id}, '${data.driver}')">X</button>
                    </div>
                </div>
            `;
        });

        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <div style="font-size: 10px; color: #555; letter-spacing: 2px;">SESSION_ID: ${session.id}</div>
                <button class="btn-icon" style="background:none; border:none; color: #555; font-size: 9px; cursor:pointer;" onclick="removeSession(${session.id})">[DELETE_SESSION]</button>
            </div>
            <div class="driver-list">${driversHtml || '<div style="color: #222; font-size: 11px;">EMPTY_SESSION</div>'}</div>
            <div style="margin-top: 15px; display: flex; gap: 5px;">
                <input type="text" class="fd-input" style="margin-bottom:0; flex: 1; padding: 8px; font-size: 12px;" id="input-${session.id}" placeholder="NEW DRIVER">
                <button class="btn-action" style="width: auto; margin-bottom:0; padding: 0 15px; font-size: 11px;" onclick="addDriver(${session.id})">ADD</button>
            </div>
        `;
        list.appendChild(div);
    });
}

// Sündmuste sidumine
document.getElementById('auth-btn')?.addEventListener('click', handleLogin);
document.getElementById('save-edit-btn')?.addEventListener('click', saveDriverEdit);
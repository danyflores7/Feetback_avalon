// Configuración global
const socket = io();

// Variables globales del juego
let gameCode = '';
let isModerator = false;
let players = [];
let gameState = null;
let currentRowForResult = null;

// Referencias a elementos DOM
const gameCodeDisplay = document.getElementById('game-code-display');
const roleDisplay = document.getElementById('role-display');
const connectionStatus = document.getElementById('connection-status');
const playerInfoMessage = document.getElementById('player-info-message');
const moderatorDisconnectedMessage = document.getElementById('moderator-disconnected-message');

const playerKeyBody = document.getElementById('player-key-body');
const missionInputForm = document.getElementById('mission-input-form');
const missionHeader = document.getElementById('mission-header');
const leaderSelect = document.getElementById('leaderSelect');
const teamCheckboxes = document.getElementById('team-checkboxes');
const votesForCheckboxes = document.getElementById('votes-for-checkboxes');
const votesAgainstCheckboxes = document.getElementById('votes-against-checkboxes');
const logMissionBtn = document.getElementById('logMissionBtn');

const missionLogBody = document.getElementById('missionLogBody');

const missionOutcomeModal = document.getElementById('mission-outcome-modal');
const successVotesInput = document.getElementById('successVotes');
const failVotesInput = document.getElementById('failVotes');
const confirmResultBtn = document.getElementById('confirmResultBtn');
const cancelResultBtn = document.getElementById('cancelResultBtn');

const loadingOverlay = document.getElementById('loading-overlay');
const errorOverlay = document.getElementById('error-overlay');
const errorMessage = document.getElementById('error-message');
const retryBtn = document.getElementById('retry-btn');
const backHomeBtn = document.getElementById('back-home-btn');

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    initializeGame();
});

function initializeGame() {
    // Obtener código de partida de la URL
    const urlParams = new URLSearchParams(window.location.search);
    gameCode = urlParams.get('code');
    
    if (!gameCode) {
        showError('Código de partida no encontrado en la URL');
        return;
    }
    
    gameCodeDisplay.textContent = gameCode;
    
    // Event listeners
    logMissionBtn.addEventListener('click', handleLogMission);
    confirmResultBtn.addEventListener('click', handleConfirmResult);
    cancelResultBtn.addEventListener('click', closeMissionModal);
    retryBtn.addEventListener('click', () => {
        hideError();
        joinGame();
    });
    backHomeBtn.addEventListener('click', () => {
        window.location.href = '/';
    });
    
    // Cerrar modal al hacer click fuera
    missionOutcomeModal.addEventListener('click', function(e) {
        if (e.target === missionOutcomeModal) {
            closeMissionModal();
        }
    });
    
    // Configurar event listeners de Socket.IO
    setupSocketListeners();
    
    // Intentar unirse a la partida
    joinGame();
}

function setupSocketListeners() {
    // Conexión exitosa
    socket.on('connect', () => {
        console.log('Conectado al servidor');
        updateConnectionStatus(true);
    });
    
    // Error de conexión
    socket.on('connect_error', (error) => {
        console.error('Error de conexión:', error);
        updateConnectionStatus(false);
        showError('Error de conexión con el servidor');
    });
    
    // Desconexión
    socket.on('disconnect', () => {
        console.log('Desconectado del servidor');
        updateConnectionStatus(false);
    });
    
    // Partida creada (solo para moderador)
    socket.on('game-created', handleGameCreated);
    
    // Unión exitosa a partida
    socket.on('joined-game', handleJoinedGame);
    
    // Actualización del estado del juego
    socket.on('game-state-update', handleGameStateUpdate);
    
    // Jugador conectado
    socket.on('player-connected', (data) => {
        console.log(`Jugador conectado. Total: ${data.connectedCount}`);
    });
    
    // Jugador desconectado
    socket.on('player-disconnected', (data) => {
        console.log(`Jugador desconectado. Total: ${data.connectedCount}`);
    });
    
    // Moderador desconectado
    socket.on('moderator-disconnected', () => {
        console.log('Moderador desconectado');
        moderatorDisconnectedMessage.style.display = 'block';
    });
    
    // Errores del servidor
    socket.on('error', (data) => {
        console.error('Error del servidor:', data.message);
        showError(data.message);
    });
}

function joinGame() {
    showLoading();
    socket.emit('join-game', { gameCode });
}

function handleGameCreated(data) {
    console.log('Partida creada:', data);
    handleJoinedGame(data);
}

function handleJoinedGame(data) {
    console.log('Unido a partida:', data);
    hideLoading();
    
    // Configurar variables globales
    gameCode = data.gameCode;
    isModerator = data.isModerator;
    gameState = data.gameState;
    players = data.gameState.players;
    
    // Actualizar interfaz
    gameCodeDisplay.textContent = gameCode;
    updateRoleDisplay();
    updatePlayerKeyTable();
    setupMissionForm();
    updateGameDisplay();
    
    // Mostrar/ocultar elementos según el rol
    if (!isModerator) {
        playerInfoMessage.style.display = 'block';
        missionInputForm.classList.add('disabled-for-player');
    }
}

function handleGameStateUpdate(updatedGameState) {
    console.log('Estado del juego actualizado:', updatedGameState);
    
    gameState = updatedGameState;
    updateGameDisplay();
    
    // Ocultar mensaje de moderador desconectado si estaba visible
    moderatorDisconnectedMessage.style.display = 'none';
}

function updateRoleDisplay() {
    if (isModerator) {
        roleDisplay.textContent = '🎯 Moderador';
        roleDisplay.className = 'role-badge moderator';
    } else {
        roleDisplay.textContent = '👥 Jugador';
        roleDisplay.className = 'role-badge player';
    }
}

function updateConnectionStatus(connected) {
    const statusEl = connectionStatus;
    if (connected) {
        statusEl.textContent = '🟢 Conectado';
        statusEl.className = 'status-indicator connected';
    } else {
        statusEl.textContent = '🔴 Desconectado';
        statusEl.className = 'status-indicator disconnected';
    }
}

function updatePlayerKeyTable() {
    playerKeyBody.innerHTML = '';
    
    players.forEach(player => {
        const row = document.createElement('tr');
        
        const colorCell = document.createElement('td');
        const colorDiv = document.createElement('div');
        colorDiv.className = 'color-cell';
        colorDiv.style.backgroundColor = player.color;
        colorCell.appendChild(colorDiv);
        
        const nameCell = document.createElement('td');
        nameCell.textContent = player.name;
        
        row.appendChild(colorCell);
        row.appendChild(nameCell);
        playerKeyBody.appendChild(row);
    });
}

function setupMissionForm() {
    // Poblar selector de líder
    leaderSelect.innerHTML = '';
    players.forEach(player => {
        const option = document.createElement('option');
        option.value = player.name;
        option.textContent = player.name;
        leaderSelect.appendChild(option);
    });
    
    // Generar checkboxes
    generateCheckboxGroup(teamCheckboxes, players, 'team');
    generateCheckboxGroup(votesForCheckboxes, players, 'votes-for');
    generateCheckboxGroup(votesAgainstCheckboxes, players, 'votes-against');
}

function generateCheckboxGroup(container, playerList, groupName) {
    container.innerHTML = '';
    
    playerList.forEach(player => {
        const checkboxItem = document.createElement('div');
        checkboxItem.className = 'checkbox-item';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `${groupName}-${player.name}`;
        checkbox.name = groupName;
        checkbox.value = player.name;
        
        const label = document.createElement('label');
        label.htmlFor = checkbox.id;
        label.textContent = player.name;
        
        checkboxItem.appendChild(checkbox);
        checkboxItem.appendChild(label);
        container.appendChild(checkboxItem);
    });
}

function updateGameDisplay() {
    if (!gameState) return;
    
    // Actualizar header de misión
    missionHeader.textContent = `Misión ${gameState.currentMission} - Propuesta ${gameState.currentProposal}`;
    
    // Limpiar y repoblar tabla de historial
    missionLogBody.innerHTML = '';
    
    gameState.missionHistory.forEach((mission, index) => {
        const row = createMissionRowFromData(mission, index);
        missionLogBody.appendChild(row);
    });
}

function createMissionRowFromData(missionData, index) {
    const row = document.createElement('tr');
    row.classList.add('fade-in');
    
    // Misión
    const missionCell = document.createElement('td');
    missionCell.textContent = missionData.missionId || `${gameState.currentMission}-${gameState.currentProposal}`;
    
    // Líder
    const leaderCell = document.createElement('td');
    leaderCell.textContent = missionData.leader;
    
    // Equipo propuesto
    const teamCell = document.createElement('td');
    teamCell.appendChild(createPlayerPills(missionData.proposedTeam));
    
    // Votos a favor
    const votesForCell = document.createElement('td');
    votesForCell.appendChild(createPlayerPills(missionData.votesFor));
    
    // Votos en contra
    const votesAgainstCell = document.createElement('td');
    votesAgainstCell.appendChild(createPlayerPills(missionData.votesAgainst));
    
    // Resultado votación
    const voteResultCell = document.createElement('td');
    const resultSpan = document.createElement('span');
    const isApproved = missionData.voteResult === 'approved';
    resultSpan.className = `result-icon ${isApproved ? 'result-approved' : 'result-rejected'}`;
    resultSpan.textContent = isApproved ? '✅ Aprobada' : '❌ Rechazada';
    voteResultCell.appendChild(resultSpan);
    
    // Resultado misión
    const missionResultCell = document.createElement('td');
    if (missionData.missionResult) {
        missionResultCell.innerHTML = missionData.missionResult;
    } else {
        missionResultCell.textContent = '-';
    }
    
    row.appendChild(missionCell);
    row.appendChild(leaderCell);
    row.appendChild(teamCell);
    row.appendChild(votesForCell);
    row.appendChild(votesAgainstCell);
    row.appendChild(voteResultCell);
    row.appendChild(missionResultCell);
    
    return row;
}

function createPlayerPills(playerNames) {
    const container = document.createElement('div');
    
    playerNames.forEach(name => {
        const pill = document.createElement('span');
        pill.className = 'player-pill';
        pill.textContent = name;
        
        // Encontrar el color del jugador
        const player = players.find(p => p.name === name);
        if (player) {
            pill.style.backgroundColor = player.color;
        }
        
        container.appendChild(pill);
    });
    
    return container;
}

function handleLogMission() {
    if (!isModerator) {
        showError('Solo el moderador puede registrar propuestas');
        return;
    }
    
    // Recopilar datos del formulario
    const leader = leaderSelect.value;
    const proposedTeam = getCheckedValues('team');
    const votesFor = getCheckedValues('votes-for');
    const votesAgainst = getCheckedValues('votes-against');
    
    // Validaciones
    if (!leader) {
        showError('Por favor, selecciona un líder.');
        return;
    }
    
    if (proposedTeam.length === 0) {
        showError('Por favor, selecciona al menos un jugador para el equipo propuesto.');
        return;
    }
    
    if (votesFor.length === 0 && votesAgainst.length === 0) {
        showError('Por favor, registra al menos un voto.');
        return;
    }
    
    // Verificar que no haya votos duplicados
    const allVoters = [...votesFor, ...votesAgainst];
    if (new Set(allVoters).size !== allVoters.length) {
        showError('Un jugador no puede votar tanto a favor como en contra.');
        return;
    }
    
    // Calcular resultado de la votación
    const totalPlayers = players.length;
    const requiredVotes = Math.floor(totalPlayers / 2) + 1;
    const isApproved = votesFor.length >= requiredVotes;
    const voteResult = isApproved ? 'approved' : 'rejected';
    
    // Crear datos de la misión
    const newMissionData = {
        missionId: `${gameState.currentMission}-${gameState.currentProposal}`,
        leader,
        proposedTeam,
        votesFor,
        votesAgainst,
        voteResult,
        timestamp: new Date().toISOString()
    };
    
    // Si la propuesta fue aprobada, mostrar modal para resultado de misión
    if (isApproved) {
        // Almacenar datos para usar en el modal
        currentRowForResult = newMissionData;
        showMissionOutcomeModal();
    } else {
        // Enviar datos al servidor
        socket.emit('update-game', {
            gameCode,
            newMissionData
        });
        
        // Limpiar formulario
        clearMissionForm();
    }
}

function handleConfirmResult() {
    const successVotes = parseInt(successVotesInput.value) || 0;
    const failVotes = parseInt(failVotesInput.value) || 0;
    
    if (successVotes < 0 || failVotes < 0) {
        showError('Los votos no pueden ser números negativos.');
        return;
    }
    
    if (successVotes + failVotes === 0) {
        showError('Debe haber al menos un voto de éxito o fallo.');
        return;
    }
    
    // Crear resultado de misión
    const missionResult = createMissionResultText(successVotes, failVotes);
    
    // Agregar resultado a los datos de la misión
    if (currentRowForResult) {
        currentRowForResult.missionResult = missionResult;
        
        // Enviar datos al servidor
        socket.emit('update-game', {
            gameCode,
            newMissionData: currentRowForResult
        });
    }
    
    // Cerrar modal y limpiar
    closeMissionModal();
    clearMissionForm();
    currentRowForResult = null;
}

function createMissionResultText(successVotes, failVotes) {
    let resultHTML = '';
    
    if (successVotes > 0) {
        resultHTML += `<span class="mission-success">🏆x${successVotes}</span>`;
    }
    
    if (failVotes > 0) {
        if (resultHTML) resultHTML += ' ';
        resultHTML += `<span class="mission-fail">💣x${failVotes}</span>`;
    }
    
    return resultHTML;
}

function getCheckedValues(groupName) {
    const checkboxes = document.querySelectorAll(`input[name="${groupName}"]:checked`);
    return Array.from(checkboxes).map(cb => cb.value);
}

function showMissionOutcomeModal() {
    successVotesInput.value = 0;
    failVotesInput.value = 0;
    missionOutcomeModal.style.display = 'flex';
    successVotesInput.focus();
}

function closeMissionModal() {
    missionOutcomeModal.style.display = 'none';
    currentRowForResult = null;
}

function clearMissionForm() {
    // Limpiar todas las selecciones de checkboxes
    const allCheckboxes = missionInputForm.querySelectorAll('input[type="checkbox"]');
    allCheckboxes.forEach(checkbox => {
        checkbox.checked = false;
    });
    
    // Resetear el selector de líder al primer jugador
    if (leaderSelect.children.length > 0) {
        leaderSelect.selectedIndex = 0;
    }
}

function showLoading() {
    loadingOverlay.style.display = 'flex';
}

function hideLoading() {
    loadingOverlay.style.display = 'none';
}

function showError(message) {
    errorMessage.textContent = message;
    errorOverlay.style.display = 'flex';
}

function hideError() {
    errorOverlay.style.display = 'none';
}

// Reconectar automáticamente si se pierde la conexión
socket.on('reconnect', () => {
    console.log('Reconectado al servidor');
    updateConnectionStatus(true);
    
    // Solicitar estado actual del juego
    socket.emit('get-game-state', { gameCode });
});

// Manejar errores de reconexión
socket.on('reconnect_error', (error) => {
    console.error('Error de reconexión:', error);
    updateConnectionStatus(false);
});
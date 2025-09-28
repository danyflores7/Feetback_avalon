// Configuración global
const playerColors = ["#DC143C", "#4682B4", "#32CD32", "#FFD700", "#9932CC", "#FF8C00", "#00CED1", "#FF69B4", "#8B4513", "#708090"];

// Variables globales
let players = [];
let currentMission = 1;
let currentProposal = 1;
let missionData = [];
let currentRowForResult = null;

// Referencias a elementos DOM
const setupContainer = document.getElementById('setup-container');
const playerCountInput = document.getElementById('playerCount');
const playerNamesContainer = document.getElementById('player-names-container');
const startGameBtn = document.getElementById('startGameBtn');

const playerKeySection = document.getElementById('player-key-section');
const playerKeyBody = document.getElementById('player-key-body');

const missionInputForm = document.getElementById('mission-input-form');
const missionHeader = document.getElementById('mission-header');
const leaderSelect = document.getElementById('leaderSelect');
const teamCheckboxes = document.getElementById('team-checkboxes');
const votesForCheckboxes = document.getElementById('votes-for-checkboxes');
const votesAgainstCheckboxes = document.getElementById('votes-against-checkboxes');
const logMissionBtn = document.getElementById('logMissionBtn');

const masterLogSection = document.getElementById('master-log-section');
const missionLogBody = document.getElementById('missionLogBody');

const missionOutcomeModal = document.getElementById('mission-outcome-modal');
const successVotesInput = document.getElementById('successVotes');
const failVotesInput = document.getElementById('failVotes');
const confirmResultBtn = document.getElementById('confirmResultBtn');
const cancelResultBtn = document.getElementById('cancelResultBtn');

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Generar campos de nombres iniciales
    generatePlayerNameFields();
    
    // Event listeners
    playerCountInput.addEventListener('change', generatePlayerNameFields);
    startGameBtn.addEventListener('click', startGame);
    logMissionBtn.addEventListener('click', logMissionProposal);
    confirmResultBtn.addEventListener('click', confirmMissionResult);
    cancelResultBtn.addEventListener('click', closeMissionModal);
    
    // Cerrar modal al hacer click fuera
    missionOutcomeModal.addEventListener('click', function(e) {
        if (e.target === missionOutcomeModal) {
            closeMissionModal();
        }
    });
}

function generatePlayerNameFields() {
    const playerCount = parseInt(playerCountInput.value);
    playerNamesContainer.innerHTML = '';
    
    for (let i = 1; i <= playerCount; i++) {
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = `Nombre del Jugador ${i}`;
        input.className = 'player-name-input';
        input.id = `player-${i}`;
        playerNamesContainer.appendChild(input);
    }
}

function startGame() {
    // Validar que todos los nombres estén completos
    const nameInputs = document.querySelectorAll('.player-name-input');
    const names = Array.from(nameInputs).map(input => input.value.trim());
    
    if (names.some(name => name === '')) {
        alert('Por favor, completa todos los nombres de los jugadores.');
        return;
    }
    
    if (new Set(names).size !== names.length) {
        alert('Los nombres de los jugadores deben ser únicos.');
        return;
    }
    
    // Crear objetos de jugadores con colores asignados
    players = names.map((name, index) => ({
        name: name,
        color: playerColors[index]
    }));
    
    // Ocultar configuración inicial y mostrar componentes del juego
    setupContainer.style.display = 'none';
    playerKeySection.style.display = 'block';
    missionInputForm.style.display = 'block';
    masterLogSection.style.display = 'block';
    
    // Añadir animaciones
    playerKeySection.classList.add('fade-in');
    missionInputForm.classList.add('fade-in');
    masterLogSection.classList.add('fade-in');
    
    // Generar tabla de leyenda
    generatePlayerKeyTable();
    
    // Configurar formulario de misión
    setupMissionForm();
    
    // Actualizar título de misión
    updateMissionHeader();
}

function generatePlayerKeyTable() {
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
    
    // Generar checkboxes para equipo propuesto
    generateCheckboxGroup(teamCheckboxes, players, 'team');
    
    // Generar checkboxes para votación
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

function updateMissionHeader() {
    missionHeader.textContent = `Misión ${currentMission} - Propuesta ${currentProposal}`;
}

function logMissionProposal() {
    // Recopilar datos del formulario
    const leader = leaderSelect.value;
    const proposedTeam = getCheckedValues('team');
    const votesFor = getCheckedValues('votes-for');
    const votesAgainst = getCheckedValues('votes-against');
    
    // Validaciones
    if (!leader) {
        alert('Por favor, selecciona un líder.');
        return;
    }
    
    if (proposedTeam.length === 0) {
        alert('Por favor, selecciona al menos un jugador para el equipo propuesto.');
        return;
    }
    
    if (votesFor.length === 0 && votesAgainst.length === 0) {
        alert('Por favor, registra al menos un voto.');
        return;
    }
    
    // Verificar que no haya votos duplicados
    const allVoters = [...votesFor, ...votesAgainst];
    if (new Set(allVoters).size !== allVoters.length) {
        alert('Un jugador no puede votar tanto a favor como en contra.');
        return;
    }
    
    // Calcular resultado de la votación
    const totalPlayers = players.length;
    const requiredVotes = Math.floor(totalPlayers / 2) + 1;
    const isApproved = votesFor.length >= requiredVotes;
    
    // Crear nueva fila en la tabla
    const newRow = createMissionRow(leader, proposedTeam, votesFor, votesAgainst, isApproved);
    missionLogBody.appendChild(newRow);
    
    // Guardar referencia a la fila para el resultado de la misión
    currentRowForResult = newRow;
    
    // Si la propuesta fue aprobada, mostrar modal para resultado de misión
    if (isApproved) {
        showMissionOutcomeModal();
    } else {
        // Si fue rechazada, pasar a la siguiente propuesta
        proceedToNextProposal();
    }
    
    // Limpiar formulario
    clearMissionForm();
}

function getCheckedValues(groupName) {
    const checkboxes = document.querySelectorAll(`input[name="${groupName}"]:checked`);
    return Array.from(checkboxes).map(cb => cb.value);
}

function createMissionRow(leader, proposedTeam, votesFor, votesAgainst, isApproved) {
    const row = document.createElement('tr');
    row.classList.add('fade-in');
    
    // Misión
    const missionCell = document.createElement('td');
    missionCell.textContent = `${currentMission}-${currentProposal}`;
    
    // Líder
    const leaderCell = document.createElement('td');
    leaderCell.textContent = leader;
    
    // Equipo propuesto
    const teamCell = document.createElement('td');
    teamCell.appendChild(createPlayerPills(proposedTeam));
    
    // Votos a favor
    const votesForCell = document.createElement('td');
    votesForCell.appendChild(createPlayerPills(votesFor));
    
    // Votos en contra
    const votesAgainstCell = document.createElement('td');
    votesAgainstCell.appendChild(createPlayerPills(votesAgainst));
    
    // Resultado votación
    const voteResultCell = document.createElement('td');
    const resultSpan = document.createElement('span');
    resultSpan.className = `result-icon ${isApproved ? 'result-approved' : 'result-rejected'}`;
    resultSpan.textContent = isApproved ? '✅ Aprobada' : '❌ Rechazada';
    voteResultCell.appendChild(resultSpan);
    
    // Resultado misión (inicialmente vacío)
    const missionResultCell = document.createElement('td');
    missionResultCell.textContent = '-';
    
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

function confirmMissionResult() {
    const successVotes = parseInt(successVotesInput.value) || 0;
    const failVotes = parseInt(failVotesInput.value) || 0;
    
    if (successVotes < 0 || failVotes < 0) {
        alert('Los votos no pueden ser números negativos.');
        return;
    }
    
    if (successVotes + failVotes === 0) {
        alert('Debe haber al menos un voto de éxito o fallo.');
        return;
    }
    
    // Actualizar la celda de resultado de misión
    if (currentRowForResult) {
        const missionResultCell = currentRowForResult.cells[6]; // Última celda
        const resultText = createMissionResultText(successVotes, failVotes);
        missionResultCell.innerHTML = resultText;
    }
    
    // Cerrar modal y proceder
    closeMissionModal();
    proceedToNextMission();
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

function proceedToNextProposal() {
    // Si se han rechazado 5 propuestas, reiniciar a misión siguiente
    if (currentProposal >= 5) {
        proceedToNextMission();
    } else {
        currentProposal++;
        updateMissionHeader();
    }
}

function proceedToNextMission() {
    currentMission++;
    currentProposal = 1;
    updateMissionHeader();
    
    // Opcional: Verificar si el juego ha terminado (5 misiones completadas)
    if (currentMission > 5) {
        alert('¡El juego ha terminado! Se han completado 5 misiones.');
        // Aquí podrías añadir lógica adicional para finalizar el juego
    }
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

// Funciones de utilidad adicionales
function resetGame() {
    // Reiniciar todas las variables globales
    players = [];
    currentMission = 1;
    currentProposal = 1;
    missionData = [];
    currentRowForResult = null;
    
    // Limpiar todas las tablas
    missionLogBody.innerHTML = '';
    playerKeyBody.innerHTML = '';
    
    // Mostrar configuración inicial y ocultar otros componentes
    setupContainer.style.display = 'block';
    playerKeySection.style.display = 'none';
    missionInputForm.style.display = 'none';
    masterLogSection.style.display = 'none';
    closeMissionModal();
    
    // Regenerar campos de nombres
    generatePlayerNameFields();
}

// Función para exportar datos (opcional para futura implementación)
function exportGameData() {
    const gameData = {
        players: players,
        missions: Array.from(missionLogBody.children).map(row => ({
            mission: row.cells[0].textContent,
            leader: row.cells[1].textContent,
            proposedTeam: Array.from(row.cells[2].querySelectorAll('.player-pill')).map(pill => pill.textContent),
            votesFor: Array.from(row.cells[3].querySelectorAll('.player-pill')).map(pill => pill.textContent),
            votesAgainst: Array.from(row.cells[4].querySelectorAll('.player-pill')).map(pill => pill.textContent),
            voteResult: row.cells[5].textContent,
            missionResult: row.cells[6].textContent
        }))
    };
    
    return JSON.stringify(gameData, null, 2);
}

// Agregar botón de reset al HTML (opcional)
document.addEventListener('DOMContentLoaded', function() {
    // Botón de reset opcional
    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reiniciar Juego';
    resetBtn.className = 'btn btn-secondary';
    resetBtn.style.position = 'fixed';
    resetBtn.style.top = '20px';
    resetBtn.style.right = '20px';
    resetBtn.style.zIndex = '1000';
    resetBtn.addEventListener('click', function() {
        if (confirm('¿Estás seguro de que quieres reiniciar el juego?')) {
            resetGame();
        }
    });
    document.body.appendChild(resetBtn);
});

// Manejo de errores global
window.addEventListener('error', function(e) {
    console.error('Error en la aplicación:', e.error);
    alert('Ha ocurrido un error. Por favor, recarga la página.');
});

// Validación adicional para votos
function validateVotes() {
    const votesFor = getCheckedValues('votes-for');
    const votesAgainst = getCheckedValues('votes-against');
    const totalVotes = votesFor.length + votesAgainst.length;
    
    if (totalVotes > players.length) {
        alert('El número total de votos no puede exceder el número de jugadores.');
        return false;
    }
    
    return true;
}
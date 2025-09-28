// Configuración de colores
const playerColors = ["#DC143C", "#4682B4", "#32CD32", "#FFD700", "#9932CC", "#FF8C00", "#00CED1", "#FF69B4", "#8B4513", "#708090"];

// Configuración de Socket.IO
const socket = io();

// Referencias a elementos DOM
const playerCountInput = document.getElementById('playerCount');
const playerNamesContainer = document.getElementById('player-names-container');
const createGameBtn = document.getElementById('createGameBtn');
const backBtn = document.getElementById('backBtn');
const errorMessage = document.getElementById('error-message');
const loadingMessage = document.getElementById('loading-message');

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    initializeSetup();
});

function initializeSetup() {
    // Generar campos de nombres iniciales
    generatePlayerNameFields();
    
    // Event listeners
    playerCountInput.addEventListener('change', generatePlayerNameFields);
    createGameBtn.addEventListener('click', createGame);
    backBtn.addEventListener('click', () => {
        window.location.href = '/';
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

function createGame() {
    // Validar que todos los nombres estén completos
    const nameInputs = document.querySelectorAll('.player-name-input');
    const names = Array.from(nameInputs).map(input => input.value.trim());
    
    if (names.some(name => name === '')) {
        showError('Por favor, completa todos los nombres de los jugadores.');
        return;
    }
    
    if (new Set(names).size !== names.length) {
        showError('Los nombres de los jugadores deben ser únicos.');
        return;
    }
    
    // Crear objetos de jugadores con colores asignados
    const players = names.map((name, index) => ({
        name: name,
        color: playerColors[index]
    }));
    
    showLoading();
    hideErrorMessage();
    
    // Enviar datos al servidor para crear la partida
    socket.emit('create-game', { players });
}

// Event listeners de Socket.IO
socket.on('game-created', (data) => {
    console.log('Partida creada:', data);
    hideLoading();
    
    // Redirigir a la vista del juego
    window.location.href = `/game.html?code=${data.gameCode}`;
});

socket.on('error', (data) => {
    console.error('Error del servidor:', data.message);
    showError(data.message);
    hideLoading();
});

socket.on('connect_error', (error) => {
    console.error('Error de conexión:', error);
    showError('Error de conexión con el servidor');
    hideLoading();
});

// Funciones auxiliares
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}

function hideErrorMessage() {
    errorMessage.style.display = 'none';
}

function showLoading() {
    loadingMessage.style.display = 'flex';
}

function hideLoading() {
    loadingMessage.style.display = 'none';
}
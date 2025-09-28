// Configuración de Socket.IO
const socket = io();

// Referencias a elementos DOM
const createGameBtn = document.getElementById('createGameBtn');
const joinGameBtn = document.getElementById('joinGameBtn');
const gameCodeInput = document.getElementById('gameCodeInput');
const errorMessage = document.getElementById('error-message');
const loadingMessage = document.getElementById('loading-message');

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    initializeHomePage();
});

function initializeHomePage() {
    // Event listeners para los botones
    createGameBtn.addEventListener('click', handleCreateGame);
    joinGameBtn.addEventListener('click', handleJoinGame);
    
    // Event listener para el input de código (Enter key)
    gameCodeInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleJoinGame();
        }
    });
    
    // Convertir input a mayúsculas automáticamente
    gameCodeInput.addEventListener('input', function(e) {
        e.target.value = e.target.value.toUpperCase();
    });
    
    // Ocultar mensaje de error cuando se empiece a escribir
    gameCodeInput.addEventListener('input', hideErrorMessage);
}

function handleCreateGame() {
    showLoading();
    hideErrorMessage();
    
    // Redirigir a la página de configuración
    window.location.href = '/setup.html';
}

function handleJoinGame() {
    const gameCode = gameCodeInput.value.trim();
    
    // Validación básica
    if (!gameCode) {
        showError('Por favor, introduce un código de partida');
        return;
    }
    
    if (gameCode.length !== 5) {
        showError('El código de partida debe tener 5 caracteres');
        return;
    }
    
    showLoading();
    hideErrorMessage();
    
    // Validar código de partida con el servidor
    validateGameCode(gameCode);
}

function validateGameCode(gameCode) {
    fetch('/api/validate-game', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ gameCode })
    })
    .then(response => {
        if (response.ok) {
            return response.json();
        } else {
            throw new Error('Código de partida no válido');
        }
    })
    .then(data => {
        if (data.valid) {
            // Código válido, redirigir al juego
            window.location.href = `/game.html?code=${data.gameCode}`;
        } else {
            showError(data.error || 'Código de partida no válido');
            hideLoading();
        }
    })
    .catch(error => {
        console.error('Error validando código:', error);
        showError('Error al conectar con el servidor. Verifica tu conexión.');
        hideLoading();
    });
}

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

// Manejo de errores de conexión Socket.IO
socket.on('connect_error', (error) => {
    console.error('Error de conexión:', error);
    showError('Error de conexión con el servidor');
    hideLoading();
});

socket.on('error', (data) => {
    console.error('Error del servidor:', data.message);
    showError(data.message);
    hideLoading();
});
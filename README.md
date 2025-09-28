# 🎯 Tablero de Registro de Avalon - Multi-usuario

Una aplicación web en tiempo real para llevar el registro del juego de mesa "The Resistance: Avalon". Permite que un moderador controle la partida mientras múltiples jugadores pueden ver el tablero actualizado instantáneamente.

## 🚀 Características

- **Multi-usuario en tiempo real** con Socket.IO
- **Roles diferenciados**: Moderador (controla) vs Jugadores (solo observan)
- **Códigos de partida únicos** de 5 caracteres
- **Sincronización automática** entre todos los dispositivos conectados
- **Interfaz responsive** que funciona en móviles y tablets
- **Reconexión automática** en caso de pérdida de conexión
- **Validaciones robustas** para evitar errores de entrada

## 🛠️ Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript vanilla
- **Backend**: Node.js, Express.js
- **Comunicación en tiempo real**: Socket.IO
- **Gestión de dependencias**: npm

## 📦 Instalación

### Prerrequisitos
- Node.js (versión 14 o superior)
- npm (viene incluido con Node.js)

### Pasos de instalación

1. **Clonar o descargar el proyecto**
   ```bash
   cd Feetback_Avalon
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Iniciar el servidor**
   ```bash
   npm start
   ```
   
   O para desarrollo (con reinicio automático):
   ```bash
   npm run dev
   ```

4. **Acceder a la aplicación**
   - Abre tu navegador web
   - Visita: `http://localhost:3000`

## 🎮 Cómo Usar la Aplicación

### Para el Moderador:

1. **Crear una partida**:
   - En la página de inicio, haz clic en "Crear Nueva Partida"
   - Selecciona el número de jugadores (5-10)
   - Introduce los nombres de todos los jugadores
   - Haz clic en "Crear Partida"

2. **Controlar la partida**:
   - Comparte el código de partida (ej: A4B1X) con los jugadores
   - Registra las propuestas de misión usando el formulario
   - Confirma los resultados de las misiones aprobadas

### Para los Jugadores:

1. **Unirse a una partida**:
   - En la página de inicio, introduce el código de partida
   - Haz clic en "Unirse a Partida"

2. **Ver la partida**:
   - Observa el tablero en tiempo real
   - Ve todas las actualizaciones automáticamente
   - No puedes modificar nada (solo el moderador puede)

## 🏗️ Estructura del Proyecto

```
Feetback_Avalon/
├── server.js              # Servidor Node.js/Express/Socket.IO
├── package.json           # Dependencias y scripts
├── index.html             # Página de inicio
├── setup.html             # Configuración de partida (moderador)
├── game.html              # Vista principal del juego
├── styles.css             # Estilos CSS
├── home.js                # JavaScript para página de inicio
├── setup.js               # JavaScript para configuración
├── game.js                # JavaScript principal del juego
└── README.md              # Este archivo
```

## 🌐 Endpoints de la API

- `GET /` - Página de inicio
- `GET /game.html` - Vista del juego
- `GET /setup.html` - Configuración de partida
- `POST /api/validate-game` - Validar código de partida
- `GET /api/game/:gameCode` - Obtener información del juego

## 🔧 Eventos de Socket.IO

### Cliente → Servidor
- `create-game` - Crear nueva partida
- `join-game` - Unirse a partida existente
- `update-game` - Actualizar estado del juego
- `update-mission-result` - Actualizar resultado de misión
- `get-game-state` - Solicitar estado actual

### Servidor → Cliente
- `game-created` - Partida creada exitosamente
- `joined-game` - Unión exitosa a partida
- `game-state-update` - Estado del juego actualizado
- `player-connected/disconnected` - Jugador conectado/desconectado
- `moderator-disconnected` - Moderador desconectado
- `error` - Error del servidor

## 🎯 Flujo de la Aplicación

1. **Inicio**: Los usuarios eligen crear o unirse a una partida
2. **Configuración**: El moderador configura jugadores y colores
3. **Partida**: El moderador registra propuestas, todos ven actualizaciones
4. **Sincronización**: Todas las acciones se transmiten en tiempo real
5. **Finalización**: El historial completo queda guardado durante la sesión

## 🚧 Características Técnicas

- **Almacenamiento en memoria** para partidas activas
- **Limpieza automática** de partidas inactivas
- **Códigos únicos** de 5 caracteres alfanuméricos
- **Validaciones** tanto en cliente como servidor
- **Manejo de errores** robusto
- **Reconexión automática** de Socket.IO

## 🎨 Personalización

Los colores de los jugadores están definidos en el array `playerColors` en múltiples archivos. Puedes modificarlos editando:
- `setup.js` (línea 2)
- `game.js` (se obtienen del servidor)
- `server.js` (función createInitialGameState)

## 📱 Compatibilidad

- **Navegadores modernos** (Chrome, Firefox, Safari, Edge)
- **Dispositivos móviles** (responsive design)
- **Conexiones inestables** (reconexión automática)

## 🐛 Resolución de Problemas

### Error "Cannot find module"
```bash
rm -rf node_modules
npm install
```

### Puerto ocupado
Cambia el puerto en `server.js`:
```javascript
const PORT = process.env.PORT || 3001; // Cambiar a 3001 u otro puerto
```

### Problemas de conexión
- Verifica que el servidor esté ejecutándose
- Revisa la consola del navegador para errores
- Asegúrate de que no haya firewall bloqueando el puerto

## 🤝 Contribuir

1. Fork el proyecto
2. Crea tu rama de características (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ve el archivo `LICENSE` para detalles.

## 🎉 ¡Disfruta jugando Avalon!

La aplicación está lista para usar. ¡Crea tu primera partida y disfruta de una experiencia de juego moderna y conectada!
/**
 * WebSocket Client Manager
 * Handles all WebSocket communication with the server
 */

class WebSocketManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.currentStrokeId = null;
        this.pendingStrokes = new Map(); // strokeId -> stroke data
    }

    connect() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Connected to server');
            this.isConnected = true;
            this.updateConnectionStatus(true);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.isConnected = false;
            this.updateConnectionStatus(false);
        });

        // Receive initial canvas state
        this.socket.on('canvas-state', (data) => {
            console.log('Received canvas state', data);
            if (window.canvasManager && data.strokes) {
                window.canvasManager.redrawCanvas(data.strokes);
            }
            if (window.appManager && data.users) {
                window.appManager.updateUsers(data.users);
            }
        });

        // Handle drawing events from other users
        this.socket.on('draw-start', (data) => {
            // Update current stroke ID if this is our own stroke
            if (data.userId === this.socket.id) {
                // Update the stroke ID from server
                this.currentStrokeId = data.strokeId;
                return; // Don't draw locally, we already drew it for immediate feedback
            }
            
            // Handle remote user's stroke
            if (window.canvasManager) {
                window.canvasManager.drawRemoteStart(data);
            }
            
            // Store stroke for point tracking
            this.pendingStrokes.set(data.strokeId, {
                ...data,
                points: [{ x: data.x, y: data.y }]
            });
        });

        this.socket.on('draw-point', (data) => {
            if (data.userId === this.socket.id) return;
            
            const stroke = this.pendingStrokes.get(data.strokeId);
            if (stroke) {
                stroke.points.push({ x: data.x, y: data.y });
            }
            
            if (window.canvasManager) {
                window.canvasManager.drawRemotePoint(data);
            }
        });

        this.socket.on('draw-end', (data) => {
            if (data.userId === this.socket.id) return;
            
            this.pendingStrokes.delete(data.strokeId);
            
            if (window.canvasManager) {
                window.canvasManager.drawRemoteEnd();
            }
        });

        // Handle cursor movements
        this.socket.on('cursor-move', (data) => {
            if (data.userId === this.socket.id) return;
            
            if (window.canvasManager) {
                window.canvasManager.updateRemoteCursor(
                    data.userId,
                    { x: data.x, y: data.y },
                    data.userColor,
                    data.userName
                );
            }
        });

        // Handle canvas updates (undo/redo/clear)
        this.socket.on('canvas-update', (data) => {
            console.log('Canvas update', data);
            if (window.canvasManager && data.strokes) {
                window.canvasManager.redrawCanvas(data.strokes);
            }
        });

        // Handle user join/leave
        this.socket.on('user-joined', (data) => {
            console.log('User joined', data);
            if (window.appManager) {
                window.appManager.updateUsers(data.users);
            }
        });

        this.socket.on('user-left', (data) => {
            console.log('User left', data);
            if (window.canvasManager) {
                window.canvasManager.removeRemoteCursor(data.userId);
            }
            if (window.appManager) {
                window.appManager.updateUsers(data.users);
            }
        });
    }

    startStroke(coords, options) {
        if (!this.isConnected) return null;
        
        // Server will assign strokeId, we'll receive it in draw-start event
        this.socket.emit('draw-start', {
            x: coords.x,
            y: coords.y,
            color: options.color,
            lineWidth: options.lineWidth,
            tool: options.tool
        });
        
        // Return a temporary ID - will be updated when server responds
        const tempId = `temp-${Date.now()}`;
        this.currentStrokeId = tempId;
        return tempId;
    }

    addPoint(strokeId, coords) {
        // Use currentStrokeId (updated from server) instead of parameter
        if (!this.isConnected || !this.currentStrokeId) return;
        
        this.socket.emit('draw-point', {
            x: coords.x,
            y: coords.y,
            strokeId: this.currentStrokeId
        });
    }

    endStroke(strokeId) {
        // Use currentStrokeId (updated from server) instead of parameter
        if (!this.isConnected || !this.currentStrokeId) return;
        
        this.socket.emit('draw-end', {
            strokeId: this.currentStrokeId
        });
        
        this.currentStrokeId = null;
    }

    sendCursorMove(coords) {
        if (!this.isConnected) return;
        
        this.socket.emit('cursor-move', {
            x: coords.x,
            y: coords.y
        });
    }

    undo() {
        if (!this.isConnected) return;
        this.socket.emit('undo');
    }

    redo() {
        if (!this.isConnected) return;
        this.socket.emit('redo');
    }

    clearCanvas() {
        if (!this.isConnected) return;
        this.socket.emit('clear-canvas');
    }

    requestCanvasState() {
        // Server will send canvas-state on connection, but we can request it
        // For now, we rely on the server sending it automatically
    }

    updateConnectionStatus(connected) {
        const indicator = document.getElementById('status-indicator');
        const text = document.getElementById('status-text');
        
        if (indicator && text) {
            indicator.className = 'status-dot ' + (connected ? 'connected' : 'disconnected');
            text.textContent = connected ? 'Connected' : 'Disconnected';
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}

// Export for use in other files
window.WebSocketManager = WebSocketManager;

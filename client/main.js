/**
 * Main Application Initialization
 * Coordinates between CanvasManager and WebSocketManager
 */

class AppManager {
    constructor() {
        this.canvasManager = null;
        this.websocketManager = null;
        this.users = [];
    }

    init() {
        // Initialize canvas manager
        this.canvasManager = new CanvasManager('drawing-canvas', 'cursor-layer');
        window.canvasManager = this.canvasManager;

        // Initialize WebSocket manager
        this.websocketManager = new WebSocketManager();
        window.websocketManager = this.websocketManager;
        this.websocketManager.connect();

        // Setup UI event listeners
        this.setupUIListeners();

        // Setup keyboard shortcuts
        this.setupKeyboardShortcuts();

        console.log('App initialized');
    }

    setupUIListeners() {
        // Tool selection
        document.getElementById('brush-tool').addEventListener('click', () => {
            this.canvasManager.setTool('brush');
            this.updateToolButtons('brush-tool');
        });

        document.getElementById('eraser-tool').addEventListener('click', () => {
            this.canvasManager.setTool('eraser');
            this.updateToolButtons('eraser-tool');
        });

        // Color picker
        document.getElementById('color-picker').addEventListener('input', (e) => {
            this.canvasManager.setColor(e.target.value);
        });

        // Size slider
        const sizeSlider = document.getElementById('size-slider');
        const sizeValue = document.getElementById('size-value');
        
        sizeSlider.addEventListener('input', (e) => {
            const size = parseInt(e.target.value);
            this.canvasManager.setLineWidth(size);
            sizeValue.textContent = size;
        });

        // Action buttons
        document.getElementById('undo-btn').addEventListener('click', () => {
            this.websocketManager.undo();
        });

        document.getElementById('redo-btn').addEventListener('click', () => {
            this.websocketManager.redo();
        });

        document.getElementById('clear-btn').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear the entire canvas?')) {
                this.websocketManager.clearCanvas();
                this.canvasManager.clear();
            }
        });
    }

    updateToolButtons(activeId) {
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(activeId).classList.add('active');
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+Z or Cmd+Z for undo
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                this.websocketManager.undo();
            }
            
            // Ctrl+Y or Cmd+Shift+Z for redo
            if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                e.preventDefault();
                this.websocketManager.redo();
            }
        });
    }

    updateUsers(users) {
        this.users = users;
        const userCount = document.getElementById('user-count');
        const usersList = document.getElementById('users-list');
        
        if (userCount) {
            userCount.textContent = users.length;
        }
        
        if (usersList) {
            usersList.innerHTML = users.map(user => `
                <div class="user-badge">
                    <span class="user-color-dot" style="background-color: ${user.color}"></span>
                    <span>${user.name}</span>
                </div>
            `).join('');
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new AppManager();
    app.init();
    window.appManager = app;
});

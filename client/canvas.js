/**
 * Canvas Drawing Logic
 * Handles all canvas drawing operations, path optimization, and rendering
 */

class CanvasManager {
    constructor(canvasId, cursorCanvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.cursorCanvas = document.getElementById(cursorCanvasId);
        this.cursorCtx = this.cursorCanvas.getContext('2d');
        
        this.setupCanvas();
        this.setupEventListeners();
        
        // Drawing state
        this.isDrawing = false;
        this.currentStroke = null;
        this.currentPath = [];
        this.lastPoint = null;
        
        // Tool settings
        this.tool = 'brush';
        this.color = '#000000';
        this.lineWidth = 5;
        
        // Remote cursors
        this.remoteCursors = new Map();
        
        // Stroke optimization
        this.pointThreshold = 2; // Minimum distance between points
    }

    setupCanvas() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.cursorCanvas.width = rect.width;
        this.cursorCanvas.height = rect.height;
        
        // High DPI support
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.cursorCanvas.width = rect.width * dpr;
        this.cursorCanvas.height = rect.height * dpr;
        
        this.ctx.scale(dpr, dpr);
        this.cursorCtx.scale(dpr, dpr);
        
        // Set canvas display size
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        this.cursorCanvas.style.width = rect.width + 'px';
        this.cursorCanvas.style.height = rect.height + 'px';
        
        // Set canvas drawing properties
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.imageSmoothingEnabled = true;
    }

    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.canvas.addEventListener('mouseleave', this.handleMouseUp.bind(this));
        
        // Touch events for mobile support
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this));
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this));
        this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this));
        
        // Prevent context menu
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.setupCanvas();
        });
    }

    getCanvasCoordinates(e) {
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        
        // Since we scale the context by dpr, coordinates should be in display pixels
        // not actual canvas pixels
        if (e.touches) {
            return {
                x: (e.touches[0].clientX - rect.left),
                y: (e.touches[0].clientY - rect.top)
            };
        }
        
        return {
            x: (e.clientX - rect.left),
            y: (e.clientY - rect.top)
        };
    }

    shouldAddPoint(x, y) {
        if (!this.lastPoint) return true;
        
        const dx = x - this.lastPoint.x;
        const dy = y - this.lastPoint.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        return distance >= this.pointThreshold;
    }

    handleMouseDown(e) {
        this.startDrawing(this.getCanvasCoordinates(e));
    }

    handleMouseMove(e) {
        const coords = this.getCanvasCoordinates(e);
        
        if (this.isDrawing) {
            this.continueDrawing(coords);
        }
        
        // Update local cursor position for other users
        if (window.websocketManager) {
            window.websocketManager.sendCursorMove(coords);
        }
    }

    handleMouseUp(e) {
        this.stopDrawing();
    }

    handleTouchStart(e) {
        e.preventDefault();
        this.startDrawing(this.getCanvasCoordinates(e));
    }

    handleTouchMove(e) {
        e.preventDefault();
        const coords = this.getCanvasCoordinates(e);
        
        if (this.isDrawing) {
            this.continueDrawing(coords);
        }
        
        if (window.websocketManager) {
            window.websocketManager.sendCursorMove(coords);
        }
    }

    handleTouchEnd(e) {
        e.preventDefault();
        this.stopDrawing();
    }

    startDrawing(coords) {
        this.isDrawing = true;
        this.currentPath = [coords];
        this.lastPoint = coords;
        
        // Notify WebSocket manager
        if (window.websocketManager) {
            this.currentStroke = window.websocketManager.startStroke(coords, {
                tool: this.tool,
                color: this.color,
                lineWidth: this.lineWidth
            });
        }
        
        this.drawPoint(coords, true);
    }

    continueDrawing(coords) {
        if (!this.isDrawing) return;
        
        // Path optimization: only add point if it's far enough from last point
        if (this.shouldAddPoint(coords.x, coords.y)) {
            this.currentPath.push(coords);
            this.lastPoint = coords;
            
            // Draw locally
            this.drawPoint(coords, false);
            
            // Send to server
            if (window.websocketManager && this.currentStroke) {
                window.websocketManager.addPoint(this.currentStroke, coords);
            }
        }
    }

    stopDrawing() {
        if (!this.isDrawing) return;
        
        this.isDrawing = false;
        
        if (window.websocketManager && this.currentStroke) {
            window.websocketManager.endStroke(this.currentStroke);
        }
        
        this.currentStroke = null;
        this.currentPath = [];
        this.lastPoint = null;
    }

    drawPoint(point, isStart) {
        this.ctx.globalCompositeOperation = this.tool === 'eraser' ? 'destination-out' : 'source-over';
        this.ctx.strokeStyle = this.color;
        this.ctx.lineWidth = this.lineWidth;
        
        if (isStart) {
            this.ctx.beginPath();
            this.ctx.moveTo(point.x, point.y);
        } else {
            this.ctx.lineTo(point.x, point.y);
            this.ctx.stroke();
        }
    }

    // Draw a complete stroke (for remote strokes)
    drawStroke(stroke) {
        if (!stroke || !stroke.points || stroke.points.length === 0) return;
        
        const points = stroke.points;
        this.ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
        this.ctx.strokeStyle = stroke.color;
        this.ctx.lineWidth = stroke.lineWidth;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.ctx.beginPath();
        this.ctx.moveTo(points[0].x, points[0].y);
        
        for (let i = 1; i < points.length; i++) {
            this.ctx.lineTo(points[i].x, points[i].y);
        }
        
        this.ctx.stroke();
    }

    // Draw remote stroke start
    drawRemoteStart(data) {
        const { x, y, color, lineWidth, tool, userColor } = data;
        
        this.ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
    }

    // Draw remote stroke point
    drawRemotePoint(data) {
        const { x, y } = data;
        this.ctx.lineTo(x, y);
        this.ctx.stroke();
    }

    // Draw remote stroke end
    drawRemoteEnd() {
        // Stroke already completed
    }

    // Handle undo - redraw all active strokes
    handleUndo(strokeId) {
        this.redrawCanvas();
    }

    // Handle redo - redraw all active strokes
    handleRedo(strokeId) {
        this.redrawCanvas();
    }

    // Clear canvas
    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Redraw entire canvas from strokes array
    redrawCanvas(strokes) {
        this.clear();
        
        if (!strokes || strokes.length === 0) return;
        
        strokes.forEach(stroke => {
            this.drawStroke(stroke);
        });
    }

    // Update tool
    setTool(tool) {
        this.tool = tool;
    }

    // Update color
    setColor(color) {
        this.color = color;
    }

    // Update line width
    setLineWidth(width) {
        this.lineWidth = width;
    }

    // Update remote cursor position
    updateRemoteCursor(userId, coords, userColor, userName) {
        this.remoteCursors.set(userId, { coords, userColor, userName });
        this.drawCursors();
    }

    // Remove remote cursor
    removeRemoteCursor(userId) {
        this.remoteCursors.delete(userId);
        this.drawCursors();
    }

    // Draw all remote cursors
    drawCursors() {
        this.cursorCtx.clearRect(0, 0, this.cursorCanvas.width, this.cursorCanvas.height);
        
        this.remoteCursors.forEach(({ coords, userColor, userName }) => {
            // Draw cursor dot
            this.cursorCtx.fillStyle = userColor;
            this.cursorCtx.beginPath();
            this.cursorCtx.arc(coords.x, coords.y, 4, 0, Math.PI * 2);
            this.cursorCtx.fill();
            
            // Draw cursor border
            this.cursorCtx.strokeStyle = 'white';
            this.cursorCtx.lineWidth = 2;
            this.cursorCtx.stroke();
            
            // Draw user label
            if (userName) {
                this.cursorCtx.fillStyle = 'rgba(0, 0, 0, 0.7)';
                this.cursorCtx.font = '10px sans-serif';
                this.cursorCtx.textAlign = 'center';
                this.cursorCtx.fillText(userName, coords.x, coords.y - 10);
            }
        });
    }
}

// Export for use in other files
window.CanvasManager = CanvasManager;

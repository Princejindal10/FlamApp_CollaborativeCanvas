/**
 * DrawingState - Manages canvas state and undo/redo history
 * 
 * Strategy:
 * - Maintains a linear history of strokes
 * - Undo/redo operations are synchronized across all clients
 * - Each stroke has a unique ID and can be marked as active/inactive
 */
class DrawingState {
  constructor() {
    // All strokes ever drawn (including undone ones)
    this.strokes = new Map();
    // Ordered list of active stroke IDs (for rendering order)
    this.strokeOrder = [];
    // Stack of undone stroke IDs (for redo)
    this.undoneStrokes = [];
    this.nextStrokeId = 1;
  }

  /**
   * Start a new stroke
   */
  startStroke(userId, { x, y, color, lineWidth, tool }) {
    const strokeId = `stroke-${this.nextStrokeId++}`;
    const stroke = {
      id: strokeId,
      userId,
      tool: tool || 'brush',
      color,
      lineWidth,
      points: [{ x, y }],
      timestamp: Date.now(),
      active: true
    };

    this.strokes.set(strokeId, stroke);
    this.strokeOrder.push(strokeId);
    
    // Clear redo stack when new stroke is created
    this.undoneStrokes = [];

    return strokeId;
  }

  /**
   * Add a point to an existing stroke
   */
  addPoint(strokeId, { x, y }) {
    const stroke = this.strokes.get(strokeId);
    if (stroke && stroke.active) {
      stroke.points.push({ x, y });
    }
  }

  /**
   * End a stroke
   */
  endStroke(strokeId) {
    const stroke = this.strokes.get(strokeId);
    if (stroke) {
      stroke.active = false;
    }
  }

  /**
   * Undo the last stroke
   * Returns the undone stroke or null if nothing to undo
   */
  undo() {
    // Find the last active stroke
    for (let i = this.strokeOrder.length - 1; i >= 0; i--) {
      const strokeId = this.strokeOrder[i];
      const stroke = this.strokes.get(strokeId);
      
      if (stroke && stroke.active) {
        stroke.active = false;
        this.undoneStrokes.push(strokeId);
        return stroke;
      }
    }
    
    return null;
  }

  /**
   * Redo the last undone stroke
   * Returns the redone stroke or null if nothing to redo
   */
  redo() {
    if (this.undoneStrokes.length === 0) {
      return null;
    }

    const strokeId = this.undoneStrokes.pop();
    const stroke = this.strokes.get(strokeId);
    
    if (stroke) {
      stroke.active = true;
      return stroke;
    }
    
    return null;
  }

  /**
   * Clear all strokes
   */
  clear() {
    this.strokes.clear();
    this.strokeOrder = [];
    this.undoneStrokes = [];
    this.nextStrokeId = 1;
  }

  /**
   * Get all active strokes for rendering
   */
  getStrokes() {
    return Array.from(this.strokes.values())
      .filter(stroke => stroke.active)
      .sort((a, b) => {
        const aIndex = this.strokeOrder.indexOf(a.id);
        const bIndex = this.strokeOrder.indexOf(b.id);
        return aIndex - bIndex;
      });
  }

  /**
   * Get stroke by ID
   */
  getStroke(strokeId) {
    return this.strokes.get(strokeId);
  }
}

module.exports = { DrawingState };

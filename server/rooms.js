/**
 * RoomManager - Manages user rooms and user information
 */
class RoomManager {
  constructor() {
    // Map of roomId -> Set of socketIds
    this.rooms = new Map();
    // Map of socketId -> userInfo
    this.users = new Map();
    // Map of socketId -> roomId
    this.userRooms = new Map();
  }

  joinRoom(socketId, roomId, userInfo) {
    // Leave previous room if exists
    const previousRoom = this.userRooms.get(socketId);
    if (previousRoom && previousRoom !== roomId) {
      this.leaveRoom(socketId, previousRoom);
    }

    // Initialize room if doesn't exist
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Set());
    }

    // Add user to room
    this.rooms.get(roomId).add(socketId);
    this.userRooms.set(socketId, roomId);
    this.users.set(socketId, userInfo);
  }

  leaveRoom(socketId, roomId) {
    if (this.rooms.has(roomId)) {
      this.rooms.get(roomId).delete(socketId);
      
      // Clean up empty rooms
      if (this.rooms.get(roomId).size === 0) {
        this.rooms.delete(roomId);
      }
    }
    
    this.userRooms.delete(socketId);
    this.users.delete(socketId);
  }

  getRoomUsers(roomId) {
    if (!this.rooms.has(roomId)) {
      return [];
    }

    const socketIds = Array.from(this.rooms.get(roomId));
    return socketIds.map(socketId => ({
      id: socketId,
      ...this.users.get(socketId)
    }));
  }

  getUserInfo(socketId) {
    return this.users.get(socketId);
  }

  getRoomForUser(socketId) {
    return this.userRooms.get(socketId);
  }
}

module.exports = { RoomManager };

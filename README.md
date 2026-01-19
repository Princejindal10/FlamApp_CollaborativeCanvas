# Collaborative Canvas - Multi-User Drawing Application

A real-time collaborative drawing application where multiple users can draw simultaneously on the same canvas with instant synchronization.

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

### Installation

1. Clone or download this repository
2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

The application will be running and ready to use!

## 🧪 Testing with Multiple Users

To test the collaborative features:

1. **Multiple Browser Windows**: Open `http://localhost:3000` in multiple browser windows or tabs
2. **Different Devices**: Access the server from different devices on the same network using `http://YOUR_IP:3000`
3. **Incognito Mode**: Open multiple incognito/private windows for separate sessions

### Testing Scenarios

- **Real-time Drawing**: Draw in one window and see it appear instantly in others
- **User Cursors**: Move your mouse and see cursor indicators for other users
- **Undo/Redo**: Test global undo/redo - when one user undoes, all users see the change
- **Multiple Tools**: Try brush and eraser tools simultaneously
- **Color Changes**: Each user gets a unique color indicator
- **User Management**: Watch the user count and list update as users join/leave

## 🎨 Features

### Drawing Tools
- **Brush Tool**: Draw with customizable colors and stroke widths
- **Eraser Tool**: Erase parts of the drawing
- **Color Picker**: Choose any color for your brush
- **Size Slider**: Adjust stroke width from 1-50 pixels

### Real-time Collaboration
- **Live Synchronization**: See other users' drawings as they draw (not after completion)
- **User Cursors**: Visual indicators showing where other users are drawing
- **User Management**: See who's online with color-coded user badges
- **Connection Status**: Visual indicator of WebSocket connection status

### Advanced Features
- **Global Undo/Redo**: Undo/redo operations synchronized across all users
- **Keyboard Shortcuts**: 
  - `Ctrl+Z` / `Cmd+Z`: Undo
  - `Ctrl+Y` / `Cmd+Shift+Z`: Redo
- **Clear Canvas**: Clear the entire canvas (affects all users)
- **Mobile Touch Support**: Works on touch devices

## 📁 Project Structure

```
collaborative-canvas/
├── client/
│   ├── index.html          # Main HTML file
│   ├── style.css           # Stylesheet
│   ├── canvas.js           # Canvas drawing logic
│   ├── websocket.js        # WebSocket client
│   └── main.js            # App initialization
├── server/
│   ├── server.js          # Express + Socket.io server
│   ├── rooms.js           # Room management
│   └── drawing-state.js   # Canvas state management
├── package.json
├── README.md
└── ARCHITECTURE.md        # Technical architecture documentation
```

## 🛠️ Technical Stack

- **Frontend**: Vanilla JavaScript (ES6+), HTML5 Canvas API
- **Backend**: Node.js, Express.js
- **Real-time Communication**: Socket.io (WebSockets)
- **No External Drawing Libraries**: All canvas operations implemented from scratch

## 📝 Known Limitations

1. **No Persistence**: Canvas state is lost when server restarts
2. **Single Room**: Currently supports one default room (multi-room support can be added)
3. **No Authentication**: Users are identified by socket ID only
4. **No Drawing History Limit**: Undo/redo history grows indefinitely (could be optimized)
5. **No Conflict Resolution for Overlapping Strokes**: Last stroke wins (by design)
6. **Performance**: May slow down with very large numbers of strokes (1000+)

## ⏱️ Time Spent

- **Initial Setup**: 1 hour
- **Canvas Drawing Logic**: 3 hours
- **WebSocket Implementation**: 2 hours
- **Undo/Redo System**: 2 hours
- **User Management & UI**: 2 hours
- **Testing & Bug Fixes**: 1 hour
- **Documentation**: 1 hour

**Total**: ~12 hours

## 🔧 Development

### Running in Development Mode

For auto-restart on file changes:
```bash
npm run dev
```

(Requires `nodemon` - install globally or add to devDependencies)

### Port Configuration

Change the port by setting the `PORT` environment variable:
```bash
PORT=8080 npm start
```

## 🐛 Troubleshooting

### Connection Issues
- Ensure the server is running before opening the browser
- Check browser console for WebSocket errors
- Verify firewall settings allow connections on port 3000

### Canvas Not Drawing
- Check browser console for JavaScript errors
- Ensure WebSocket connection is established (check status indicator)
- Try refreshing the page

### Undo/Redo Not Working
- Ensure you're connected to the server
- Check that strokes have been drawn before attempting undo
- Verify in browser console for any error messages

## 📄 License

MIT License - feel free to use this project for learning and development.

## 🙏 Acknowledgments

Built as a technical assessment demonstrating:
- Real-time WebSocket communication
- Canvas API mastery
- State synchronization across multiple clients
- Collaborative application architecture

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const cors = require('cors');

const app = express();
app.use(cors()); // Allow all CORS requests for Express

const server = http.createServer(app);
const io = new Server(server, {
    maxHttpBufferSize: 1e8, // 100 MB
    cors: {
        origin: "*", // Allow all origins (for now, can be restricted later)
        methods: ["GET", "POST"]
    }
});

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
    console.log('A user connected');

    socket.on('join', (username) => {
        socket.username = username;
        io.emit('message', {
            user: 'System',
            text: `${username} has joined the chat`,
            type: 'system'
        });
    });

    socket.on('chat message', (msgData) => {
        // msgData should be { type: 'text'|'image'|'audio', content: '...', fileName?: '...' }
        const payload = typeof msgData === 'string'
            ? { type: 'text', content: msgData }
            : msgData;

        if (payload.type === 'audio') {
            console.log(`Audio message received from ${socket.username}, size: ${payload.content.length}`);
        }

        io.emit('message', {
            user: socket.username,
            ...payload
        });
    });

    socket.on('disconnect', () => {
        if (socket.username) {
            io.emit('message', {
                user: 'System',
                text: `${socket.username} has left the chat`,
                type: 'system'
            });
        }
    });
});

function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    const ip = getLocalIp();
    console.log(`Server running at http://${ip}:${PORT}`);
    console.log(`Share this URL with friends on the same Wi-Fi!`);
});

class DrawingBoard {
    constructor() {
        this.canvas = document.getElementById('board');
        this.ctx = this.canvas.getContext('2d');
        
        this.drawing = false;
        this.lastX = 0;
        this.lastY = 0;
        
        this.brush = {
            color: '#000000',
            size: 3,
            mode: 'pen' // 'pen' or 'eraser'
        };
        
        this.history = [];
        this.historyStep = -1;
        
        this.socket = null;
        this.roomName = '';
        
        this.init();
    }
    
    init() {
        // Resize canvas to fit window
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Setup canvas drawing events
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', () => this.stopDrawing());
        this.canvas.addEventListener('mouseout', () => this.stopDrawing());
        
        // Touch events for mobile
        this.canvas.addEventListener('touchstart', (e) => this.startDrawing(e));
        this.canvas.addEventListener('touchmove', (e) => this.draw(e));
        this.canvas.addEventListener('touchend', () => this.stopDrawing());
        
        // Toolbar events
        this.setupToolbarEvents();
        
        // WebSocket connection
        this.setupWebSocket();
        
        // Save initial state
        this.saveHistory();
    }
    
    resizeCanvas() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.redraw();
    }
    
    setupToolbarEvents() {
        // Brush size
        const brushSize = document.getElementById('brush-size');
        brushSize.addEventListener('change', (e) => {
            this.brush.size = e.target.value;
            document.getElementById('size-display').textContent = e.target.value + 'px';
        });
        
        // Brush color
        const brushColor = document.getElementById('brush-color');
        brushColor.addEventListener('change', (e) => {
            this.brush.color = e.target.value;
        });
        
        // Pen tool
        document.getElementById('btn-pen').addEventListener('click', () => {
            this.brush.mode = 'pen';
            document.getElementById('btn-pen').classList.add('active');
            document.getElementById('btn-eraser').classList.remove('active');
        });
        
        // Eraser tool
        document.getElementById('btn-eraser').addEventListener('click', () => {
            this.brush.mode = 'eraser';
            document.getElementById('btn-eraser').classList.add('active');
            document.getElementById('btn-pen').classList.remove('active');
        });
        
        // Undo button
        document.getElementById('btn-undo').addEventListener('click', () => this.undo());
        
        // Clear button
        document.getElementById('btn-clear').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear the entire whiteboard?')) {
                this.clearBoard();
            }
        });
        
        // Username
        const usernameInput = document.getElementById('username');
        usernameInput.addEventListener('change', (e) => {
            this.sendMessage({
                type: 'username',
                username: e.target.value
            });
        });
        
        // Download button
        document.getElementById('btn-download').addEventListener('click', () => this.downloadBoard());
        
        // Home button
        document.getElementById('btn-home').addEventListener('click', () => {
            window.location.href = '/';
        });
    }
    
    setupWebSocket() {
        const roomId = window.roomId || 'default';
        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const socketUrl = wsProtocol + '//' + window.location.host + '/ws/board/' + roomId + '/';
        
        this.socket = new WebSocket(socketUrl);
        
        this.socket.onopen = (e) => {
            console.log('WebSocket connection established');
            this.showNotification('Connected to whiteboard');
            
            // Send username on connect
            const username = document.getElementById('username').value;
            this.sendMessage({
                type: 'username',
                username: username
            });
        };
        
        this.socket.onmessage = (e) => {
            const message = JSON.parse(e.data);
            
            if (message.type === 'draw') {
                this.drawRemote(message.data);
            } else if (message.type === 'clear') {
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            } else if (message.type === 'notification') {
                this.showNotification(message.message);
            }
        };
        
        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.showNotification('Connection error!');
        };
        
        this.socket.onclose = (e) => {
            console.log('WebSocket connection closed');
            this.showNotification('Disconnected from whiteboard');
            // Attempt to reconnect after 3 seconds
            setTimeout(() => this.setupWebSocket(), 3000);
        };
    }
    
    startDrawing(e) {
        this.drawing = true;
        const pos = this.getMousePos(e);
        this.lastX = pos.x;
        this.lastY = pos.y;
    }
    
    draw(e) {
        if (!this.drawing) return;
        
        const pos = this.getMousePos(e);
        const x = pos.x;
        const y = pos.y;
        
        // Draw locally
        this.drawLine(this.lastX, this.lastY, x, y);
        
        // Send to server
        this.sendMessage({
            type: 'draw',
            x: x,
            y: y,
            fromX: this.lastX,
            fromY: this.lastY,
            color: this.brush.color,
            size: this.brush.size,
            mode: this.brush.mode
        });
        
        this.lastX = x;
        this.lastY = y;
    }
    
    stopDrawing() {
        if (this.drawing) {
            this.drawing = false;
            this.saveHistory();
        }
    }
    
    drawLine(fromX, fromY, toX, toY, isRemote = false) {
        if (this.brush.mode === 'eraser') {
            // Eraser mode
            this.ctx.clearRect(toX - this.brush.size / 2, toY - this.brush.size / 2, this.brush.size, this.brush.size);
        } else {
            // Pen mode
            this.ctx.beginPath();
            this.ctx.moveTo(fromX, fromY);
            this.ctx.lineTo(toX, toY);
            this.ctx.strokeStyle = this.brush.color;
            this.ctx.lineWidth = this.brush.size;
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';
            this.ctx.stroke();
        }
    }
    
    drawRemote(data) {
        // Draw line from another user
        if (data.mode === 'eraser') {
            this.ctx.clearRect(data.x - data.size / 2, data.y - data.size / 2, data.size, data.size);
        } else {
            this.ctx.beginPath();
            this.ctx.moveTo(data.fromX, data.fromY);
            this.ctx.lineTo(data.x, data.y);
            this.ctx.strokeStyle = data.color;
            this.ctx.lineWidth = data.size;
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';
            this.ctx.stroke();
        }
    }
    
    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        
        if (e.touches) {
            // Touch event
            return {
                x: e.touches[0].clientX - rect.left,
                y: e.touches[0].clientY - rect.top
            };
        } else {
            // Mouse event
            return {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
        }
    }
    
    saveHistory() {
        const canvasData = this.canvas.toDataURL();
        this.historyStep++;
        
        if (this.historyStep < this.history.length) {
            this.history.length = this.historyStep;
        }
        
        this.history.push(canvasData);
    }
    
    undo() {
        if (this.historyStep > 0) {
            this.historyStep--;
            const img = new Image();
            img.src = this.history[this.historyStep];
            img.onload = () => {
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
                this.ctx.drawImage(img, 0, 0);
            };
        }
    }
    
    redraw() {
        if (this.historyStep >= 0 && this.history[this.historyStep]) {
            const img = new Image();
            img.src = this.history[this.historyStep];
            img.onload = () => {
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
                this.ctx.drawImage(img, 0, 0);
            };
        }
    }
    
    clearBoard() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.saveHistory();
        
        this.sendMessage({
            type: 'clear'
        });
    }
    
    downloadBoard() {
        const link = document.createElement('a');
        link.href = this.canvas.toDataURL('image/png');
        link.download = 'whiteboard-' + new Date().getTime() + '.png';
        link.click();
        this.showNotification('Whiteboard downloaded!');
    }
    
    sendMessage(data) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(data));
        }
    }
    
    showNotification(message) {
        const notificationArea = document.getElementById('notification-area');
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notificationArea.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    new DrawingBoard();
});

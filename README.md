# Live Collaborative Whiteboard with Django & Channels

A real-time collaborative whiteboard web application built with Django, Django Channels, and HTML5 Canvas API.

## Features

✨ **Core Features:**
- Real-time collaborative drawing with WebSockets
- Multiple users can draw simultaneously in the same room
- Pen and eraser tools
- Customizable brush size and colors
- Undo functionality
- Clear board option
- Download whiteboard as PNG image
- User presence indicators
- Notification system

🛠️ **Tech Stack:**
- **Backend:** Django 4.2 + Django Channels 4.0
- **Frontend:** HTML5 Canvas API + Vanilla JavaScript
- **Real-time Communication:** WebSockets
- **Database:** SQLite (can be upgraded to PostgreSQL)

## Project Structure

```
whiteboard/
├── whiteboard/
│   ├── settings.py          # Django settings (Channels config)
│   ├── asgi.py              # ASGI application (WebSocket routing)
│   ├── urls.py              # URL configuration
│   ├── wsgi.py              # WSGI application
│   └── __init__.py
├── board/
│   ├── consumers.py         # WebSocket consumer (real-time logic)
│   ├── routing.py           # WebSocket URL patterns
│   ├── views.py             # Django views
│   ├── models.py            # Database models (Whiteboard, Stroke)
│   ├── admin.py             # Django admin configuration
│   ├── urls.py              # App URL patterns
│   ├── templates/
│   │   └── board/
│   │       ├── index.html   # Home page
│   │       └── whiteboard.html  # Drawing board page
│   ├── static/
│   │   ├── css/
│   │   │   └── style.css    # Styling
│   │   └── js/
│   │       └── whiteboard.js    # Canvas drawing logic & WebSocket
│   ├── __init__.py
│   └── apps.py
├── manage.py
└── requirements.txt
```

## Installation & Setup

### 1. Clone/Navigate to the project
```bash
cd "c:\Users\pavan\OneDrive\Desktop\fsd abl\whiteboard"
```

### 2. Create a Virtual Environment (Recommended)
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Or macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Run Migrations
```bash
python manage.py migrate
```

### 5. Create a Superuser (Optional - for Django Admin)
```bash
python manage.py createsuperuser
```

### 6. Run the Development Server

**Option A: Using Daphne (Recommended for Channels)**
```bash
pip install daphne
daphne -b 0.0.0.0 -p 8000 whiteboard.asgi:application
```

**Option B: Using Django's development server**
```bash
python manage.py runserver
```

### 7. Access the Application
- Open your browser and navigate to: **http://127.0.0.1:8000**
- Enter a room name and start drawing!
- Open multiple browser tabs with the same room name to collaborate in real-time

## Usage

### Creating/Joining a Room
1. Enter a room name on the home page
2. Click "Enter Whiteboard Room"
3. Share the same room name with others to collaborate

### Drawing Tools
- **Pen Tool:** Default drawing tool
- **Eraser:** Click to activate and erase strokes
- **Brush Size:** Adjustable from 1-20 pixels
- **Color Picker:** Choose any color
- **Undo:** Undo the last stroke
- **Clear All:** Clear the entire board (confirmation required)

### Additional Features
- **Download:** Save the whiteboard as PNG image
- **User Name:** Change your name for better collaboration
- **Online Status:** See how many users are in the room

## How It Works

### Architecture
1. **Frontend (Canvas API):**
   - HTML5 Canvas for drawing
   - JavaScript event listeners for mouse/touch
   - WebSocket client to send/receive drawing data

2. **Backend (Django Channels):**
   - AsyncWebsocketConsumer handles real-time connections
   - Broadcasting groups for room management
   - Data persistence in SQLite database

3. **Real-time Sync (WebSockets):**
   - Each draw event sends coordinates to server
   - Server broadcasts to all users in the room
   - Drawing updates appear instantly on all clients

### Message Flow
```
Client A draws → Send JSON via WebSocket 
                 → Server receives (consumer)
                 → Broadcasts to group
                 → All clients receive update
                 → Draw on canvas
                 → Save to database
```

## Advanced Configuration

### Using Redis for Scaling
For production with multiple server instances, use Redis:

```bash
pip install channels-redis
```

Update `settings.py`:
```python
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [('127.0.0.1', 6379)],
        },
    },
}
```

### Database Models
- **Whiteboard:** Room record with name and creation time
- **Stroke:** Individual drawing stroke with user, color, size, coordinates

### Production Considerations
- Change SECRET_KEY and DEBUG=False
- Use PostgreSQL instead of SQLite for production
- Deploy with Gunicorn + Daphne
- Use Nginx as reverse proxy
- Enable HTTPS/SSL
- Configure ALLOWED_HOSTS
- Use environment variables for sensitive data

## Troubleshooting

**WebSocket Connection Failed:**
- Ensure Daphne is running (not Django dev server)
- Check firewall settings
- Verify URL format: `ws://` or `wss://`

**Drawings Not Syncing:**
- Check browser console for JavaScript errors
- Verify WebSocket connection in Network tab
- Check Django/Daphne logs

**Database Issues:**
- Run `python manage.py migrate`
- Check file permissions on db.sqlite3

## Future Enhancements

- [ ] Collaborative cursors (see where others are pointing)
- [ ] Real-time chat in whiteboard
- [ ] Board history/playback
- [ ] Shape tools (rectangle, circle, line)
- [ ] Text tool
- [ ] Multiple page support
- [ ] Authentication & permissions
- [ ] Board sharing links
- [ ] Mobile app (React Native/Flutter)

## License

MIT License - Feel free to use in your projects!

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review WebSocket connections in browser DevTools
3. Check Django logs for backend errors

---

**Happy Drawing! 🎨**

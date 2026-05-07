from django.shortcuts import render, redirect
from django.contrib import messages
from .models import Whiteboard
import uuid

def index(request):
    """Home page - choose between creating or joining a room"""
    return render(request, 'board/index.html')

def create_room(request):
    """Create a new whiteboard room"""
    if request.method == 'POST':
        room_name = request.POST.get('room_name', '').strip()
        password = request.POST.get('password', '').strip()
        confirm_password = request.POST.get('confirm_password', '').strip()
        
        # Validation
        if not room_name:
            messages.error(request, 'Room name is required!')
            return render(request, 'board/create_room.html')
        
        if len(room_name) > 50:
            messages.error(request, 'Room name must be less than 50 characters!')
            return render(request, 'board/create_room.html')
        
        if not password or len(password) < 4:
            messages.error(request, 'Password must be at least 4 characters!')
            return render(request, 'board/create_room.html')
        
        if password != confirm_password:
            messages.error(request, 'Passwords do not match!')
            return render(request, 'board/create_room.html')
        
        # Generate unique room ID
        room_id = str(uuid.uuid4())[:8].upper()
        
        try:
            whiteboard = Whiteboard.objects.create(
                room_id=room_id,
                name=room_name,
                password=password,
                created_by='User'
            )
            
            messages.success(request, f'Room created! Room ID: {room_id}')
            
            # Store room_id and password in session
            request.session['room_id'] = room_id
            request.session['authenticated'] = True
            
            return redirect('whiteboard', room_id=room_id)
        except Exception as e:
            messages.error(request, f'Error creating room: {str(e)}')
            return render(request, 'board/create_room.html')
    
    return render(request, 'board/create_room.html')

def join_room(request):
    """Join an existing whiteboard room"""
    if request.method == 'POST':
        room_id = request.POST.get('room_id', '').strip().upper()
        password = request.POST.get('password', '').strip()
        
        if not room_id or not password:
            messages.error(request, 'Room ID and password are required!')
            return render(request, 'board/join_room.html')
        
        try:
            whiteboard = Whiteboard.objects.get(room_id=room_id)
            
            # Verify password
            if whiteboard.password != password:
                messages.error(request, 'Invalid password!')
                return render(request, 'board/join_room.html')
            
            # Store in session
            request.session['room_id'] = room_id
            request.session['authenticated'] = True
            
            messages.success(request, f'Joined room: {whiteboard.name}')
            return redirect('whiteboard', room_id=room_id)
        
        except Whiteboard.DoesNotExist:
            messages.error(request, 'Room not found!')
            return render(request, 'board/join_room.html')
    
    return render(request, 'board/join_room.html')

def whiteboard(request, room_id):
    """Display the whiteboard"""
    # Check if user is authenticated for this room
    if request.session.get('room_id') != room_id or not request.session.get('authenticated'):
        return redirect('join_room')
    
    try:
        whiteboard = Whiteboard.objects.get(room_id=room_id)
        context = {
            'room_id': room_id,
            'room_name': whiteboard.name,
            'whiteboard': whiteboard
        }
        return render(request, 'board/whiteboard.html', context)
    except Whiteboard.DoesNotExist:
        messages.error(request, 'Room not found!')
        return redirect('index')

def logout_room(request):
    """Logout from current room"""
    request.session.flush()
    messages.success(request, 'Logged out from room')
    return redirect('index')


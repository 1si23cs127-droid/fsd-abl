import json
from channels.generic.websocket import AsyncWebsocketConsumer
from asgiref.sync import sync_to_async
from .models import Stroke, Whiteboard


class BoardConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = self.scope['url_route']['kwargs']['room_id']
        self.room_group_name = f'board_{self.room_id}'
        self.user_name = 'User'

        # Verify room exists
        room_exists = await self.check_room_exists()
        if not room_exists:
            await self.close()
            return

        # Add this connection to the room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

        # Notify others that a new user joined
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'user_joined',
                'message': f'{self.user_name} joined the whiteboard'
            }
        )

    async def disconnect(self, close_code):
        # Leave the room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

        # Notify others that user left
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'user_left',
                'message': f'{self.user_name} left the whiteboard'
            }
        )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            
            # Handle different message types
            if data.get('type') == 'draw':
                # Save stroke to database
                await self.save_stroke(data)
                
                # Broadcast to all users in the room (including sender for consistency)
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'draw_event',
                        'data': data
                    }
                )
            elif data.get('type') == 'clear':
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'clear_event',
                        'data': data
                    }
                )
            elif data.get('type') == 'username':
                self.user_name = data.get('username', 'User')
                
        except json.JSONDecodeError:
            pass

    async def draw_event(self, event):
        # Send draw event to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'draw',
            'data': event['data']
        }))

    async def clear_event(self, event):
        # Send clear event to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'clear',
            'data': event['data']
        }))

    async def user_joined(self, event):
        # Broadcast user joined message
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'message': event['message']
        }))

    async def user_left(self, event):
        # Broadcast user left message
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'message': event['message']
        }))

    @sync_to_async
    def check_room_exists(self):
        try:
            Whiteboard.objects.get(room_id=self.room_id)
            return True
        except Whiteboard.DoesNotExist:
            return False

    @sync_to_async
    def save_stroke(self, data):
        try:
            whiteboard = Whiteboard.objects.get(room_id=self.room_id)
            Stroke.objects.create(
                whiteboard=whiteboard,
                user_name=self.user_name,
                x=data.get('x', 0),
                y=data.get('y', 0),
                from_x=data.get('fromX', data.get('x', 0)),  # Add from_x
                from_y=data.get('fromY', data.get('y', 0)),  # Add from_y
                color=data.get('color', '#000000'),
                brush_size=data.get('size', 3),
                mode=data.get('mode', 'pen')
            )
        except Whiteboard.DoesNotExist:
            pass


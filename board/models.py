from django.db import models
from django.utils import timezone
import uuid

class Whiteboard(models.Model):
    room_id = models.CharField(max_length=20, unique=True, default=uuid.uuid4)
    name = models.CharField(max_length=100)
    password = models.CharField(max_length=100)
    created_by = models.CharField(max_length=100, default='Unknown')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    data = models.JSONField(default=list)  # Store drawing strokes

    def __str__(self):
        return f"{self.name} ({self.room_id})"

    class Meta:
        verbose_name_plural = "Whiteboards"


class Stroke(models.Model):
    whiteboard = models.ForeignKey(Whiteboard, on_delete=models.CASCADE, related_name='strokes')
    user_name = models.CharField(max_length=100, default='Anonymous')
    x = models.IntegerField()
    y = models.IntegerField()
    color = models.CharField(max_length=7, default='#000000')
    brush_size = models.IntegerField(default=3)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Stroke by {self.user_name} on {self.whiteboard.name}"

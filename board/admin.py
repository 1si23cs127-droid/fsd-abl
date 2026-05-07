from django.contrib import admin
from .models import Whiteboard, Stroke

@admin.register(Whiteboard)
class WhiteboardAdmin(admin.ModelAdmin):
    list_display = ('name', 'created_at', 'updated_at')
    search_fields = ('name',)
    readonly_fields = ('created_at', 'updated_at')

@admin.register(Stroke)
class StrokeAdmin(admin.ModelAdmin):
    list_display = ('user_name', 'whiteboard', 'color', 'timestamp')
    list_filter = ('whiteboard', 'timestamp')
    search_fields = ('user_name', 'whiteboard__name')
    readonly_fields = ('timestamp',)

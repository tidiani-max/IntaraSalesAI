# backend/app/routes/__init__.py
from app.routes import admin
from app.routes import agent
from app.routes import appointments
from app.routes import coupons

__all__ = [
    "admin",
    "agent", 
    "appointments",
    "coupons",
]
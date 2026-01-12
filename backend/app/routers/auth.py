from fastapi import APIRouter
from ..models import LoginRequest, LoginResponse
import base64
import json

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Simple fake users for MVP
USERS = {
    "admin": "password",
    "demo": "demo123"
}

def create_token(username: str) -> str:
    """Create a simple base64 token"""
    data = {"username": username, "is_logged_in": True}
    return base64.b64encode(json.dumps(data).encode()).decode()

def verify_token(token: str) -> dict | None:
    """Verify and decode token"""
    try:
        data = json.loads(base64.b64decode(token).decode())
        return data
    except Exception:
        return None

@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Login with username and password"""
    username = request.username.lower()
    password = request.password

    if username in USERS and USERS[username] == password:
        token = create_token(username)
        return LoginResponse(
            success=True,
            message="Login successful",
            token=token,
            username=username
        )

    return LoginResponse(
        success=False,
        message="Invalid username or password"
    )

@router.post("/verify")
async def verify(token: str):
    """Verify a session token"""
    data = verify_token(token)
    if data:
        return {"valid": True, "username": data.get("username")}
    return {"valid": False}

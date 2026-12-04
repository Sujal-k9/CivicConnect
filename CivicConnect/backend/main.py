import os
import uuid
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Dict, List

from fastapi import (
    FastAPI, Depends, HTTPException, UploadFile, File, Form,
    WebSocket, WebSocketDisconnect
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy import (
    create_engine, Column, Integer, String, Text, DateTime,
    ForeignKey, Boolean
)
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from pydantic import BaseModel, EmailStr
from passlib.context import CryptContext

# ---------------- CONFIGURATION ----------------

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://civicuser:civicpass@localhost:5432/civicconnect"
)
SECRET_KEY = os.getenv("SECRET_KEY", "change-this-secret-key")
ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60 * 24

UPLOAD_DIR = Path("/app/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="CivicConnect API", version="1.1")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# ---------------- DATABASE ----------------

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/login")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------- DATABASE MODELS ----------------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    role = Column(String(20), default="citizen")
    created_at = Column(DateTime, default=datetime.utcnow)


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(100), nullable=False)
    location = Column(String(300), nullable=False)
    latitude = Column(String(30), nullable=True)
    longitude = Column(String(30), nullable=True)
    image = Column(String(500), nullable=True)
    status = Column(String(30), default="Submitted")
    priority = Column(String(20), default="Normal")
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class ComplaintHistory(Base):
    __tablename__ = "complaint_history"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    old_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=False)
    remarks = Column(Text, nullable=True)
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=True)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(bind=engine)


# ---------------- PYDANTIC SCHEMAS ----------------

class RegisterSchema(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginSchema(BaseModel):
    email: EmailStr
    password: str


class StatusSchema(BaseModel):
    status: str


class StaffSchema(BaseModel):
    name: str
    email: EmailStr
    password: str


# ---------------- AUTHENTICATION ----------------

def hash_password(password):
    return pwd_context.hash(password)


def verify_password(password, hashed):
    return pwd_context.verify(password, hashed)


def create_token(user):
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=TOKEN_EXPIRE_MINUTES)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    credentials_error = HTTPException(
        status_code=401,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"}
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload.get("sub"))
    except (JWTError, ValueError, TypeError):
        raise credentials_error

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise credentials_error
    return user


def admin_required(user=Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ---------------- SERIALIZATION / HELPERS ----------------

def complaint_to_dict(c, db):
    citizen = db.query(User).filter(User.id == c.user_id).first()
    staff = db.query(User).filter(User.id == c.assigned_to).first() if c.assigned_to else None
    return {
        "id": c.id,
        "title": c.title,
        "description": c.description,
        "category": c.category,
        "location": c.location,
        "latitude": c.latitude,
        "longitude": c.longitude,
        "image": c.image,
        "status": c.status,
        "priority": c.priority,
        "user_id": c.user_id,
        "citizen_name": citizen.name if citizen else "Unknown",
        "assigned_to": c.assigned_to,
        "staff_name": staff.name if staff else None,
        "created_at": c.created_at.isoformat() if c.created_at else None,
        "updated_at": c.updated_at.isoformat() if c.updated_at else None
    }


def history_to_dict(item, db):
    updater = db.query(User).filter(User.id == item.updated_by).first() if item.updated_by else None
    return {
        "id": item.id,
        "complaint_id": item.complaint_id,
        "old_status": item.old_status,
        "new_status": item.new_status,
        "remarks": item.remarks,
        "updated_by": item.updated_by,
        "updated_by_name": updater.name if updater else "System",
        "created_at": item.created_at.isoformat() if item.created_at else None
    }


def notification_to_dict(item):
    return {
        "id": item.id,
        "complaint_id": item.complaint_id,
        "message": item.message,
        "is_read": item.is_read,
        "created_at": item.created_at.isoformat() if item.created_at else None
    }


def create_notification(db, user_id, complaint_id, message):
    item = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        message=message
    )
    db.add(item)
    db.flush()
    return item


# ---------------- WEBSOCKET CONNECTION MANAGER ----------------

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        self.active_connections.setdefault(user_id, []).append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: int):
        connections = self.active_connections.get(user_id, [])
        if websocket in connections:
            connections.remove(websocket)
        if not connections:
            self.active_connections.pop(user_id, None)

    async def send_to_user(self, user_id: int, data: dict):
        connections = self.active_connections.get(user_id, [])
        disconnected = []
        for connection in connections:
            try:
                await connection.send_json(data)
            except Exception:
                disconnected.append(connection)
        for connection in disconnected:
            self.disconnect(connection, user_id)


manager = ConnectionManager()


# ---------------- BASIC ROUTES ----------------

@app.get("/")
def home():
    return {"message": "Welcome to CivicConnect API", "status": "Running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


# ---------------- REGISTRATION / LOGIN ----------------

@app.post("/register")
def register(data: RegisterSchema, db: Session = Depends(get_db)):
    if len(data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must contain at least 8 characters")
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        name=data.name,
        email=data.email,
        password=hash_password(data.password),
        role="citizen"
    )
    db.add(user)
    db.commit()
    return {"message": "Registration successful"}


@app.post("/login")
def login(data: LoginSchema, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return {
        "access_token": create_token(user),
        "token_type": "bearer",
        "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}
    }


@app.get("/me")
def get_me(user=Depends(get_current_user)):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role}


# ---------------- CREATE COMPLAINT ----------------

@app.post("/complaints")
def create_complaint(
    title: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    location: str = Form(...),
    latitude: str = Form(""),
    longitude: str = Form(""),
    priority: str = Form("Normal"),
    image: UploadFile | None = File(None),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if user.role != "citizen":
        raise HTTPException(status_code=403, detail="Only citizens can submit complaints")

    image_path = None
    if image and image.filename:
        allowed = {".jpg", ".jpeg", ".png", ".webp"}
        extension = Path(image.filename).suffix.lower()
        if extension not in allowed:
            raise HTTPException(status_code=400, detail="Only JPG, PNG and WEBP images are allowed")
        filename = f"{uuid.uuid4().hex}{extension}"
        destination = UPLOAD_DIR / filename
        try:
            with destination.open("wb") as buffer:
                shutil.copyfileobj(image.file, buffer)
        finally:
            image.file.close()
        image_path = f"/uploads/{filename}"

    complaint = Complaint(
        title=title,
        description=description,
        category=category,
        location=location,
        latitude=latitude or None,
        longitude=longitude or None,
        priority=priority if priority in ["Low", "Normal", "High"] else "Normal",
        image=image_path,
        user_id=user.id
    )
    db.add(complaint)
    db.flush()

    db.add(ComplaintHistory(
        complaint_id=complaint.id,
        old_status=None,
        new_status="Submitted",
        remarks="Complaint submitted successfully",
        updated_by=user.id
    ))
    db.commit()
    db.refresh(complaint)

    return {
        "message": "Complaint submitted successfully",
        "complaint": complaint_to_dict(complaint, db)
    }


# ---------------- GET COMPLAINTS / DETAILS ----------------

@app.get("/complaints")
def get_complaints(user=Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Complaint)
    if user.role == "citizen":
        query = query.filter(Complaint.user_id == user.id)
    elif user.role == "staff":
        query = query.filter(Complaint.assigned_to == user.id)
    complaints = query.order_by(Complaint.created_at.desc()).all()
    return [complaint_to_dict(c, db) for c in complaints]


@app.get("/complaints/{complaint_id}")
def get_complaint(
    complaint_id: int,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    if user.role == "citizen" and complaint.user_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    if user.role == "staff" and complaint.assigned_to != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return complaint_to_dict(complaint, db)


# ---------------- COMPLAINT TIMELINE ----------------

@app.get("/complaints/{complaint_id}/timeline")
def get_complaint_timeline(
    complaint_id: int,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    if user.role == "citizen" and complaint.user_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    if user.role == "staff" and complaint.assigned_to != user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    history = db.query(ComplaintHistory).filter(
        ComplaintHistory.complaint_id == complaint_id
    ).order_by(ComplaintHistory.created_at.asc(), ComplaintHistory.id.asc()).all()
    return [history_to_dict(item, db) for item in history]


# ---------------- UPDATE STATUS ----------------

@app.patch("/complaints/{complaint_id}/status")
async def update_status(
    complaint_id: int,
    data: StatusSchema,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    allowed_statuses = ["Under Review", "Assigned", "In Progress", "Resolved", "Closed"]
    if data.status not in allowed_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")

    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    if user.role == "citizen":
        raise HTTPException(status_code=403, detail="Access denied")
    if user.role == "staff":
        if complaint.assigned_to != user.id:
            raise HTTPException(status_code=403, detail="Access denied")
        if data.status not in ["In Progress", "Resolved"]:
            raise HTTPException(status_code=403, detail="Staff cannot set this status")

    old_status = complaint.status
    if old_status == data.status:
        return {"message": "Complaint already has this status", "complaint": complaint_to_dict(complaint, db)}

    complaint.status = data.status
    complaint.updated_at = datetime.utcnow()
    db.add(ComplaintHistory(
        complaint_id=complaint.id,
        old_status=old_status,
        new_status=data.status,
        remarks=f"Status changed from {old_status} to {data.status}",
        updated_by=user.id
    ))
    notification = create_notification(
        db,
        complaint.user_id,
        complaint.id,
        f"Your complaint #{complaint.id} ({complaint.title}) is now {data.status}."
    )

    db.commit()
    db.refresh(notification)

    await manager.send_to_user(
        complaint.user_id,
        {"type": "notification", "notification": notification_to_dict(notification)}
    )

    return {"message": "Complaint status updated", "complaint": complaint_to_dict(complaint, db)}


# ---------------- ASSIGN STAFF ----------------

@app.post("/complaints/{complaint_id}/assign/{staff_id}")
async def assign_complaint(
    complaint_id: int,
    staff_id: int,
    user=Depends(admin_required),
    db: Session = Depends(get_db)
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    staff = db.query(User).filter(User.id == staff_id, User.role == "staff").first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")

    old_status = complaint.status
    complaint.assigned_to = staff.id
    complaint.status = "Assigned"
    complaint.updated_at = datetime.utcnow()

    db.add(ComplaintHistory(
        complaint_id=complaint.id,
        old_status=old_status,
        new_status="Assigned",
        remarks=f"Complaint assigned to {staff.name}",
        updated_by=user.id
    ))

    citizen_notification = create_notification(
        db, complaint.user_id, complaint.id,
        f"Your complaint #{complaint.id} has been assigned to {staff.name}."
    )
    staff_notification = create_notification(
        db, staff.id, complaint.id,
        f"Complaint #{complaint.id} ({complaint.title}) has been assigned to you."
    )

    db.commit()
    db.refresh(citizen_notification)
    db.refresh(staff_notification)

    await manager.send_to_user(
        complaint.user_id,
        {"type": "notification", "notification": notification_to_dict(citizen_notification)}
    )
    await manager.send_to_user(
        staff.id,
        {"type": "notification", "notification": notification_to_dict(staff_notification)}
    )
    return {"message": "Complaint assigned successfully"}


# ---------------- NOTIFICATIONS ----------------

@app.get("/notifications")
def get_notifications(user=Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.query(Notification).filter(
        Notification.user_id == user.id
    ).order_by(Notification.created_at.desc(), Notification.id.desc()).limit(100).all()
    unread = db.query(Notification).filter(
        Notification.user_id == user.id,
        Notification.is_read.is_(False)
    ).count()
    return {
        "notifications": [notification_to_dict(item) for item in items],
        "unread_count": unread
    }


@app.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == user.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Notification not found")
    item.is_read = True
    db.commit()
    return {"message": "Notification marked as read"}


@app.patch("/notifications/read-all")
def mark_all_notifications_read(user=Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(
        Notification.user_id == user.id,
        Notification.is_read.is_(False)
    ).update({"is_read": True}, synchronize_session=False)
    db.commit()
    return {"message": "All notifications marked as read"}


# ---------------- WEBSOCKET REAL-TIME NOTIFICATIONS ----------------

@app.websocket("/ws/notifications")
async def notification_socket(websocket: WebSocket, token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload.get("sub"))
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                await websocket.close(code=1008)
                return
        finally:
            db.close()
    except (JWTError, ValueError, TypeError):
        await websocket.close(code=1008)
        return

    await manager.connect(websocket, user_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)


# ---------------- ADMIN: STAFF ----------------

@app.post("/admin/staff")
def create_staff(data: StaffSchema, user=Depends(admin_required), db: Session = Depends(get_db)):
    if len(data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    staff = User(
        name=data.name,
        email=data.email,
        password=hash_password(data.password),
        role="staff"
    )
    db.add(staff)
    db.commit()
    db.refresh(staff)
    return {"message": "Staff account created", "id": staff.id, "name": staff.name}


@app.get("/admin/staff")
def get_staff(user=Depends(admin_required), db: Session = Depends(get_db)):
    staff = db.query(User).filter(User.role == "staff").all()
    return [{"id": s.id, "name": s.name, "email": s.email} for s in staff]


# ---------------- ADMIN DASHBOARD STATISTICS ----------------

@app.get("/admin/stats")
def admin_stats(user=Depends(admin_required), db: Session = Depends(get_db)):
    complaints = db.query(Complaint).all()
    return {
        "total": len(complaints),
        "submitted": sum(c.status == "Submitted" for c in complaints),
        "under_review": sum(c.status == "Under Review" for c in complaints),
        "assigned": sum(c.status == "Assigned" for c in complaints),
        "in_progress": sum(c.status == "In Progress" for c in complaints),
        "resolved": sum(c.status == "Resolved" for c in complaints),
        "closed": sum(c.status == "Closed" for c in complaints),
        "citizens": db.query(User).filter(User.role == "citizen").count(),
        "staff": db.query(User).filter(User.role == "staff").count()
    }


@app.get("/admin/users")
def get_users(user=Depends(admin_required), db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.id.desc()).all()
    return [{"id": u.id, "name": u.name, "email": u.email, "role": u.role} for u in users]


# ---------------- STARTUP ----------------

@app.on_event("startup")
def startup_event():
    email = os.getenv("ADMIN_EMAIL")
    password = os.getenv("ADMIN_PASSWORD")
    if email and password:
        db = SessionLocal()
        try:
            existing = db.query(User).filter(User.email == email).first()
            if not existing:
                admin = User(
                    name="System Administrator",
                    email=email,
                    password=hash_password(password),
                    role="admin"
                )
                db.add(admin)
                db.commit()
        finally:
            db.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

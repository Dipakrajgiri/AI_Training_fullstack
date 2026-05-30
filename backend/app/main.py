import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app import models
from app.database import engine, get_db
from app.routers import auth, dashboard, inventories, items, root

app = FastAPI(title="InvenTrack API")


def _parse_origins(value: str | None) -> list[str]:
    if not value:
        return ["http://localhost:5173", "http://localhost:4173"]
    return [origin.strip() for origin in value.split(",") if origin.strip()]

# ── Middleware (BEFORE routes) ─────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=_parse_origins(os.getenv("ALLOWED_ORIGINS")),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Startup ────────────────────────────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    models.Base.metadata.create_all(bind=engine)


app.include_router(root.router)
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(inventories.router)
app.include_router(items.router)

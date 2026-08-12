from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

from app.portfolio import PROFILE, build_chat_reply

app = FastAPI(title="AI Portfolio", version="0.1.0")
STATIC_DIR = Path(__file__).resolve().parent / "static"


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=500)


class ChatResponse(BaseModel):
    reply: str


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/profile")
def get_profile() -> dict[str, object]:
    return {
        "name": PROFILE.name,
        "title": PROFILE.title,
        "summary": PROFILE.summary,
        "email": PROFILE.email,
        "projects": [
            {
                "name": project.name,
                "description": project.description,
                "technologies": project.technologies,
                "url": project.url,
            }
            for project in PROFILE.projects
        ],
    }


@app.post("/api/chat", response_model=ChatResponse)
def chat(request: ChatRequest) -> ChatResponse:
    return ChatResponse(reply=build_chat_reply(request.message))


@app.get("/", response_class=HTMLResponse)
def index() -> str:
    return (STATIC_DIR / "index.html").read_text(encoding="utf-8")

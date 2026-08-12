from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Project:
    name: str
    description: str
    technologies: list[str]
    url: str | None = None


@dataclass(frozen=True)
class Profile:
    name: str
    title: str
    summary: str
    email: str
    projects: list[Project]


PROFILE = Profile(
    name="Vinay Viswanadh M",
    title="AI Engineer & Full-Stack Developer",
    summary=(
        "Building intelligent portfolio experiences with modern Python backends "
        "and interactive AI assistants."
    ),
    email="mvinayviswanadh2023@gmail.com",
    projects=[
        Project(
            name="AI Portfolio Platform",
            description="Interactive portfolio with chat-based project exploration.",
            technologies=["FastAPI", "Python", "RAG"],
            url="https://github.com/vinaybuilds/ai-portfolio",
        ),
        Project(
            name="Semantic Search Demo",
            description="Vector search over project knowledge with streaming responses.",
            technologies=["Embeddings", "FastAPI", "SQLite"],
        ),
    ],
)


def build_chat_reply(message: str) -> str:
    normalized = message.strip().lower()
    if not normalized:
        return "Ask me about my projects, skills, or background."

    if "project" in normalized:
        project_lines = [
            f"- {project.name}: {project.description}"
            for project in PROFILE.projects
        ]
        return "Here are my featured projects:\n" + "\n".join(project_lines)

    if any(keyword in normalized for keyword in ("skill", "tech", "stack")):
        technologies = sorted(
            {tech for project in PROFILE.projects for tech in project.technologies}
        )
        return "I work with: " + ", ".join(technologies) + "."

    if any(keyword in normalized for keyword in ("hello", "hi", "hey")):
        return f"Hello! I am {PROFILE.name}. Ask me about my projects or tech stack."

    return (
        f"I am {PROFILE.name}, {PROFILE.title}. "
        "Try asking about my projects, skills, or background."
    )

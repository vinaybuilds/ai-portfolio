from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_profile_endpoint_returns_projects() -> None:
    response = client.get("/api/profile")
    assert response.status_code == 200
    payload = response.json()
    assert payload["name"]
    assert len(payload["projects"]) >= 1


def test_chat_endpoint_returns_project_details() -> None:
    response = client.post("/api/chat", json={"message": "What projects have you built?"})
    assert response.status_code == 200
    assert "AI Portfolio Platform" in response.json()["reply"]

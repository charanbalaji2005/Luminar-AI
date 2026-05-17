from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form, BackgroundTasks
from datetime import datetime
from bson import ObjectId
from typing import Optional, List
import os
import aiofiles

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.models.schemas import (
    ResearchCreate, ResearchProjectResponse, ProjectStatus, AgentStatus,
    ReportResponse, SlidesResponse, DiagramResponse, ChatRequest, ChatResponse
)
from app.services.ai_client import generate
from app.services.orchestrator import ResearchOrchestrator

router = APIRouter()


def obj_id(id_str: str) -> ObjectId:
    try:
        return ObjectId(id_str)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid ID format")


@router.post("/create", status_code=201)
async def create_research(
    background_tasks: BackgroundTasks,
    topic: str = Form(...),
    description: Optional[str] = Form(None),
    url: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    user_id = str(current_user["_id"])

    # Save uploaded file
    file_path = None
    if file:
        ext = os.path.splitext(file.filename)[1].lower()
        if ext not in [".pdf", ".docx", ".txt"]:
            raise HTTPException(status_code=400, detail="Unsupported file type")
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        filename = f"{ObjectId()}_{file.filename}"
        file_path = os.path.join(settings.UPLOAD_DIR, filename)
        async with aiofiles.open(file_path, "wb") as f:
            await f.write(await file.read())

    # Create project
    project_doc = {
        "user_id": user_id,
        "topic": topic,
        "description": description,
        "url": url,
        "file_path": file_path,
        "status": ProjectStatus.PENDING,
        "agents_status": {
            "coordinator": AgentStatus.IDLE,
            "research": AgentStatus.IDLE,
            "summarizer": AgentStatus.IDLE,
            "diagram": AgentStatus.IDLE,
            "presentation": AgentStatus.IDLE,
            "report": AgentStatus.IDLE,
        },
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "documents": [file.filename] if file else [],
        "has_report": False,
        "has_slides": False,
        "has_diagram": False,
    }

    result = await db.research_projects.insert_one(project_doc)
    project_id = str(result.inserted_id)

    # Update user projects count
    await db.users.update_one({"_id": current_user["_id"]}, {"$inc": {"projects_count": 1}})

    # Start orchestration in background
    background_tasks.add_task(
        ResearchOrchestrator.run,
        project_id=project_id,
        topic=topic,
        description=description,
        url=url,
        file_path=file_path,
    )

    return {"id": project_id, "status": "pending", "message": "Research started"}


@router.get("/list")
async def list_projects(current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = str(current_user["_id"])

    cursor = db.research_projects.find(
        {"user_id": user_id},
        sort=[("created_at", -1)],
        limit=20,
    )
    projects = []
    async for p in cursor:
        projects.append({
            "id": str(p["_id"]),
            "topic": p["topic"],
            "status": p["status"],
            "created_at": p["created_at"].isoformat(),
            "has_report": p.get("has_report", False),
            "has_slides": p.get("has_slides", False),
            "has_diagram": p.get("has_diagram", False),
        })
    return projects


@router.get("/{project_id}")
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    project = await db.research_projects.find_one({"_id": obj_id(project_id)})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project["id"] = str(project.pop("_id"))
    project["created_at"] = project["created_at"].isoformat()
    project["updated_at"] = project["updated_at"].isoformat()
    return project


@router.get("/{project_id}/report")
async def get_report(project_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    report = await db.reports.find_one({"project_id": project_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not ready yet")
    report["id"] = str(report.pop("_id"))
    report["created_at"] = report["created_at"].isoformat()
    return report


@router.get("/{project_id}/slides")
async def get_slides(project_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    slides = await db.slides.find_one({"project_id": project_id})
    if not slides:
        raise HTTPException(status_code=404, detail="Slides not ready yet")
    slides["id"] = str(slides.pop("_id"))
    slides["created_at"] = slides["created_at"].isoformat()
    return slides


@router.get("/{project_id}/diagram")
async def get_diagram(project_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    diagram = await db.diagrams.find_one({"project_id": project_id})
    if not diagram:
        raise HTTPException(status_code=404, detail="Diagram not ready yet")
    diagram["id"] = str(diagram.pop("_id"))
    diagram["created_at"] = diagram["created_at"].isoformat()
    return diagram


@router.get("/{project_id}/logs")
async def get_logs(project_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    cursor = db.agent_logs.find(
        {"project_id": project_id},
        sort=[("timestamp", 1)],
    )
    logs = []
    async for log in cursor:
        log["id"] = str(log.pop("_id"))
        log["timestamp"] = log["timestamp"].isoformat()
        logs.append(log)
    return logs


@router.post("/{project_id}/chat", response_model=ChatResponse)
async def chat_with_research(project_id: str, request: ChatRequest, current_user: dict = Depends(get_current_user)):
    db = get_db()
    # Ensure project belongs to user
    project = await db.research_projects.find_one({"_id": obj_id(project_id), "user_id": str(current_user["_id"])})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    report = await db.reports.find_one({"project_id": project_id})
    if not report:
        raise HTTPException(status_code=400, detail="Report not ready yet")

    # Context string
    context = f"Title: {report.get('title')}\nExecutive Summary: {report.get('executive_summary')}\n"
    if report.get('findings'):
        context += "Findings:\n" + "\n".join([f"- {f['section']}: {f['content']}" for f in report['findings']])
    if report.get('key_insights'):
        context += "Key Insights:\n" + "\n".join([f"- {k}" for k in report['key_insights']])

    system_prompt = (
        "You are an AI research assistant. You will be provided with a research report generated earlier. "
        "Your task is to answer the user's questions about this specific research report in a helpful, "
        "accurate, and concise manner. Do not invent information not supported by the report, but you "
        "can use your general knowledge to clarify concepts mentioned in the report.\n\n"
        f"--- RESEARCH REPORT ---\n{context}\n--- END REPORT ---"
    )

    answer = await generate(system=system_prompt, user_prompt=request.question, max_tokens=1000)
    return ChatResponse(answer=answer)


@router.delete("/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    result = await db.research_projects.delete_one({"_id": obj_id(project_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    await db.reports.delete_many({"project_id": project_id})
    await db.slides.delete_many({"project_id": project_id})
    await db.diagrams.delete_many({"project_id": project_id})
    await db.agent_logs.delete_many({"project_id": project_id})
    await db.users.update_one({"_id": current_user["_id"]}, {"$inc": {"projects_count": -1}})
    return {"message": "Project deleted"}

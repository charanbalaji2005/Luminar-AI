"""
Research Orchestrator - Coordinates all AI agents in sequence
and broadcasts real-time updates via WebSocket.
"""
from datetime import datetime
from bson import ObjectId
from typing import Optional
import asyncio

from app.core.database import get_db
from app.services.agents import (
    ResearchAgent, SummarizerAgent, DiagramAgent,
    PresentationAgent, ReportAgent
)
from app.api.routes.websocket import send_agent_update, send_progress, send_complete


class ResearchOrchestrator:

    @staticmethod
    async def run(
        project_id: str,
        topic: str,
        description: Optional[str] = None,
        url: Optional[str] = None,
        file_path: Optional[str] = None,
    ):
        db = get_db()
        pid = ObjectId(project_id)

        async def update_agent(agent_name: str, status: str, message: str, data=None):
            await db.research_projects.update_one(
                {"_id": pid},
                {
                    "$set": {
                        f"agents_status.{agent_name}": status,
                        "updated_at": datetime.utcnow(),
                    }
                },
            )
            await db.agent_logs.insert_one({
                "project_id": project_id,
                "agent_name": agent_name,
                "status": status,
                "message": message,
                "data": data,
                "timestamp": datetime.utcnow(),
            })
            await send_agent_update(project_id, agent_name, status, message, data)

        async def log_coordinator(msg: str):
            await update_agent("coordinator", "running", msg)

        try:
            # ── Start ─────────────────────────────────────────────
            await db.research_projects.update_one(
                {"_id": pid},
                {"$set": {"status": "processing", "updated_at": datetime.utcnow()}},
            )
            await update_agent("coordinator", "running", "🎯 Coordinator activated. Initializing research workflow...")
            await send_progress(project_id, 5, "Starting research workflow...")
            await asyncio.sleep(0.5)

            # ── Read file if uploaded ──────────────────────────────
            file_content = None
            if file_path:
                try:
                    file_content = await _read_file(file_path)
                    await log_coordinator(f"📄 Document loaded: {len(file_content)} characters extracted")
                except Exception as e:
                    await log_coordinator(f"⚠️ Could not read file: {str(e)}")

            # ── Research Agent ────────────────────────────────────
            await update_agent("research", "running", "🔍 Searching and gathering information...")
            await send_progress(project_id, 15, "Research agent gathering data...")

            research_agent = ResearchAgent()
            research_data = await research_agent.run(topic, url=url, file_content=file_content)

            await update_agent("research", "completed", f"✅ Found {len(research_data.get('findings', []))} key findings")
            await send_progress(project_id, 35, "Research complete!")
            await log_coordinator("📊 Research data received. Dispatching to Summarizer Agent...")

            # ── Summarizer Agent ──────────────────────────────────
            await update_agent("summarizer", "running", "📝 Analyzing and summarizing findings...")
            await send_progress(project_id, 45, "Summarizer agent analyzing...")

            summarizer_agent = SummarizerAgent()
            summary_data = await summarizer_agent.run(topic, research_data)

            await update_agent("summarizer", "completed", f"✅ Generated {len(summary_data.get('key_insights', []))} key insights")
            await send_progress(project_id, 55, "Summary complete!")
            await log_coordinator("💡 Summary ready. Dispatching to Diagram, Presentation, and Report Agents...")

            # ── Run Diagram, Presentation, Report in parallel ─────
            await update_agent("diagram", "running", "🗺️ Generating diagrams and mind maps...")
            await update_agent("presentation", "running", "🎨 Creating presentation slides...")
            await update_agent("report", "running", "📊 Writing comprehensive report...")
            await send_progress(project_id, 65, "Generating outputs in parallel...")

            diagram_agent = DiagramAgent()
            presentation_agent = PresentationAgent()
            report_agent = ReportAgent()

            diagram_data, presentation_data, report_data = await asyncio.gather(
                diagram_agent.run(topic, research_data, summary_data),
                presentation_agent.run(topic, research_data, summary_data),
                report_agent.run(topic, research_data, summary_data),
            )

            # ── Save Diagram ──────────────────────────────────────
            diagram_doc = {
                "project_id": project_id,
                "diagram_type": "mindmap",
                "mermaid_code": diagram_data.get("mindmap_code", ""),
                "flowchart_code": diagram_data.get("flowchart_code", ""),
                "title": diagram_data.get("diagram_title", f"{topic} Diagram"),
                "created_at": datetime.utcnow(),
            }
            await db.diagrams.insert_one(diagram_doc)
            await update_agent("diagram", "completed", "✅ Diagrams generated successfully")
            await send_progress(project_id, 75, "Diagrams created!")

            # ── Save Slides ───────────────────────────────────────
            slides_doc = {
                "project_id": project_id,
                "title": presentation_data.get("presentation_title", f"{topic} Presentation"),
                "slides": presentation_data.get("slides", []),
                "created_at": datetime.utcnow(),
            }
            await db.slides.insert_one(slides_doc)
            await update_agent("presentation", "completed", f"✅ Created {len(slides_doc['slides'])} slides")
            await send_progress(project_id, 85, "Slides created!")

            # ── Save Report ───────────────────────────────────────
            report_doc = {
                "project_id": project_id,
                "title": report_data.get("title", f"Research Report: {topic}"),
                "executive_summary": report_data.get("executive_summary", ""),
                "findings": report_data.get("findings", []),
                "key_insights": report_data.get("key_insights", []),
                "recommendations": report_data.get("recommendations", []),
                "references": report_data.get("references", []),
                "created_at": datetime.utcnow(),
            }
            await db.reports.insert_one(report_doc)
            await update_agent("report", "completed", f"✅ Report written with {len(report_doc['findings'])} sections")
            await send_progress(project_id, 95, "Report complete!")

            # ── Finalize ──────────────────────────────────────────
            await db.research_projects.update_one(
                {"_id": pid},
                {
                    "$set": {
                        "status": "completed",
                        "has_report": True,
                        "has_slides": True,
                        "has_diagram": True,
                        "updated_at": datetime.utcnow(),
                    }
                },
            )
            await update_agent("coordinator", "completed", "🎉 All agents completed! Research workflow finished.")
            await send_progress(project_id, 100, "Research complete!")
            await send_complete(project_id)

        except Exception as e:
            error_msg = str(e)
            print(f"Orchestrator error for {project_id}: {error_msg}")
            await db.research_projects.update_one(
                {"_id": pid},
                {"$set": {"status": "failed", "updated_at": datetime.utcnow()}},
            )
            await db.agent_logs.insert_one({
                "project_id": project_id,
                "agent_name": "coordinator",
                "status": "failed",
                "message": f"❌ Workflow failed: {error_msg}",
                "timestamp": datetime.utcnow(),
            })
            await send_agent_update(project_id, "coordinator", "failed", f"❌ Error: {error_msg}")


async def _read_file(file_path: str) -> str:
    """Extract text from uploaded file"""
    import os
    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".txt":
        import aiofiles
        async with aiofiles.open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return await f.read()

    elif ext == ".pdf":
        import PyPDF2
        text = ""
        with open(file_path, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                text += page.extract_text() + "\n"
        return text

    elif ext == ".docx":
        from docx import Document
        doc = Document(file_path)
        return "\n".join([p.text for p in doc.paragraphs])

    return ""

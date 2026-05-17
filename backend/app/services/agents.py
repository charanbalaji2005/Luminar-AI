"""
Individual AI Agent implementations.
Each agent has a specific role and uses Gemini to perform its task.
"""
from typing import Optional
from app.services.ai_client import generate
import json
import re
import httpx
from app.core.config import settings

async def search_web(query: str) -> str:
    if not settings.SEARCHAPI_KEY:
        return ""
        
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://www.searchapi.io/api/v1/search",
                params={
                    "engine": "google",
                    "q": query,
                    "api_key": settings.SEARCHAPI_KEY,
                    "num": 5
                },
                timeout=15.0
            )
            data = resp.json()
            results = []
            
            # Extract organic results
            for item in data.get("organic_results", [])[:4]:
                results.append(f"Title: {item.get('title')}\nURL: {item.get('link')}\nSnippet: {item.get('snippet')}")
                
            # Extract video results if requested
            for item in data.get("video_results", [])[:2]:
                results.append(f"Video Title: {item.get('title')}\nURL: {item.get('link')}")
                
            if not results:
                return "No search results found."
                
            return "\n\n".join(results)
    except Exception as e:
        print(f"Search API error: {e}")
        return ""


class ResearchAgent:
    NAME = "research"

    async def run(self, topic: str, url: Optional[str] = None, file_content: Optional[str] = None) -> dict:
        context = ""
        
        # Perform live search
        search_results = await search_web(topic)
        if search_results:
            context += f"\nLive Web Search Results:\n{search_results}\n"
            
        if url:
            context += f"\nSource URL to analyze: {url}"
        if file_content:
            context += f"\nDocument content:\n{file_content[:3000]}"

        prompt = f"""Research the following topic comprehensively: "{topic}"
{context}

Provide a detailed research analysis including:
1. Overview of the topic
2. Key concepts and definitions
3. Current state/developments
4. Important findings and data points
5. Notable sources and references (MUST include URLs from the live search results or provided URL)
6. Subtopics worth exploring

Format as structured JSON with these keys:
- overview (string)
- key_concepts (list of strings)
- current_state (string)
- findings (list of {{"point": str, "detail": str}})
- references (list of strings)
- subtopics (list of strings)

Return ONLY valid JSON, no markdown."""

        result = await generate(
            system="You are an expert research agent. You gather comprehensive, accurate information on any topic. Always return valid JSON.",
            user_prompt=prompt,
            max_tokens=3000,
        )

        try:
            # Strip markdown if present
            clean = re.sub(r"```json|```", "", result).strip()
            return json.loads(clean)
        except json.JSONDecodeError:
            return {
                "overview": result[:500],
                "key_concepts": [],
                "current_state": "",
                "findings": [],
                "references": [],
                "subtopics": [],
            }


class SummarizerAgent:
    NAME = "summarizer"

    async def run(self, topic: str, research_data: dict) -> dict:
        research_text = json.dumps(research_data, indent=2)

        prompt = f"""Based on the following research data about "{topic}", create a comprehensive summary:

{research_text}

Provide:
1. A concise executive summary (2-3 paragraphs)
2. Top 5 key insights (bullet points)
3. Main themes identified
4. Critical gaps or areas needing more research

Format as JSON:
- executive_summary (string)
- key_insights (list of strings, each starting with an action verb)
- main_themes (list of strings)
- gaps (list of strings)

Return ONLY valid JSON."""

        result = await generate(
            system="You are an expert content summarizer and analyst. Extract the most valuable insights from research data. Return valid JSON.",
            user_prompt=prompt,
            max_tokens=2000,
        )

        try:
            clean = re.sub(r"```json|```", "", result).strip()
            return json.loads(clean)
        except json.JSONDecodeError:
            return {
                "executive_summary": result[:500],
                "key_insights": ["Key insight extracted from research"],
                "main_themes": [topic],
                "gaps": [],
            }


class DiagramAgent:
    NAME = "diagram"

    async def run(self, topic: str, research_data: dict, summary_data: dict) -> dict:
        key_concepts = research_data.get("key_concepts", [])[:6]
        main_themes = summary_data.get("main_themes", [])[:4]

        prompt = f"""Create a Mermaid diagram for the topic: "{topic}"

Key concepts: {key_concepts}
Main themes: {main_themes}

Generate a comprehensive mind map using Mermaid mindmap syntax that shows the relationships between concepts.

Also provide a flowchart showing the research workflow.

Return JSON with:
- mindmap_code: valid Mermaid mindmap syntax
- flowchart_code: valid Mermaid flowchart (graph TD) syntax
- diagram_title: descriptive title

The Mermaid code must be syntactically correct. Use simple labels without special characters.

Return ONLY valid JSON."""

        result = await generate(
            system="You are an expert diagram creator specializing in Mermaid diagrams. Create clear, visually organized diagrams. Return valid JSON with valid Mermaid syntax.",
            user_prompt=prompt,
            max_tokens=2000,
        )

        try:
            clean = re.sub(r"```json|```", "", result).strip()
            data = json.loads(clean)
        except json.JSONDecodeError:
            # Fallback diagram
            concept_list = "\n".join([f"      {c}" for c in key_concepts[:4]])
            data = {
                "mindmap_code": f"""mindmap
  root({topic})
{concept_list}""",
                "flowchart_code": f"""graph TD
    A[{topic}] --> B[Research]
    B --> C[Analysis]
    C --> D[Insights]
    D --> E[Report]""",
                "diagram_title": f"{topic} - Knowledge Map",
            }

        return data


class PresentationAgent:
    NAME = "presentation"

    async def run(self, topic: str, research_data: dict, summary_data: dict) -> dict:
        prompt = f"""Create a professional presentation about: "{topic}"

Research overview: {research_data.get('overview', '')[:500]}
Key insights: {json.dumps(summary_data.get('key_insights', []))}
Main themes: {json.dumps(summary_data.get('main_themes', []))}

Create 8 slides:
1. Title slide
2. Executive Summary
3. Key Concepts
4. Current State & Context
5. Key Findings
6. Analysis & Insights
7. Recommendations
8. References & Further Reading (Include actual URLs if present in the research)

Return JSON:
- presentation_title: string
- slides: list of objects, each with:
  - slide_number: int
  - slide_type: "title" | "content" | "summary"
  - title: string
  - bullet_points: list of strings (3-5 per slide)
  - notes: string (speaker notes)

Return ONLY valid JSON."""

        result = await generate(
            system="You are a professional presentation designer and content strategist. Create engaging, informative presentations. Return valid JSON.",
            user_prompt=prompt,
            max_tokens=3000,
        )

        try:
            clean = re.sub(r"```json|```", "", result).strip()
            return json.loads(clean)
        except json.JSONDecodeError:
            return {
                "presentation_title": f"Research: {topic}",
                "slides": [
                    {
                        "slide_number": 1,
                        "slide_type": "title",
                        "title": topic,
                        "bullet_points": ["AI-Generated Research Presentation"],
                        "notes": "Welcome slide",
                    }
                ],
            }


class ReportAgent:
    NAME = "report"

    async def run(self, topic: str, research_data: dict, summary_data: dict) -> dict:
        prompt = f"""Generate a comprehensive research report on: "{topic}"

Research data: {json.dumps(research_data, indent=2)[:2000]}
Summary: {json.dumps(summary_data, indent=2)[:1000]}

Create a detailed professional report with:
1. Report title
2. Executive summary (3-4 paragraphs)
3. Detailed findings (5-7 sections)
4. Key insights (numbered list)
5. Recommendations (actionable items)
6. References (formatted list containing actual URLs and source names)

Return JSON:
- title: string
- executive_summary: string
- findings: list of {{"section": str, "content": str}}
- key_insights: list of strings
- recommendations: list of strings
- references: list of strings

Return ONLY valid JSON."""

        result = await generate(
            system="You are an expert research report writer. Create comprehensive, well-structured reports suitable for executive audiences. Return valid JSON.",
            user_prompt=prompt,
            max_tokens=4000,
        )

        try:
            clean = re.sub(r"```json|```", "", result).strip()
            return json.loads(clean)
        except json.JSONDecodeError:
            return {
                "title": f"Research Report: {topic}",
                "executive_summary": summary_data.get("executive_summary", ""),
                "findings": [],
                "key_insights": summary_data.get("key_insights", []),
                "recommendations": [],
                "references": research_data.get("references", []),
            }

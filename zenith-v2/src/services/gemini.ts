import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateWBS(projectDescription: string) {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10); // e.g. "2026-04-29"

  const result = await ai.models.generateContent({
    model: "gemini-2.0-flash-exp",
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title:         { type: Type.STRING },
            description:   { type: Type.STRING },
            status:        { type: Type.STRING },
            priority:      { type: Type.STRING },
            localId:       { type: Type.STRING },
            parentLocalId: { type: Type.STRING, nullable: true },
            startDate:     { type: Type.STRING },
            endDate:       { type: Type.STRING },
            assigneeId:    { type: Type.STRING, nullable: true },
          },
          required: [
            "title", "description", "status", "priority",
            "localId", "startDate", "endDate",
          ],
        },
      },
    },
    contents: `Today's date is ${todayStr}.

Based on this project description: "${projectDescription}", generate a detailed, professional Work Breakdown Structure (WBS).

Return a hierarchical list of phases and tasks. Each item MUST have:
- title: Clear name of the deliverable or work package
- description: Brief scope summary (1-2 sentences)
- status: "todo"
- priority: "low", "medium", "high", or "critical"
- localId: A string ID like "1", "1.1", "2", "2.1.1" etc.
- parentLocalId: The localId of the parent item, or null for root phases.
- startDate: ISO-8601 date string (YYYY-MM-DD). Phase/root tasks start from today; sub-tasks start after their predecessors.
- endDate: ISO-8601 date string (YYYY-MM-DD). Must be AFTER startDate. Use realistic durations (2-14 days per sub-task, phases span their children).
- assigneeId: A realistic first name + last initial (e.g. "Steve L") or null.

Rules for dates:
1. Phase 1 starts on ${todayStr}.
2. Each subsequent phase starts the day after the previous phase ends.
3. Sub-tasks within a phase run sequentially (next starts when previous ends) or in small parallel groups.
4. No task may have endDate <= startDate.
5. Use only weekdays — avoid landing on a Saturday (6) or Sunday (0).

Ensure 3-4 root phases, each with 2-4 sub-tasks.`,
  });

  return JSON.parse(result.text || '[]');
}

export async function getCopilotResponse(query: string, projectContext: any, taskContext: any[]) {
  const result = await ai.models.generateContent({
    model: "gemini-2.0-flash-exp",
    contents: `You are the Zenith AI Co-pilot, an expert project management assistant.
    
    Current Project Context:
    - Name: ${projectContext?.name}
    - Description: ${projectContext?.description}
    - Budget: ${projectContext?.budget}
    - Status: ${projectContext?.status}
    
    Task List Overview:
    ${taskContext.slice(0, 50).map(t => `- [${t.status}] ${t.title} (Priority: ${t.priority}, Progress: ${t.progress}%)`).join('\n')}
    
    User Query: "${query}"
    
    Provide a professional, helpful, and concise response. If the user asks for suggestions, be specific. You can use markdown.`
  });
  
  return result.text || "I'm sorry, I couldn't process that request.";
}

export async function assessrisks(projectDescription: string) {
  const result = await ai.models.generateContent({
    model: "gemini-2.0-flash-exp",
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            impact: { type: Type.INTEGER },
            probability: { type: Type.INTEGER },
            mitigationPlan: { type: Type.STRING },
          },
          required: ["title", "impact", "probability", "mitigationPlan"]
        }
      }
    },
    contents: `Identify 3-5 potential risks for a project with this description: "${projectDescription}".
    For each risk, provide a title, impact (1-5), probability (1-5), and a mitigation plan.`
  });
  
  return JSON.parse(result.text || '[]');
}

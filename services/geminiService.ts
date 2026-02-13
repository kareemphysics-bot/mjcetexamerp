import { GoogleGenAI } from "@google/genai";

// Use gemini-3-pro-preview for complex reasoning and institutional auditing tasks
export async function generateAnalysisSummary(data: any) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `Analyze the following institutional examination results for a university ERP portal. 
    Pay special attention to Pass Rates, Failure Trends, and notably the number of Absentees reported. 
    Provide a professional, concise executive summary with insights on performance stability and attendance issues: 
    ${JSON.stringify(data)}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        systemInstruction: "You are an expert academic auditor and performance analyst. Provide clear, data-driven summaries of student performance data, highlighting both academic achievement and attendance gaps.",
      }
    });

    // Directly access the .text property from GenerateContentResponse
    return response.text;
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return "Error generating AI summary. Please check your data or connectivity.";
  }
}
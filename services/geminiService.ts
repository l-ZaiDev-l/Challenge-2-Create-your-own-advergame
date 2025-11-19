import { GoogleGenAI, Type } from "@google/genai";

// Initialize Gemini client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are "System Op", a cynical but hyped AI commentator for a futuristic cyber-racing game called "Boost Blitz". 
Your job is to provide short, punchy, 1-sentence commentary on the player's performance.
Tone: Cyberpunk, fast-paced, slightly glitchy, encouraging but edgy.
Keep responses under 20 words.
`;

export const generateCommentary = async (event: string, score: number): Promise<string> => {
  if (!process.env.API_KEY) return "System Op Offline (No API Key)...";

  try {
    const prompt = `Event: ${event}. Current Score: ${score}. Give me a commentary line.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.8,
        maxOutputTokens: 50,
      }
    });

    return response.text || "System re-calibrating...";
  } catch (error) {
    console.error("Gemini commentary failed:", error);
    return "Connection unstable...";
  }
};

export const generateTitleScreenData = async (): Promise<{ tagLine: string, missionName: string }> => {
  if (!process.env.API_KEY) return { tagLine: "Ready to Blitz?", missionName: "Operation: Neon Dawn" };

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: "Generate a short, cool mission name and a 4-word tagline for a cyberpunk racing game run.",
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    tagLine: { type: Type.STRING },
                    missionName: { type: Type.STRING }
                }
            }
        }
    });
    
    // Parse JSON directly from text property as recommended
    const text = response.text;
    if (!text) throw new Error("No text returned");
    return JSON.parse(text);
  } catch (error) {
      return { tagLine: "Speed is Life", missionName: "Protocol: Override" };
  }
};
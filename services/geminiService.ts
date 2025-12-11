import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

// Helper to initialize the client
const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getChatModel = () => {
  const ai = getClient();
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: "You are Nexus, a helpful, concise AI assistant on an Android device.",
    },
  });
};

export const analyzeImage = async (base64Image: string, prompt: string): Promise<string> => {
  const ai = getClient();
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          { text: prompt || "Describe this image." }
        ]
      }
    });
    return response.text || "No response text generated.";
  } catch (error) {
    console.error("Vision Error:", error);
    return "Error analyzing image. Please try again.";
  }
};

export const getLiveClient = () => {
  const ai = getClient();
  return ai.live;
};
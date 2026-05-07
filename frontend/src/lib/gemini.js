import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
  console.warn('Gemini API key missing. Please check your .env.local file.');
}

export const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// This is a stub for the CSV mapping agent logic
export const getMappingAgent = () => {
  if (!genAI) return null;
  return genAI.getGenerativeModel({ 
    model: "gemini-2.0-flash",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0,
    },
  });
};

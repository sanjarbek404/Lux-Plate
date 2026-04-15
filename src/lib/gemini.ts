import { GoogleGenAI, Type } from "@google/genai";
import { Dish, PhotographyStyle, Resolution } from "../types";

const getAI = () => {
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
  return new GoogleGenAI({ apiKey: apiKey! });
};

export const parseMenu = async (menuText: string): Promise<Dish[]> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Parse the following restaurant menu text into a structured list of dishes. 
    For each dish, provide a name and a brief, appetizing description.
    
    Menu Text:
    ${menuText}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
          },
          required: ["id", "name", "description"],
        },
      },
    },
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse menu JSON", e);
    return [];
  }
};

export const generateImagePrompt = async (dish: Dish, style: PhotographyStyle): Promise<string> => {
  const ai = getAI();
  const stylePrompts = {
    'Rustic/Dark': "Moody, rustic aesthetic with dark wood backgrounds, warm directional lighting, deep shadows, and artisanal textures. High-end food photography style.",
    'Bright/Modern': "Clean, bright, and airy aesthetic with white or light marble backgrounds, soft natural light, minimal props, and vibrant colors. Professional commercial food photography.",
    'Social Media': "Top-down flat lay perspective, trendy and colorful, high contrast, sharp focus, perfect for Instagram. Modern cafe aesthetic."
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Create a highly detailed, professional food photography prompt for the following dish:
    Dish Name: ${dish.name}
    Description: ${dish.description}
    Style: ${style} (${stylePrompts[style]})
    
    The prompt should describe the lighting, composition, textures, and garnishes to ensure a realistic and high-end result. Do not include any technical camera settings, just descriptive visual language.`,
  });

  return response.text || `A professional photo of ${dish.name}, ${dish.description}, in a ${style} style.`;
};

export const generateDishImage = async (prompt: string, resolution: Resolution): Promise<string | null> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: resolution
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error: any) {
    console.error("Error generating image:", error);
    // If the error is "Requested entity was not found", it might be related to the API key selection
    if (error?.message?.includes("Requested entity was not found")) {
      throw new Error("API_KEY_RESET_REQUIRED");
    }
    throw error;
  }
};

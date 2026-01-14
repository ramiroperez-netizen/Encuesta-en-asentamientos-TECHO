
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { SurveyData, GeminiAnalysisResult } from "../types";

// --- MODEL CONFIGURATION ---
// Google Maps Grounding is currently exclusive to the Gemini 2.5 series.
const MAPS_MODEL = "gemini-2.5-flash"; 

// We use the latest Gemini 3 for high-quality reasoning, image analysis, and report generation.
const REASONING_MODEL = "gemini-3-flash-preview";

// --- HELPERS ---

const extractText = (response: any): string => {
    if (response.text) return response.text;
    if (response.candidates && response.candidates.length > 0) {
        const candidate = response.candidates[0];
        if (candidate.content && candidate.content.parts) {
             return candidate.content.parts
                .map((p: any) => p.text)
                .filter((t: any) => t)
                .join('');
        }
    }
    return '';
};

const extractScore = (text: string): number => {
    const scoreMatch = text.match(/(?:\*\*|)?PUNTAJE:(?:\*\*|)?\s*([\d.]+)/i);
    if (scoreMatch) return parseFloat(scoreMatch[1]);
    
    const looseMatch = text.match(/Puntaje de Prioridad[:\s]*([\d.]+)/i);
    if (looseMatch) return parseFloat(looseMatch[1]);
    
    return 0;
};

const extractLocationPlace = (text: string): string => {
    const match = text.match(/UBICACIÓN DETECTADA:\s*(.+)/i);
    if (match && match[1]) return match[1].trim();
    return "";
};

const parseBase64 = (dataUrl: string) => {
    const arr = dataUrl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const data = arr[1];
    return { mimeType, data };
};

// --- API FUNCTIONS ---

export const transcribeAudio = async (base64Audio: string, mimeType: string): Promise<string> => {
    if (!process.env.API_KEY) throw new Error("API Key not found");
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
        // Using Gemini 3 for better audio understanding
        const response = await ai.models.generateContent({
            model: REASONING_MODEL,
            contents: {
                parts: [
                    { text: "Transcribe el siguiente audio de una entrevista de campo exactamente." },
                    { inlineData: { mimeType: mimeType, data: base64Audio } }
                ]
            }
        });
        return extractText(response);
    } catch (error) {
        console.error("Transcription error:", error);
        throw new Error("Error en transcripción.");
    }
};

// **STEP 1: DEDICATED MAP LOOKUP (Gemini 2.5)**
// Must use 2.5 because Maps Grounding is not yet available on Gemini 3.
async function fetchMapContext(ai: GoogleGenAI, lat: number, lng: number) {
    console.log(`📡 Step 1: Fetching Google Maps Context (via ${MAPS_MODEL}) for ${lat}, ${lng}...`);
    try {
        const response = await ai.models.generateContent({
            model: MAPS_MODEL,
            contents: {
                parts: [{ 
                    text: `¿Qué hay exactamente en las coordenadas latitud ${lat}, longitud ${lng}? 
                           Describe el entorno físico (ciudad, barrio, país), si es zona urbana, rural, si hay ríos, barrancos, 
                           fábricas o asentamientos informales cerca. Sé detallado sobre los riesgos.` 
                }]
            },
            config: {
                tools: [{ googleMaps: {} }],
                toolConfig: {
                    retrievalConfig: {
                        latLng: { latitude: lat, longitude: lng }
                    }
                }
            }
        });

        const text = extractText(response);
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        
        console.log("✅ Map Context Retrieved:", text ? "Success" : "Empty");
        return { text, chunks };
    } catch (e) {
        console.error("❌ Map Lookup Failed:", e);
        return { text: "No se pudo obtener información satelital.", chunks: [] };
    }
}

// **STEP 2: MULTIMODAL ANALYSIS (Gemini 3)**
export const assessHousingNeed = async (data: SurveyData): Promise<GeminiAnalysisResult> => {
  if (!process.env.API_KEY) throw new Error("API Key not found");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // 1. Execute Map Lookup First (The "Grounding" Step) using 2.5
  let mapContextText = "Ubicación no verificada.";
  let mapChunks: any[] = [];
  
  if (data.location && data.location.lat !== 0) {
      const mapResult = await fetchMapContext(ai, data.location.lat, data.location.lng);
      mapContextText = mapResult.text;
      mapChunks = mapResult.chunks;
  }

  // 2. Prepare Data for the Analyst (The "Reasoning" Step)
  const familyDetails = data.familyMembers?.map((m, i) => 
    `   - ${m.name} (${m.age}): ${m.occupation}, Salud: ${m.illness}`
  ).join('\n') || "Sin detalles.";

  const prompt = `
    Actúa como un Trabajador Social Experto de TECHO. Evalúa esta solicitud de Vivienda de Emergencia generando un reporte formal.
    
    === INFORMACIÓN DISPONIBLE ===
    
    [DATOS DE CAMPO]
    - Solicitante: ${data.applicantName} (${data.yearsInCommunity} años en comunidad)
    - Ingresos: ${data.income}
    - Familia (${data.familySize}): ${data.childrenCount} niños.
    ${familyDetails}
    - Notas de Audio Transcritas: "${data.notes}"
    
    [INVESTIGACIÓN SATELITAL - GOOGLE MAPS]
    Coordenadas: (${data.location?.lat}, ${data.location?.lng})
    Reporte del sistema de mapas: "${mapContextText}"
    
    [EVIDENCIA VISUAL]
    Analiza las fotos adjuntas para validar los materiales declarados (Piso: ${data.floorMaterial}, Paredes: ${data.wallMaterial}, Techo: ${data.roofMaterial}).

    === INSTRUCCIONES DEL REPORTE ===
    Genera un documento en formato Markdown.
    
    IMPORTANTE: NO uses términos como "Fuente 1" o "Fuente 2". En su lugar, usa frases naturales como "Según el análisis satelital", "La inspección visual confirma", "En la entrevista se declaró", etc.
    
    ESTRUCTURA OBLIGATORIA:
    1. Primera línea: "PUNTAJE: [1.0 a 5.0]"
    2. Segunda línea: "UBICACIÓN DETECTADA: [Ciudad], [País]" (Infiere esto del análisis satelital o coordenadas, ej: "Asunción, Paraguay" o "Lima, Perú").
    
    3. ### 🌍 Análisis de Entorno y Riesgo
       - Describe la ubicación y riesgos basándote en la información de Mapas.
    4. ### 👁️ Validación Técnica de Vivienda
       - Contrasta fotos vs declaración.
    5. ### 👨‍👩‍👧 Evaluación Socioeconómica
       - Análisis del grupo familiar.
    6. ### 📋 Veredicto Final y Recomendaciones
  `;

  const contentParts: any[] = [{ text: prompt }];

  // Add Images
  if (data.housingPhotos && data.housingPhotos.length > 0) {
      data.housingPhotos.forEach(photoUrl => {
          const { mimeType, data } = parseBase64(photoUrl);
          contentParts.push({ inlineData: { mimeType, data } });
      });
  }

  try {
    console.log(`🚀 Step 2: Running Final Analysis via ${REASONING_MODEL}...`);
    // Using Gemini 3 for the final reasoning
    const response = await ai.models.generateContent({
      model: REASONING_MODEL,
      contents: { parts: contentParts },
      config: {
        safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH }
        ]
      }
    });

    const text = extractText(response);
    
    return {
        text: text,
        score: extractScore(text),
        locationPlace: extractLocationPlace(text),
        groundingChunks: mapChunks 
    };

  } catch (error) {
    console.error("Analysis Error:", error);
    throw error;
  }
};

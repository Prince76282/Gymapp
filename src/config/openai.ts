import "./env";
import OpenAI from "openai";

const GROQ_KEY   = process.env.GROQ_API_KEY;
const OPENAI_KEY = process.env.OPENAI_API_KEY;
const API_KEY    = GROQ_KEY || OPENAI_KEY;
const IS_GROQ    = Boolean(GROQ_KEY);

if (!API_KEY) {
  console.warn(
    "⚠️  No AI API key found (GROQ_API_KEY / OPENAI_API_KEY). " +
    "AI features will return errors. Get a free Groq key at https://console.groq.com",
  );
}

// Pass a non-empty placeholder so the SDK constructor never throws on startup.
// If the key is missing, actual API calls will fail with a 401 (caught & handled).
const openai = new OpenAI({
  apiKey:  API_KEY || "not-configured",
  ...(IS_GROQ ? { baseURL: "https://api.groq.com/openai/v1" } : {}),
});

export const isAIConfigured = Boolean(API_KEY);
export default openai;

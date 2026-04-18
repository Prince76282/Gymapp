import openai, { isAIConfigured } from '../config/openai';

/* ── Model selection ─────────────────────────────────────────────────────────
   Groq key   → llama-3.3-70b-versatile  (free tier, very fast)
   OpenAI key → gpt-3.5-turbo
   ────────────────────────────────────────────────────────────────────────── */
const IS_GROQ      = Boolean(process.env.GROQ_API_KEY);
const CHAT_MODEL   = IS_GROQ ? 'llama-3.3-70b-versatile'      : 'gpt-3.5-turbo';
const VISION_MODEL = IS_GROQ ? 'llama-3.2-11b-vision-preview' : 'gpt-4-vision-preview';

/* ── Guard ───────────────────────────────────────────────────────────────── */
function requireAI() {
  if (!isAIConfigured) {
    throw Object.assign(
      new Error('AI features are not configured. Set GROQ_API_KEY in your environment.'),
      { status: 503 },
    );
  }
}

/* ── Retry wrapper with exponential backoff for 429 rate-limit ───────────── */
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = err?.status ?? err?.response?.status;
      if (status !== 429 || attempt === maxRetries) throw err;
      const delay = Math.min(1000 * 2 ** attempt + Math.random() * 500, 16000);
      console.warn(`AI rate-limited. Retrying in ${Math.round(delay)}ms… (attempt ${attempt + 1}/${maxRetries})`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}

/* ── JSON parser — strips markdown code fences if present ────────────────── */
function parseJSON(content: string): any {
  const cleaned = content.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) return JSON.parse(jsonMatch[0]);
  return null;
}

const GOAL_CONTEXT: Record<string, string> = {
  weight_loss: 'The user wants to LOSE WEIGHT. Prioritize high-protein, low-calorie, high-fiber foods. Create a caloric deficit.',
  muscle_gain: 'The user wants to BUILD MUSCLE. Prioritize high-protein foods, complex carbs for energy, healthy fats.',
  maintenance: 'The user wants to MAINTAIN current weight. Balance macros evenly.',
  endurance:   'The user wants to improve ENDURANCE. Prioritize complex carbs for sustained energy, moderate protein.',
  flexibility: 'The user wants FLEXIBILITY & mobility. Anti-inflammatory foods, omega-3s, adequate protein.',
};

/* ── AI Service ───────────────────────────────────────────────────────────── */
export const aiService = {

  async getFoodSuggestions(
    currentCalories: number,
    dailyGoal: number,
    mealType: string,
    preferences?: string[],
    fitnessGoal?: string,
    recentWorkouts?: any[],
  ) {
    requireAI();
    const caloriesRemaining = dailyGoal - currentCalories;
    const suggestedCalories = Math.max(200, Math.min(caloriesRemaining * 0.8, 800));
    const goalCtx           = fitnessGoal ? (GOAL_CONTEXT[fitnessGoal] ?? '') : '';
    const workoutCtx        = recentWorkouts?.length
      ? `Recent workouts: ${recentWorkouts.map((w) => `${w.exerciseName} (${w.sets}x${w.reps})`).join(', ')}.`
      : '';

    const prompt = `You are a nutrition expert. Suggest 3 healthy ${mealType} options.

Current intake: ${currentCalories}/${dailyGoal} kcal
Target per meal: ${suggestedCalories - 100}–${suggestedCalories + 100} kcal
${goalCtx}
${workoutCtx}
${preferences?.length ? `Dietary preferences: ${preferences.join(', ')}` : ''}

Respond ONLY with valid JSON (no markdown):
{
  "suggestions": [
    { "foodName": "name", "calories": 0, "protein": 0, "carbs": 0, "fats": 0, "reason": "why" }
  ]
}`;

    const response = await withRetry(() => openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 700,
    }));
    try {
      return parseJSON(response.choices[0].message.content || '') ?? { suggestions: [] };
    } catch { return { suggestions: [] }; }
  },

  async analyzeFoodImage(imageBase64: string) {
    requireAI();
    const prompt = `Analyze this food image and return ONLY valid JSON (no markdown):
{ "foodName": "name", "estimatedCalories": 0, "confidence": 0, "notes": "brief note" }`;
    try {
      const response = await withRetry(() => openai.chat.completions.create({
        model: VISION_MODEL,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            { type: 'text', text: prompt },
          ],
        }],
        max_tokens: 300,
      }));
      return parseJSON(response.choices[0].message.content || '')
        ?? { foodName: 'Unknown', estimatedCalories: 0, confidence: 0, notes: '' };
    } catch {
      return { foodName: 'Unknown', estimatedCalories: 0, confidence: 0, notes: 'Image analysis unavailable' };
    }
  },

  async getWorkoutSuggestions(
    experience: 'beginner' | 'intermediate' | 'advanced',
    goals: string[],
    equipment?: string[],
  ) {
    requireAI();
    const prompt = `You are a professional fitness trainer. Create a workout for a ${experience} level athlete.

Goals: ${goals.join(', ')}
${equipment?.length ? `Available equipment: ${equipment.join(', ')}` : 'Bodyweight only'}

Return ONLY valid JSON (no markdown):
{
  "exercises": [
    { "name": "name", "sets": 3, "reps": 10, "duration": null, "instructions": "brief", "difficulty": "beginner", "muscleGroup": "Chest" }
  ],
  "duration": "45 min",
  "notes": "notes"
}`;

    const response = await withRetry(() => openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1000,
    }));
    try {
      return parseJSON(response.choices[0].message.content || '') ?? { exercises: [] };
    } catch { return { exercises: [] }; }
  },

  async generateMealPlanForMember(
    member: {
      name: string; fitnessGoal?: string | null; goalCalories?: number | null;
      goalProtein?: number | null; goalCarbs?: number | null; goalFats?: number | null;
      weight?: number | null; targetWeight?: number | null;
    },
    recentWorkouts: any[],
  ) {
    requireAI();
    const goalCtx    = member.fitnessGoal ? (GOAL_CONTEXT[member.fitnessGoal] ?? '') : '';
    const workoutCtx = recentWorkouts.length
      ? `Recent workouts: ${recentWorkouts.map((w) => w.exerciseName).join(', ')}`
      : 'No recent workout data';
    const macroCtx   = member.goalCalories
      ? `Daily targets: ${member.goalCalories} kcal, ${member.goalProtein ?? 150}g protein, ${member.goalCarbs ?? 250}g carbs, ${member.goalFats ?? 65}g fats`
      : '';

    const prompt = `You are a professional nutritionist. Create a full-day meal plan for ${member.name}.

${goalCtx}
${workoutCtx}
${macroCtx}
${member.weight ? `Current weight: ${member.weight} kg` : ''}
${member.targetWeight ? `Target weight: ${member.targetWeight} kg` : ''}

Create 4 meals. Return ONLY valid JSON (no markdown):
{
  "title": "Plan name",
  "description": "brief overview",
  "meals": [
    { "mealType": "breakfast", "name": "meal name", "calories": 0, "protein": 0, "carbs": 0, "fats": 0, "notes": "tips" }
  ],
  "totalCalories": 0,
  "totalProtein": 0,
  "notes": "overall advice"
}`;

    const response = await withRetry(() => openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1200,
    }));
    try {
      return parseJSON(response.choices[0].message.content || '') ?? { meals: [] };
    } catch { return { meals: [] }; }
  },
};

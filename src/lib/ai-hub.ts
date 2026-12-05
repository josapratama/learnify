export const AI_HUB_URL =
  process.env.AI_HUB_URL || "https://ai-hub.josapratama.com";

export async function generateWithAiHub(
  prompt: string,
  systemPrompt = "You are a helpful Indonesian educational assistant. Return valid JSON only when asked.",
): Promise<string | null> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (process.env.AI_HUB_API_KEY) {
      headers.Authorization = `Bearer ${process.env.AI_HUB_API_KEY}`;
    }
    const res = await fetch(`${AI_HUB_URL}/api/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
        temperature: 0.6,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    return data?.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

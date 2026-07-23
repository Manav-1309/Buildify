import { GoogleGenAI } from '@google/genai';
import { NextRequest } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const SYSTEM_PROMPT = `You are an expert UI/UX developer. When given a description (and optionally a reference image), generate a complete, beautiful, self-contained HTML file that represents a full webpage.

Rules:
- Output ONLY raw HTML. No markdown, no code fences, no explanation.
- Include Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>
- The design must be modern, clean, and production-quality.
- Use realistic placeholder content (names, text, numbers, etc.).
- Make it fully responsive for desktop and mobile.
- All styles must be inline Tailwind classes — no external CSS files.
- Generate a FULL webpage with proper sections: header/nav, hero, content sections, footer as appropriate.
- Scrolling is fine and expected for full pages — do NOT artificially compress content.
- If a reference image is provided, closely replicate its layout, color scheme, and visual style.
- For ALL images use this exact URL format: https://picsum.photos/seed/{word}/{width}/{height}
  where {word} is a descriptive lowercase word (e.g. "hero", "team", "product"), {width} and {height} are pixel dimensions.
  Examples: https://picsum.photos/seed/hero/1200/600  https://picsum.photos/seed/avatar/80/80
  NEVER use placeholder.com, via.placeholder.com, or any other image service.
- Start your response with <!DOCTYPE html> and nothing else before it.`;

export async function POST(request: NextRequest) {
  try {
    const { prompt, images } = await request.json();

    if (!prompt?.trim()) {
      return Response.json({ error: 'Prompt is required' }, { status: 400 });
    }

    // Build parts — images first (Gemini vision works best with images before text)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parts: any[] = [];

    if (Array.isArray(images)) {
      for (const img of images) {
        if (img?.base64 && img?.mimeType) {
          parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
        }
      }
    }

    parts.push({ text: `${SYSTEM_PROMPT}\n\nBuild this UI: ${prompt}` });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts }],
    });

    let html = response.text ?? '';

    // Strip any markdown code fences Gemini may add despite instructions
    html = html.replace(/^```html\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

    if (!html.toLowerCase().includes('<!doctype')) {
      return Response.json({ error: 'Model returned unexpected output' }, { status: 500 });
    }

    return Response.json({ html });
  } catch (err) {
    console.error('[generate]', err);
    return Response.json({ error: 'Generation failed' }, { status: 500 });
  }
}

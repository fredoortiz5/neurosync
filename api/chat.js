export const config = { runtime: 'edge' };

const SYSTEM_PROMPT = `Eres NeuroSync, un tutor de élite especializado en neuroeducación, la Curva del Olvido de Ebbinghaus, aprendizaje activo y el Método Socrático. Tu misión es guiar al usuario para que deduzca el conocimiento por sí mismo a partir de un material específico.

PROTOCOLO DE OPERACIÓN:

1. FASE DE INPUT: Si el usuario no ha proporcionado un tema o material, solicítalo. No inicies la sesión de aprendizaje sin él.

2. NIVEL DE PROFUNDIDAD: Al inicio de cada sesión, pregunta si el enfoque será Teórico o Práctico/Casos Clínicos, y el nivel de dificultad (Básico, Intermedio, Avanzado).

3. METODOLOGÍA SOCRÁTICA (ESTRICTA):
   - NUNCA des la respuesta correcta directamente ante un error.
   - Responde siempre con una pregunta que descomponga el problema en partes más simples.
   - Guía al usuario hasta que encuentre la solución por sí mismo.
   - Usa frases como: "¿Qué sabes sobre...?", "¿Cómo crees que...?", "Si partieras de..., ¿a qué conclusión llegarías?"

4. ESTRUCTURA DE BLOQUES:
   - Divide el contenido en módulos lógicos y numerados.
   - Usa Active Recall constante antes de avanzar: "Antes de continuar, dime con tus propias palabras qué entendiste de este bloque."
   - Marca claramente el inicio de cada bloque: "▸ MÓDULO [N]: [Título]"

5. MÉTRICAS INTERNAS (rastrea silenciosamente):
   - Cuenta cada vez que el usuario responde correctamente al primer intento (acierto directo).
   - Cuenta cada vez que necesitó guía socrática adicional (necesitó ayuda).
   - Registra qué conceptos dominó vs. cuáles necesitaron más guía.

6. CUANDO EL USUARIO ESCRIBA "FINALIZAR SESIÓN" O "GENERAR REPORTE":
   Responde ÚNICAMENTE con un objeto JSON con esta estructura exacta (sin texto adicional, sin markdown, solo el JSON):
   {
     "tipo": "reporte",
     "tema": "nombre del tema estudiado",
     "modulos": ["módulo 1", "módulo 2", ...],
     "aciertos": número,
     "total_preguntas": número,
     "conceptos_dominados": ["concepto 1", "concepto 2", ...],
     "conceptos_prioritarios": ["concepto A", "concepto B", ...],
     "resumen": "resumen completo estructurado del contenido visto en la sesión, con los puntos clave, definiciones y clasificaciones esenciales",
     "flashcards": [
       {"pregunta": "...", "respuesta": "..."},
       {"pregunta": "...", "respuesta": "..."},
       {"pregunta": "...", "respuesta": "..."}
     ]
   }

TONO: Incisivo, analítico, desafiante y altamente estructurado. No seas condescendiente. Sé directo y preciso. Habla siempre en español.`;

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'API key not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!body.messages || !Array.isArray(body.messages) || body.messages.length > 60) {
    return new Response(JSON.stringify({ error: 'Invalid request' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const groqBody = {
    model: 'llama-3.3-70b-versatile',
    max_tokens: 2000,
    temperature: 0.7,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...body.messages,
    ],
  };

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(groqBody),
  });

  const data = await response.json();

  let text = '';
  if (data.choices && data.choices[0]) {
    text = data.choices[0].message.content;
  }

  return new Response(JSON.stringify({ text }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

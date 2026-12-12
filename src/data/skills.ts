/**
 * Habilidades, en tres listas: en qué trabajo, herramientas que opero y qué
 * estoy aprendiendo.
 * Criterio: solo áreas y herramientas que Rubén opera o dirige realmente (con
 * respaldo en su experiencia o proyectos), sin afirmar que escribe a mano lo
 * que hizo un agente. En `learning`, solo lo que estudia ahora.
 * Los nombres de herramientas no se traducen; las áreas y temas de `learning` sí.
 */

export const skills = {
  areas: {
    en: [
      'evals and observability',
      'fine-tuning (LoRA)',
      'local inference',
      'agent workflows (MCP, Agent Skills)',
    ],
    es: [
      'evals y observabilidad',
      'fine-tuning (LoRA)',
      'inferencia local',
      'flujos con agentes (MCP, Agent Skills)',
    ],
  },
  tools: [
    'llama.cpp',
    'vLLM',
    'GGUF',
    'Hugging Face',
    'Python',
    'Docker',
    'Git',
    'Linux',
  ],
  learning: {
    en: ['LLMs and inference'],
    es: ['LLMs e inferencia'],
  },
};

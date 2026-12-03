/**
 * Catálogo de proyectos del portafolio.
 * Cada proyecto trae su descripción en EN y ES; el resto (stack, repo) es neutro.
 * El orden de este array es el orden en que aparecen en la página.
 *
 * Criterio de entrada: que lo que dice la descripción exista en el código, y que
 * el proyecto siga vivo. `writtenByMe` distingue lo que escribí yo de lo que
 * construí dirigiendo agentes de IA.
 */

/**
 * Las etiquetas de autoría están ocultas: dirigir agentes se cuenta como una
 * habilidad en "Cómo trabajo", no como una marca por proyecto. `writtenByMe`
 * se conserva para poder volver a mostrarlas con `true`.
 */
export const showAuthorship = false;

import type { Lang } from '../i18n/ui';

/** Un valor igual en los dos idiomas, o uno por idioma. */
type PerLang<T> = T | Record<Lang, T>;

export function forLang<T>(value: PerLang<T>, lang: Lang): T {
  return typeof value === 'object' && value !== null ? (value as Record<Lang, T>)[lang] : value;
}

export interface Project {
  /**
   * Slug del repo en GitHub (github.com/ruben-salas20/<repo>), o
   * `organización/repo` si vive en otra cuenta (ver repoUrl).
   * `null` cuando el repositorio es privado: se muestra el aviso en vez de
   * enlazar a un 404. Uno por idioma cuando cada versión vive en su repo.
   */
  repo: PerLang<string | null>;
  name: PerLang<string>;
  year: string;
  writtenByMe: boolean;
  stack: string[];
  /** Sitio en vivo, si existe. */
  live?: string;
  /** Modelo publicado en Hugging Face, si existe. */
  model?: string;
  /** Página del proyecto dentro de este sitio, si tiene (ruta por idioma). */
  page?: Record<Lang, string>;
  desc: { en: string; es: string };
}

/** URL del repo en GitHub: un slug sin "/" es de la cuenta de Rubén. */
export function repoUrl(repo: string) {
  return `https://github.com/${repo.includes('/') ? repo : `ruben-salas20/${repo}`}`;
}

export const projects: Project[] = [
  {
    // Vive en la organización de ColIA, no en la cuenta de Rubén.
    repo: 'colia-labs/sibundoy-translate',
    name: 'Sibundoy-Translate-1.7B',
    year: '2026',
    writtenByMe: false,
    stack: ['LoRA', 'Colab', 'vLLM', 'GGUF', 'Python'],
    live: 'https://colia.org',
    model: 'https://huggingface.co/colia-labs/Sibundoy-Translate-1.7B',
    // La cifra del formato sale de la ficha del modelo en Hugging Face.
    desc: {
      en: 'The first model from ColIA, the open AI lab I started in Colombia. It translates English into Spanish on your own computer and keeps HTML and Markdown intact: 210 of 213 texts kept their format, the best score among the models I tested. It is a LoRA fine-tune of LFM3-1.7B-Base.',
      es: 'El primer modelo de ColIA, el laboratorio de IA abierta que empecé en Colombia. Traduce de inglés a español en tu propio equipo y conserva el HTML y el Markdown: 210 de 213 textos mantuvieron su formato, la mejor cifra entre los modelos que medí. Parte de LFM3-1.7B-Base, con un fine-tuning con LoRA.',
    },
  },
  {
    // Cada idioma vive en su propio repo.
    repo: { en: 'study-skills', es: 'estudio-skills' },
    name: { en: 'study-skills', es: 'estudio-skills' },
    year: '2026',
    writtenByMe: false,
    stack: ['Agent Skills', 'HTML'],
    desc: {
      en: 'Skills for studying with an AI agent: it researches the topic, builds a plan, writes study pages, assesses you and schedules reviews. It works for studying on your own or for turning your classes into study material.',
      es: 'Skills para estudiar con un agente de IA: investiga el tema, arma un plan, escribe páginas de estudio, te evalúa y programa los repasos. Sirve para estudiar por tu cuenta o para convertir tus clases en material de estudio.',
    },
  },
  {
    // Repositorio privado: es código interno de un negocio en operación.
    repo: null,
    name: 'Vaecos tracking',
    year: '2026',
    writtenByMe: false,
    stack: ['Python', 'Flask', 'SQLite', 'Playwright', 'AWS'],
    desc: {
      en: "The logistics app I built for my family's store, which handles around 30 orders a day. It tracks shipment status and generates shipping labels; about 3 in 4 are created automatically.",
      es: 'La app de logística que construí para la tienda de mi familia, que atiende unos 30 pedidos al día. Sigue el estado de los envíos y genera las guías de transporte; unas 3 de cada 4 salen solas.',
    },
  },
  {
    repo: 'recipes',
    name: 'recipes',
    year: '2026',
    writtenByMe: false,
    stack: ['llama.cpp', 'stable-diffusion.cpp', 'GGUF', 'Python'],
    page: { es: '/recetas/', en: '/en/recipes/' },
    desc: {
      en: 'Measured recipes for running open image and text models on modest hardware: the exact command, the winning settings and the numbers behind them. Tested on a 6 GB RTX 3050 and a CPU-only laptop.',
      es: 'Recetas medidas para ejecutar modelos abiertos, de imagen y de texto, en hardware modesto: el comando exacto, los ajustes ganadores y los números que los respaldan. Las pruebo en una RTX 3050 de 6 GB y en un portátil solo con CPU.',
    },
  },
  {
    repo: 'visor',
    name: 'visor',
    year: '2026',
    writtenByMe: false,
    stack: ['Rust', 'WebKitGTK', 'MCP'],
    desc: {
      en: 'An app for studying with AI, in the spirit of Obsidian: it shows folders of HTML pages and Markdown notes. You highlight and comment, and your agent reads it and replies on the same page. With a simple note it uses about half the memory of Obsidian.',
      es: 'Una app para estudiar con IA, al estilo de Obsidian: muestra carpetas de páginas HTML y notas Markdown. Subrayas y comentas, y tu agente lo lee y te responde en la misma página. Con una nota sencilla usa más o menos la mitad de memoria que Obsidian.',
    },
  },
];

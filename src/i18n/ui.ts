/**
 * Diccionario de traducciones.
 * Toda la copia de la interfaz vive aquí, en dos idiomas. Los componentes
 * reciben `lang` como prop y piden sus textos con la función `t(lang)`.
 *
 * Las ramas `en` y `es` tienen claves espejo: el objeto está tipado `as const`,
 * así que una clave que falte en un idioma es error de tipos.
 */

export const languages = { es: 'ES', en: 'EN' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'es';

export const ui = {
  en: {
    meta: {
      title: 'Rubén Salas — AI Engineer',
      description:
        'AI Engineer at Hirevoice and Systems Engineering student. Learning how language models work inside to run them faster and with fewer resources.',
      jobTitle: 'AI Engineer',
    },
    header: {
      available: 'Available for work',
      articles: 'Articles',
      recipes: 'Recipes',
      email: 'Email',
      otherLang: 'ES',
      themeToggle: 'Switch between light and dark mode',
    },
    about: {
      title: 'About',
      intro:
        "AI Engineer at Hirevoice and Systems Engineering student. I'm learning how language models work inside to run them faster and with fewer resources.",
      howIWork:
        "I work by defining the specifications and the process of each project, and I implement it by directing AI agents. I'm constantly developing how I direct them and my understanding of code, to sharpen my judgment and make better decisions. I also enjoy writing code by hand, even though it's becoming less and less efficient, so I do it more as a hobby and out of passion.",
    },
    now: {
      title: 'Now',
      // `lead` va en negrita; si hay `href`, el enlace es el `lead`.
      items: [
        {
          lead: 'My study roadmap:',
          text: ' models from scratch. The math, the transformer by hand, quantization and what inference costs; then building and training a small GPT.',
        },
        {
          lead: 'Local models:',
          text: ' I run and benchmark them on my homelab with a 6 GB RTX 3050.',
        },
      ],
    },
    experience: { title: 'Experience' },
    work: {
      title: 'Projects',
      writtenByMe: 'written by me',
      aiDirected: 'AI-directed',
      privateRepo: 'private repository',
      liveSite: 'live site',
      model: 'model on Hugging Face',
      recipesPage: 'read the recipes',
    },
    skills: {
      title: 'Technologies',
      use: 'I use',
      learning: 'Learning',
    },
    articles: {
      title: 'Articles',
      description: 'Articles by Rubén Salas.',
      empty: 'No articles yet.',
      back: 'All articles',
      // Para un artículo que solo existe en el otro idioma.
      onlyOtherLang: 'This article is only available in Spanish.',
      otherLangTag: 'Spanish',
      translatedWithAI: 'Translated with AI',
      // Junto a la fecha; {n} son los minutos (ver readingMinutes).
      readingTime: '{n} min read',
      // Reproductor de audio de los artículos (ver src/scripts/media.ts).
      player: { play: 'Play', pause: 'Pause', seek: 'Position', of: 'of' },
    },
    // Botón de los bloques de código (ver src/scripts/copy.ts).
    code: { copy: 'Copy', copied: 'Copied' },
    recipes: {
      title: 'Recipes',
      description: 'Measured recipes for running open models on modest local hardware.',
      intro:
        'Measured recipes for running open models on modest local hardware: the exact command, the settings that won and the numbers behind them. Tested on a 6 GB RTX 3050 and a CPU-only laptop.',
      image: 'Image models',
      text: 'Text models',
      kindTag: { image: 'Image model', text: 'Text model' },
      back: 'All recipes',
      repo: 'Repository on GitHub',
      onGithub: 'View on GitHub',
    },
    // Versión de terminal (ver src/data/terminal.ts). `otherLang` va en el
    // otro idioma: lo lee quien no entiende este.
    terminal: {
      allArticles: 'All articles',
      otherLang: 'En español: curl https://rubensalas.dev',
    },
    // Bocadillos de la escena de los márgenes: frases de una o dos palabras.
    scene: {
      name: 'Rubén',
      assign: { wall: 'It broke!', sign: 'A 404!', bug: 'A bug!' },
      going: 'On it!',
      done: 'Done!',
      self: "I'll do this one",
      selfDone: 'Like this?',
      approve: 'Perfect!',
    },
  },

  es: {
    meta: {
      title: 'Rubén Salas — AI Engineer',
      description:
        'AI Engineer en Hirevoice y estudiante de Ingeniería de Sistemas. Aprendo cómo funcionan los modelos de lenguaje por dentro para ejecutarlos más rápido y con menos recursos.',
      jobTitle: 'AI Engineer',
    },
    header: {
      available: 'Disponible para trabajar',
      articles: 'Artículos',
      recipes: 'Recetas',
      email: 'Correo',
      otherLang: 'EN',
      themeToggle: 'Cambiar entre modo claro y oscuro',
    },
    about: {
      title: 'Sobre mí',
      intro:
        'AI Engineer en Hirevoice y estudiante de Ingeniería de Sistemas. Estoy aprendiendo cómo funcionan los modelos de lenguaje por dentro para ejecutarlos más rápido y con menos recursos.',
      howIWork:
        'Trabajo definiendo las especificaciones y el proceso de cada proyecto, y lo implemento dirigiendo agentes de IA. Desarrollo constantemente mis habilidades de dirección y mi entendimiento del código, para mejorar mi criterio y tomar mejores decisiones. También disfruto escribir código a mano, aunque hoy es cada vez menos eficiente, así que lo hago más por hobby y por pasión.',
    },
    now: {
      title: 'Ahora',
      items: [
        {
          lead: 'Mi ruta de estudio:',
          text: ' modelos desde cero. La matemática, el transformer a mano, la cuantización y cuánto cuesta la inferencia; después, construir y entrenar un GPT pequeño.',
        },
        {
          lead: 'Modelos locales:',
          text: ' los ejecuto y los mido en mi homelab con una RTX 3050 de 6 GB.',
        },
      ],
    },
    experience: { title: 'Experiencia' },
    work: {
      title: 'Proyectos',
      writtenByMe: 'escrito por mí',
      aiDirected: 'dirigido con IA',
      privateRepo: 'repositorio privado',
      liveSite: 'sitio web',
      model: 'modelo en Hugging Face',
      recipesPage: 'leer las recetas',
    },
    skills: {
      title: 'Tecnologías',
      use: 'Uso',
      learning: 'Aprendiendo',
    },
    articles: {
      title: 'Artículos',
      description: 'Artículos de Rubén Salas.',
      empty: 'Aún no hay artículos.',
      back: 'Todos los artículos',
      onlyOtherLang: 'Este artículo solo está en inglés.',
      otherLangTag: 'En inglés',
      translatedWithAI: 'Traducido con IA',
      readingTime: '{n} min de lectura',
      player: { play: 'Reproducir', pause: 'Pausar', seek: 'Posición', of: 'de' },
    },
    code: { copy: 'Copiar', copied: 'Copiado' },
    recipes: {
      title: 'Recetas',
      description: 'Recetas medidas para ejecutar modelos abiertos en hardware local modesto.',
      intro:
        'Recetas medidas para ejecutar modelos abiertos en hardware local modesto: el comando exacto, los ajustes ganadores y los números que los respaldan. Las pruebo en una RTX 3050 de 6 GB y en un portátil solo con CPU.',
      image: 'Modelos de imagen',
      text: 'Modelos de texto',
      kindTag: { image: 'Modelo de imagen', text: 'Modelo de texto' },
      back: 'Todas las recetas',
      repo: 'Repositorio en GitHub',
      onGithub: 'Ver en GitHub',
    },
    terminal: {
      allArticles: 'Todos los artículos',
      otherLang: 'In English: curl https://rubensalas.dev/en',
    },
    scene: {
      name: 'Rubén',
      assign: { wall: '¡Se rompió!', sign: '¡Un 404!', bug: '¡Un bug!' },
      going: '¡Voy!',
      done: '¡Listo!',
      self: 'Este lo hago yo',
      selfDone: '¿Así?',
      approve: '¡Perfecto!',
    },
  },
} as const;

/** Devuelve el diccionario completo para un idioma. */
export function t(lang: Lang) {
  return ui[lang];
}

/** Datos de contacto y redes — no cambian entre idiomas. */
export const contactInfo = {
  email: 'rubensalas0907@gmail.com',
  github: 'https://github.com/ruben-salas20',
  linkedin: 'https://www.linkedin.com/in/ruben-salas17/',
  x: 'https://x.com/rubensalas_dev',
};

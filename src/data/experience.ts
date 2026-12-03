/**
 * Experiencia laboral, de la más reciente a la más antigua.
 *
 * Hirevoice: Rubén trabaja bajo un acuerdo de confidencialidad. La descripción
 * se queda en lo general (qué hace, para qué). No nombres código, arquitectura,
 * modelos, metodología de evaluación, métricas, clientes ni honorarios.
 */
import type { Lang } from '../i18n/ui';

export interface Job {
  company: string;
  /** Web pública de la empresa, si la tiene. */
  url?: string;
  role: Record<Lang, string>;
  period: Record<Lang, string>;
  desc: Record<Lang, string>;
}

export const experience: Job[] = [
  {
    company: 'Hirevoice',
    url: 'https://hirevoice.com',
    role: { en: 'AI Engineer (contractor, remote)', es: 'AI Engineer (contratista, remoto)' },
    period: { en: 'Nov 2026 – present', es: 'nov. 2026 – hoy' },
    // Solo lo que Hirevoice ya cuenta en su web: agentes de voz que
    // entrevistan y atención por WhatsApp. Sin nombres de herramientas,
    // modelos, cifras ni clientes.
    desc: {
      en: "I work on observability for Hirevoice's AI agents, which interview candidates by voice and talk to them on WhatsApp. I find where conversations go wrong and verify that those detections are accurate. I'm also building the foundation to measure whether a prompt change improves an agent before it ships.",
      es: 'Trabajo en la observabilidad de los agentes de IA de Hirevoice, que entrevistan a candidatos por voz y los atienden por WhatsApp. Identifico dónde fallan las conversaciones y verifico que esas detecciones sean precisas. También armo la base para medir si un cambio de prompt mejora a un agente antes de publicarlo.',
    },
  },
];

import { GameState, HousePosition, StageConfig } from '../types/game';

export const VIBRANT_COLORS: string[] = [
  '#22d3ee', // Ciano elétrico
  '#facc15', // Amarelo ouro
  '#fb7185', // Coral vibrante
  '#a3e635', // Verde-limão
  '#c084fc', // Roxo neon
  '#fb923c', // Laranja solar
  '#60a5fa', // Azul celeste
  '#f472b6', // Rosa neon
  '#34d399', // Esmeralda
  '#fbbf24', // Âmbar brilhante
  '#818cf8', // Índigo claro
  '#2dd4bf', // Turquesa
  '#e879f9', // Fúcsia
  '#f87171', // Vermelho coral
  '#6ee7b7', // Menta luminosa
  '#38bdf8', // Azul sky
];

// Coordenadas percentuais calibradas para public/assets/tabuleiro.jpeg / tabuleiro.mp4 (16:9)
export const DEFAULT_HOUSES: HousePosition[] = [
  { id: 0, label: 'Casa 0 (Largada)', x: 14.2, y: 83.8 },
  { id: 1, label: 'Casa 1', x: 29.8, y: 68.2 },
  { id: 2, label: 'Casa 2', x: 49.0, y: 64.2 },
  { id: 3, label: 'Casa 3', x: 51.8, y: 47.0 },
  { id: 4, label: 'Casa 4', x: 69.5, y: 38.2 },
  { id: 5, label: 'Casa 5 (Chegada)', x: 86.5, y: 16.2 },
];

export const DEFAULT_STAGES: StageConfig[] = [
  {
    id: 0,
    badge: 'FASE 0 • LARGADA',
    title: 'Nível 0 — Radar de Ferramentas',
    subtitle: 'Mapeamento rápido de uso no dia a dia',
    missionType: 'check_and_note',
    suggestedMinutes: 4,
    aiUsesSummary:
      'Identifique quais ferramentas de IA e produtividade você já conhece (ChatGPT, Gemini, Claude, Copilot, Perplexity, Canva, Meta AI) e qual é a sua principal aliada para resolver tarefas rápidas.',
    missionCoordinates:
      'Marque as ferramentas que você já usa no dia a dia e responda objetivamente: qual é a ferramenta que você mais abre no celular ou no PC quando precisa resolver algo rápido?',
    objectiveDeliveryLabel: 'Seleção das ferramentas + resposta curta (1 linha)',
    toolOptions: [
      'ChatGPT',
      'Google Gemini',
      'Claude',
      'Microsoft Copilot',
      'Perplexity',
      'Meta AI (WhatsApp)',
      'Canva',
      'Google Tradutor / Lens',
      'Nenhuma ainda',
    ],
  },
  {
    id: 1,
    badge: 'FASE 1 • DESBLOQUEIO',
    title: 'Nível 1 — Desbloqueio Rápido',
    subtitle: 'Organizando informação prática com IA',
    missionType: 'structured_text_steps',
    suggestedMinutes: 6,
    aiUsesSummary:
      'Use a IA como assistente de organização prática para transformar dúvidas do dia a dia em passos objetivos, claros e prontos para aplicar.',
    missionCoordinates:
      'Busque e organize uma lista objetiva com 5 passos práticos para se preparar para o primeiro dia de estágio ou entrevista de emprego (ex.: roupa, horário, documentos, postura e perguntas). Envie os 5 passos prontos.',
    objectiveDeliveryLabel: 'Lista numerada/estruturada com os 5 passos prontos',
  },
  {
    id: 2,
    badge: 'FASE 2 • PESQUISA GUIADA',
    title: 'Nível 2 — SOS Estudo & Rotina',
    subtitle: 'Curadoria histórica por séculos com IA',
    missionType: 'curated_list',
    suggestedMinutes: 7,
    aiUsesSummary:
      'Use a IA como tutora de pesquisa histórica estruturada, separando acontecimentos relevantes em ordem cronológica e validando cada período.',
    missionCoordinates:
      'Busque com apoio de IA 5 curiosidades históricas sobre o Brasil — obrigatoriamente 1 em cada século desde 1500 (Século XVI, Século XVII, Século XVIII, Século XIX e Século XX/XXI). Preencha cada campo com a curiosidade correspondente ao seu século.',
    objectiveDeliveryLabel: '5 campos obrigatórios (1 por século desde 1500)',
    centuryLabels: [
      'Século XVI (1501–1600)',
      'Século XVII (1601–1700)',
      'Século XVIII (1701–1800)',
      'Século XIX (1801–1900)',
      'Século XX / XXI (1901–hoje)',
    ],
  },
  {
    id: 3,
    badge: 'FASE 3 • CARREIRA',
    title: 'Nível 3 — O Filtro Profissional',
    subtitle: 'Comunicação clara, respeitosa e profissional',
    missionType: 'professional_rewrite',
    suggestedMinutes: 6,
    aiUsesSummary:
      'Use a IA para ajustar o tom de voz de mensagens apressadas ou informais, transformando recados em comunicações respeitosas e adequadas ao ambiente de trabalho.',
    missionCoordinates:
      "Pegue esta mensagem informal/apressada: 'mano n vou conseguir ir hj pq meu onibus atrasou e to cansado, ve ai oq vc faz' e reescreva em um tom profissional, claro e respeitoso para enviar a um gestor ou orientador.",
    objectiveDeliveryLabel: 'Texto reescrito profissionalmente (+ campo opcional de comparação)',
    originalMessage:
      'mano n vou conseguir ir hj pq meu onibus atrasou e to cansado, ve ai oq vc faz',
  },
  {
    id: 4,
    badge: 'FASE 4 • CRIAÇÃO VISUAL',
    title: 'Nível 4 — Do Zero ao Visual / Vídeo',
    subtitle: 'Geração de imagem ou vídeo com IA',
    missionType: 'media_link',
    suggestedMinutes: 8,
    aiUsesSummary:
      'Combine prompts descritivos com ferramentas visuais (Gemini, Canva, Ideogram, Bing/Designer, Kling, Runway, CapCut, etc.) para produzir e compartilhar uma peça visual real.',
    missionCoordinates:
      "Crie uma imagem ou um vídeo sobre o tema: 'Um jovem aprendiz criando um projeto criativo com tecnologia e inteligência artificial em um espaço moderno' (em estilo ilustração digital ou animação curta) e cole aqui o link público do vídeo ou da imagem.",
    objectiveDeliveryLabel: 'Seletor (Imagem ou Vídeo) + URL (https://...) + ferramenta usada',
  },
  {
    id: 5,
    badge: 'FASE 5 • BOSS FINAL',
    title: 'Nível 5 — Desafio Final: Crie uma Ferramenta Prática',
    subtitle: 'Construção e aplicação imediata na semana',
    missionType: 'final_tool',
    suggestedMinutes: 10,
    aiUsesSummary:
      'Saia do campo das ideias e construa uma ferramenta funcional de organização (planilha, tabela, checklist ou mini-página) com apoio de IA para usar já nos próximos dias.',
    missionCoordinates:
      'Crie uma ferramenta simples para organizar a rotina semanal de estudos e tarefas (por exemplo: um checklist/tabela de rotina semanal no Google Sheets, Canva, Notion ou um mini-código/página simples) e envie o link da ferramenta criada ou a estrutura pronta dela + onde você vai usá-la nesta semana.',
    objectiveDeliveryLabel: 'Link ou estrutura da ferramenta + onde vai usar nesta semana',
  },
];

export const ARRIVAL_POINTS = [100, 80, 65, 50] as const;

export function getPointsForRank(rank: number): number {
  if (rank <= 1) return ARRIVAL_POINTS[0];
  if (rank === 2) return ARRIVAL_POINTS[1];
  if (rank === 3) return ARRIVAL_POINTS[2];
  return ARRIVAL_POINTS[3];
}

export function pickNextColor(existingPlayers: Record<string, { color: string }>): string {
  const counts: Record<string, number> = {};
  for (const c of VIBRANT_COLORS) {
    counts[c] = 0;
  }
  for (const p of Object.values(existingPlayers)) {
    if (counts[p.color] !== undefined) {
      counts[p.color] += 1;
    }
  }

  let minCount = Infinity;
  for (const c of VIBRANT_COLORS) {
    if (counts[c] < minCount) minCount = counts[c];
  }
  const candidates = VIBRANT_COLORS.filter((c) => counts[c] === minCount);
  return candidates[Object.keys(existingPlayers).length % candidates.length] ?? VIBRANT_COLORS[0];
}

export function createInitialGameState(
  customHouses?: HousePosition[],
  customStages?: StageConfig[]
): GameState {
  const stages = customStages ?? DEFAULT_STAGES;
  const houses = customHouses ?? DEFAULT_HOUSES;
  const initialSeconds = (stages[0]?.suggestedMinutes ?? 4) * 60;

  return {
    phase: 'LOBBY',
    currentStage: 0,
    briefingOpen: false,
    players: {},
    rounds: {},
    stages,
    houses,
    timer: {
      durationSeconds: initialSeconds,
      remainingSeconds: initialSeconds,
      endTimestamp: null,
      paused: true,
    },
    lastEvent: null,
    updatedAt: Date.now(),
  };
}

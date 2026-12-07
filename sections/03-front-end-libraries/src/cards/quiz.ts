export type Card = {
  id: string;
  front: string;
  back: string;
};

export type QuizState = {
  queue: Card[];
  revealed: boolean;
  knew: number;
  misses: number;
};

export function parseCards(input: unknown): Card[] {
  if (!Array.isArray(input)) {
    throw new Error("Cards must be a list.");
  }
  return input.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Card ${index} is not an object.`);
    }
    const card = item as Record<string, unknown>;
    if (typeof card.id !== "string" || typeof card.front !== "string" || typeof card.back !== "string") {
      throw new Error(`Card ${index} is missing text.`);
    }
    if (!card.id.trim() || !card.front.trim() || !card.back.trim()) {
      throw new Error(`Card ${index} is empty.`);
    }
    return { id: card.id, front: card.front, back: card.back };
  });
}

export function startQuiz(cards: readonly Card[]): QuizState {
  return { queue: cards.slice(), revealed: false, knew: 0, misses: 0 };
}

export function revealCard(state: QuizState): QuizState {
  if (state.queue.length === 0 || state.revealed) {
    return state;
  }
  return { ...state, revealed: true };
}

export function markKnew(state: QuizState): QuizState {
  if (!state.revealed || state.queue.length === 0) {
    return state;
  }
  return {
    ...state,
    queue: state.queue.slice(1),
    revealed: false,
    knew: state.knew + 1,
  };
}

export function markAgain(state: QuizState): QuizState {
  if (!state.revealed || state.queue.length === 0) {
    return state;
  }
  const [current, ...rest] = state.queue;
  if (!current) {
    return state;
  }
  return {
    ...state,
    queue: [...rest, current],
    revealed: false,
    misses: state.misses + 1,
  };
}

export function quizDone(state: QuizState): boolean {
  return state.queue.length === 0;
}

export function quizProgress(state: QuizState): string {
  if (quizDone(state)) {
    return `Final score: ${state.knew} knew, ${state.misses} again.`;
  }
  return `${state.knew + state.misses} answered, ${state.queue.length} left.`;
}

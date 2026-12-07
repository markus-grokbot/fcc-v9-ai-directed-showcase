import { useMemo, useState } from "react";
import cardsJson from "../cards.fixture.json";
import { toHtml } from "../legacy";
import { markAgain, markKnew, parseCards, quizDone, quizProgress, revealCard, startQuiz, type QuizState } from "./quiz";

export function SafetyCards() {
  const cards = useMemo(() => parseCards(cardsJson), []);
  const [state, setState] = useState<QuizState>(() => startQuiz(cards));
  const current = state.queue[0];

  function reset() {
    setState(startQuiz(cards));
  }

  return (
    <section className="panel" aria-labelledby="cards-title">
      <h2 id="cards-title">Safety cards</h2>
      <p className="lede">Read the front, reveal the rule, then mark whether you knew it.</p>
      <p className="meta" aria-live="polite">
        {quizProgress(state)}
      </p>
      {quizDone(state) || !current ? (
        <p className="result">The pack is finished. Reset to run it again.</p>
      ) : (
        <article className="flash">
          <h3>{current.front}</h3>
          {state.revealed ? (
            <div className="flash__back" dangerouslySetInnerHTML={{ __html: toHtml(current.back) }} />
          ) : (
            <p className="meta">Back is hidden.</p>
          )}
          <div className="row">
            {state.revealed ? (
              <>
                <button type="button" onClick={() => setState((prev) => markKnew(prev))}>
                  Knew it
                </button>
                <button type="button" onClick={() => setState((prev) => markAgain(prev))}>
                  Again
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setState((prev) => revealCard(prev))}>
                Reveal
              </button>
            )}
          </div>
        </article>
      )}
      <button type="button" onClick={reset}>
        Reset pack
      </button>
    </section>
  );
}

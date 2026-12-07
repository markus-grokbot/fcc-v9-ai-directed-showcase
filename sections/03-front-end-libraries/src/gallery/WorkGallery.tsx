import { useMemo, useState } from "react";
import { workshop } from "../workshop";
import { exhibitsFrom, filterByTag, type Exhibit, type ExhibitTag } from "./exhibits";

const FILTERS = ["all", "job", "tool"] as const;

type CardProps = {
  item: Exhibit;
};

function ExhibitCard({ item }: CardProps) {
  return (
    <figure className={`card card--${item.tag}`}>
      <div className={`shape shape--${item.tag}`} aria-hidden="true" />
      <figcaption>
        <h3>{item.title}</h3>
        <p>{item.caption}</p>
        <p className="tag">{item.tag}</p>
      </figcaption>
    </figure>
  );
}

export function WorkGallery() {
  const [tag, setTag] = useState<(typeof FILTERS)[number]>("all");
  const all = useMemo(() => exhibitsFrom(workshop), []);
  const shown = filterByTag(all, tag);

  return (
    <section className="panel" aria-labelledby="gallery-title">
      <h2 id="gallery-title">Work gallery</h2>
      <p className="lede">Jobs on the bench and the tools that do them. Filter by tag.</p>
      <div className="filters" role="group" aria-label="Filter exhibits">
        {FILTERS.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={tag === choice}
            onClick={() => setTag(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
      <div className="gallery">
        {shown.map((item) => (
          <ExhibitCard key={`${item.tag}-${item.title}`} item={item} />
        ))}
      </div>
      <p className="meta">
        {shown.length} {shown.length === 1 ? "card" : "cards"}
        {tag === "all" ? "" : ` tagged ${tag as ExhibitTag}`}.
      </p>
    </section>
  );
}

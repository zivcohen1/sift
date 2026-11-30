import { useState, type FormEvent } from "react";
import { greeting, MAX_NAME_LENGTH, toggle, type Profile } from "../profile";
import {
  CATEGORIES, CATEGORY_GROUPS, COMMON_ALLERGENS, HALAL_AGENCIES, KOSHER_AGENCIES, searchCategories, type Category,
} from "../reference";

interface Props {
  profile: Profile;
  onChange: (profile: Profile) => void;
  onBack: () => void;
  onErase: () => void;
}

function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick}>
      {label}
    </button>
  );
}

function SchemeRow({
  name,
  scheme,
  agencies,
  profile,
  onChange,
}: {
  name: string;
  scheme: "kosher" | "halal";
  agencies: Category[];
  profile: Profile;
  onChange: (p: Profile) => void;
}) {
  const pref = profile[scheme];
  const accepted = agencies.filter((a) => pref.accepted.includes(a.id)).map((a) => a.label);
  return (
    <div className="setting">
      <button
        type="button"
        className="setting-row"
        role="switch"
        aria-checked={pref.on}
        onClick={() => onChange({ ...profile, [scheme]: { ...pref, on: !pref.on } })}
      >
        <span>
          {name}
          {pref.on && accepted.length > 0 && <span className="muted"> ({accepted.join(", ")})</span>}
        </span>
        <span className={`switch ${pref.on ? "on" : ""}`} aria-hidden="true" />
      </button>
      {pref.on && (
        <div className="sub">
          <div className="muted small">Certifiers you accept</div>
          <div className="chips">
            {agencies.map((a) => (
              <Chip
                key={a.id}
                label={a.label}
                on={pref.accepted.includes(a.id)}
                onClick={() => onChange({ ...profile, [scheme]: { ...pref, accepted: toggle(pref.accepted, a.id) } })}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ProfileScreen({ profile, onChange, onBack, onErase }: Props) {
  const [query, setQuery] = useState("");
  const hello = greeting(profile);
  // The name box shows until the user presses OK; after that only the greeting (with "Change").
  const [editingName, setEditingName] = useState(!hello);
  const [draftName, setDraftName] = useState(profile.name);
  const saveName = (e: FormEvent) => {
    e.preventDefault();
    const name = draftName.trim().slice(0, MAX_NAME_LENGTH);
    onChange({ ...profile, name });
    setDraftName(name);
    setEditingName(!name);
  };
  const allergens = CATEGORIES.filter((c) => c.group === "allergen");
  const more = allergens.filter((c) => !COMMON_ALLERGENS.includes(c.id));
  const moreSelected = more.filter((c) => profile.avoid.includes(c.id)).length;
  // "More" starts open when something in it is already picked, then the user decides.
  const [showMore, setShowMore] = useState(moreSelected > 0);
  const matches = searchCategories(query);

  const chips = (list: Category[]) => (
    <div className="chips">
      {list.map((c) => (
        <Chip
          key={c.id}
          label={c.label}
          on={profile.avoid.includes(c.id)}
          onClick={() => onChange({ ...profile, avoid: toggle(profile.avoid, c.id) })}
        />
      ))}
    </div>
  );

  return (
    <main className="screen light">
      <header className="topbar">
        <button type="button" className="link" onClick={onBack}>
          Done
        </button>
        <span className="spacer" />
      </header>

      {hello && !editingName && (
        <p className="greeting">
          {hello}
          <button
            type="button"
            className="change-name"
            onClick={() => {
              setDraftName(profile.name);
              setEditingName(true);
            }}
          >
            Change name
          </button>
        </p>
      )}
      <h1 tabIndex={-1}>My restrictions</h1>
      <p className="lead">
        Sift uses these to decide each verdict. They are saved only on this device. Change them any time.
      </p>

      {editingName && (
        <form className="name-form" onSubmit={saveName}>
          <label className="field" htmlFor="profile-name">
            Your name <span className="muted">(optional)</span>
          </label>
          <div className="name-row">
            <input
              id="profile-name"
              className="search"
              autoComplete="given-name"
              maxLength={MAX_NAME_LENGTH}
              placeholder="What should Sift call you?"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
            />
            <button type="submit" className="btn ok-btn" disabled={!draftName.trim() && !profile.name}>
              OK
            </button>
          </div>
        </form>
      )}

      <h2 className="caps">Avoid</h2>
      <input
        type="search"
        className="search"
        placeholder="Search, e.g. tomato, corn, MSG"
        aria-label="Search allergies, intolerances and diets"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {query.trim() ? (
        <div className="chip-group">
          <div className="muted small" role="status">
            {matches.length === 0
              ? "Nothing matches. Try another word."
              : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`}
          </div>
          {chips(matches)}
        </div>
      ) : (
        CATEGORY_GROUPS.map((group) => {
          if (group.id === "allergen") {
            return (
              <div key={group.id}>
                <div className="chip-group">
                  <div className="muted small">Common allergens</div>
                  {chips(allergens.filter((c) => COMMON_ALLERGENS.includes(c.id)))}
                </div>
                {more.length > 0 && (
                  <details className="more chip-group" open={showMore} onToggle={(e) => setShowMore(e.currentTarget.open)}>
                    <summary>
                      More allergies and intolerances
                      {moreSelected > 0 && <span className="count">{moreSelected} selected</span>}
                    </summary>
                    {chips(more)}
                  </details>
                )}
              </div>
            );
          }
          const inGroup = CATEGORIES.filter((c) => c.group === group.id);
          if (inGroup.length === 0) return null;
          return (
            <div key={group.id} className="chip-group">
              <div className="muted small">{group.label}</div>
              {chips(inGroup)}
            </div>
          );
        })
      )}

      <h2 className="caps">Diets and rules</h2>
      <div className="card settings">
        <SchemeRow name="Kosher" scheme="kosher" agencies={KOSHER_AGENCIES} profile={profile} onChange={onChange} />
        <SchemeRow name="Halal" scheme="halal" agencies={HALAL_AGENCIES} profile={profile} onChange={onChange} />
      </div>

      <h2 className="caps">When Sift isn't sure</h2>
      <p className="muted small">For "may contain" warnings and doubtful ingredients.</p>
      <div className="segmented" role="radiogroup" aria-label="When Sift isn't sure">
        {(["caution", "avoid"] as const).map((policy) => (
          <button
            key={policy}
            type="button"
            role="radio"
            aria-checked={profile.doubtfulPolicy === policy}
            className={profile.doubtfulPolicy === policy ? "on" : ""}
            onClick={() => onChange({ ...profile, doubtfulPolicy: policy })}
          >
            {policy === "caution" ? "Show caution" : "Treat as avoid"}
          </button>
        ))}
      </div>

      <button type="button" className="erase" onClick={onErase}>
        Erase my data from this device
      </button>
    </main>
  );
}

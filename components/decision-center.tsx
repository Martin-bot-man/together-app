"use client";
import { useState } from "react";
import {
  Check,
  Plus,
  Users,
  SlidersHorizontal,
  ArrowRight,
  Sparkles,
  Trash2,
} from "lucide-react";
import { type Trip, money, uid } from "../lib/model";
import {
  type Preference,
  type Option,
  type Pace,
  interests,
  rankOptions,
} from "../lib/consensus";
import { useGather } from "./store";
import { Avatar, Dialog, Empty } from "./ui";
const paces: Pace[] = ["Relaxed", "Balanced", "Active"];
export default function DecisionCenter({ trip }: { trip: Trip }) {
  const { tripUpdate } = useGather();
  const decision = trip.decision ?? { preferences: [], options: [] };
  const available = trip.guests.filter((g) => g.status !== "Declined");
  const preferences = decision.preferences.filter((p) =>
    available.some((g) => g.id === p.guestId),
  );
  const ranked = rankOptions(decision.options, preferences);
  const [modal, setModal] = useState<"preference" | "option" | null>(null);
  const [guestId, setGuestId] = useState(available[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [cost, setCost] = useState("");
  const [pace, setPace] = useState<Pace>("Balanced");
  const [tags, setTags] = useState<string[]>([]);
  const [applied, setApplied] = useState(false);
  function loadGuest(id: string) {
    setGuestId(id);
    const p = decision.preferences.find((p) => p.guestId === id);
    setCost(p ? String(p.maxBudget) : "");
    setPace(p?.pace ?? "Balanced");
    setTags(p?.interests ?? []);
  }
  function openPreference(id: string) {
    loadGuest(id);
    setModal("preference");
  }
  function openOption() {
    setTitle("");
    setCost("");
    setTags([]);
    setPace("Balanced");
    setModal("option");
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(cost);
    if (!Number.isFinite(amount) || amount < 0 || !cost) return;
    if (modal === "preference") {
      const p: Preference = {
        guestId,
        maxBudget: amount,
        pace,
        interests: tags,
      };
      tripUpdate(trip.id, (t) => ({
        ...t,
        decision: {
          ...decision,
          preferences: [
            ...decision.preferences.filter((x) => x.guestId !== guestId),
            p,
          ],
        },
      }));
    } else if (title.trim()) {
      const option: Option = {
        id: uid(),
        title: title.trim(),
        cost: amount,
        pace,
        interests: tags,
      };
      tripUpdate(trip.id, (t) => ({
        ...t,
        decision: { ...decision, options: [...decision.options, option] },
      }));
    }
    setModal(null);
    setApplied(false);
  }
  return (
    <>
      <section className="decision-intro">
        <span className="soft-icon">
          <SlidersHorizontal size={23} />
        </span>
        <div>
          <h3>Find a plan everyone can get behind.</h3>
          <p>
            Compare real preferences, budgets and interests before the group
            votes.
          </p>
        </div>
      </section>
      <div className="card decision-panel">
        <div className="section-head">
          <div>
            <h3>Group preferences</h3>
            <small>
              {preferences.length} of {available.length} eligible guests have
              preferences
            </small>
          </div>
          <button
            className="primary compact"
            disabled={!available.length}
            onClick={() => openPreference(available[0].id)}
          >
            <Plus size={16} /> Add
          </button>
        </div>
        <div className="progress">
          <span
            style={{
              width:
                (available.length
                  ? (preferences.length / available.length) * 100
                  : 0) + "%",
            }}
          />
        </div>
        <div className="preference-list">
          {available.map((g) => {
            const p = preferences.find((x) => x.guestId === g.id);
            return (
              <div key={g.id} className="person person-row">
                <Avatar name={g.name} color={g.color} />
                <div className="grow">
                  <strong>{g.name}</strong>
                  <small>
                    {p
                      ? money(p.maxBudget, trip.currency) + " max · " + p.pace
                      : "Awaiting preferences"}
                  </small>
                  {p?.interests.length ? (
                    <small>{p.interests.join(" · ")}</small>
                  ) : null}
                </div>
                <button
                  className="text-btn"
                  onClick={() => openPreference(g.id)}
                >
                  {p ? "Edit" : "Add"}
                </button>
              </div>
            );
          })}
        </div>
        <small>
          For this demo, the organiser enters preferences on behalf of guests.
          No invitations are sent.
        </small>
      </div>
      <div className="section-head">
        <h3>Compare proposed options</h3>
        <button className="primary compact" onClick={openOption}>
          <Plus size={16} /> Option
        </button>
      </div>
      {!ranked.length ? (
        <Empty
          title="No options to compare"
          detail="Add two or more options with an estimated per-person price."
        />
      ) : (
        <div className="decision-options">
          {ranked.map(({ option, fits, total, score }, i) => (
            <article
              key={option.id}
              className={
                "card decision-option " +
                (i === 0 && preferences.length ? "recommended" : "")
              }
            >
              <div className="section-head">
                <span className="chip">
                  {i === 0 && preferences.length
                    ? "Best fit"
                    : "Option " + (i + 1)}
                </span>
                <button
                  aria-label={"Remove " + option.title}
                  className="icon-btn"
                  onClick={() =>
                    tripUpdate(trip.id, (t) => ({
                      ...t,
                      decision: {
                        ...decision,
                        options: decision.options.filter(
                          (x) => x.id !== option.id,
                        ),
                      },
                    }))
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <h3>{option.title}</h3>
              <strong className="option-price">
                {money(option.cost, trip.currency)} <small>/ person</small>
              </strong>
              <small>
                {option.pace} ·{" "}
                {option.interests.join(", ") || "No interests selected"}
              </small>
              <div className="section-head">
                <span className="fit-label">
                  <Users size={16} /> {fits}/{total} within budget
                </span>
                <strong>{total ? score + "% match" : "Not scored"}</strong>
              </div>
              <div className="progress">
                <span style={{ width: score + "%" }} />
              </div>
            </article>
          ))}
        </div>
      )}
      {ranked.length >= 2 && preferences.length > 0 && (
        <section className="card decision-verdict">
          <Sparkles size={25} />
          <div>
            <h3>{ranked[0].option.title} is the leading option.</h3>
            <p>
              {ranked[0].fits} of {ranked[0].total} submitted budgets
              accommodate it. Ranking gives affordability priority, then pace
              and interest matches. Estimates are entered by you, not live
              quotes.
            </p>
            <button
              className="primary compact"
              disabled={applied}
              onClick={() => {
                tripUpdate(trip.id, (t) => ({
                  ...t,
                  polls: [
                    ...t.polls,
                    {
                      id: uid(),
                      question: "Which plan should we choose?",
                      options: ranked.map((x) => ({
                        label: x.option.title,
                        votes: 0,
                      })),
                      vote: null,
                      closed: false,
                    },
                  ],
                }));
                setApplied(true);
              }}
            >
              {applied ? (
                <>
                  <Check size={16} /> Poll created
                </>
              ) : (
                <>
                  Create decision poll <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </section>
      )}
      {modal && (
        <Dialog
          title={
            modal === "preference" ? "Guest preferences" : "Add a proposal"
          }
          onClose={() => setModal(null)}
        >
          <form className="stack-form" onSubmit={save}>
            {modal === "preference" ? (
              <label>
                Guest
                <select
                  value={guestId}
                  onChange={(e) => loadGuest(e.target.value)}
                >
                  {available.map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Option name
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="A cabin by the lake"
                />
              </label>
            )}
            <label>
              {modal === "preference"
                ? "Maximum budget"
                : "Estimated cost per person"}{" "}
              ({trip.currency})
              <input
                required
                type="number"
                min="0"
                step=".01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </label>
            <label>
              Travel pace
              <select
                value={pace}
                onChange={(e) => setPace(e.target.value as Pace)}
              >
                {paces.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <div>
              <strong>Interests</strong>
              <div className="tag-list">
                {interests.map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    className={"tag " + (tags.includes(tag) ? "active" : "")}
                    aria-pressed={tags.includes(tag)}
                    onClick={() =>
                      setTags((t) =>
                        t.includes(tag)
                          ? t.filter((x) => x !== tag)
                          : [...t, tag],
                      )
                    }
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <button className="primary">
              Save {modal === "preference" ? "preferences" : "option"}
            </button>
          </form>
        </Dialog>
      )}
    </>
  );
}

"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { TripCover } from "./trip-cover";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ellipsis,
  CalendarDays,
  MapPin,
  Users,
  Wallet,
  MessageCircle,
  Plus,
  Check,
  Heart,
  Send,
  Copy,
  ClipboardList,
  Vote,
  Clock,
  Scale,
  Route,
  ChevronRight,
} from "lucide-react";
import { type Trip, type Poll, uid, money, now } from "../lib/model";
import { useGather } from "./store";
import { Avatar, Dialog, Empty, Tabs } from "./ui";
import DecisionCenter from "./decision-center";

export function FormFields({
  fields,
  submit,
  label = "Save",
}: {
  fields: {
    name: string;
    label: string;
    type?: string;
    placeholder?: string;
    options?: string[];
    defaultValue?: string;
    min?: number;
  }[];
  submit: (values: Record<string, string>) => void;
  label?: string;
}) {
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const values = Object.fromEntries(
      fields.map((f) => [f.name, String(data.get(f.name) || "").trim()]),
    );
    if (fields.some((f) => !values[f.name])) return;
    submit(values);
  }
  return (
    <form className="stack-form" onSubmit={onSubmit}>
      {fields.map((f) => (
        <label key={f.name}>
          {f.label}
          {f.options ? (
            <select name={f.name} defaultValue={f.defaultValue || f.options[0]}>
              {f.options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : (
            <input
              name={f.name}
              type={f.type || "text"}
              min={f.min}
              step={f.type === "number" ? "0.01" : undefined}
              placeholder={f.placeholder}
              defaultValue={f.defaultValue}
              required
            />
          )}
        </label>
      ))}
      <button className="primary" type="submit">
        {label}
      </button>
    </form>
  );
}
function PollCard({ poll, tripId }: { poll: Poll; tripId: string }) {
  const { tripUpdate } = useGather();
  const [choice, setChoice] = useState<number | null>(poll.vote);
  const count = poll.options.reduce((a, o) => a + o.votes, 0);
  function vote() {
    if (choice === null || poll.closed) return;
    tripUpdate(tripId, (t) => ({
      ...t,
      polls: t.polls.map((p) =>
        p.id !== poll.id
          ? p
          : {
              ...p,
              vote: choice,
              options: p.options.map((o, i) => ({
                ...o,
                votes:
                  o.votes + (i === choice ? 1 : 0) - (i === p.vote ? 1 : 0),
              })),
            },
      ),
    }));
  }
  return (
    <article className="card feed-card">
      <div className="meta">
        <Vote size={17} /> Group poll {poll.closed && "· Closed"}
      </div>
      <h3>{poll.question}</h3>
      <div className="poll-options">
        {poll.options.map((o, i) => (
          <button
            key={i}
            className={"poll-option " + (choice === i ? "chosen" : "")}
            onClick={() => setChoice(i)}
            disabled={poll.closed}
            aria-pressed={choice === i}
          >
            <span
              className="poll-fill"
              style={{
                width:
                  (poll.vote !== null && count ? (o.votes / count) * 100 : 0) +
                  "%",
              }}
            />
            <span className="radio-dot">
              {choice === i && <Check size={12} />}
            </span>
            <span>{o.label}</span>
            {poll.vote !== null && (
              <small>{count ? Math.round((o.votes / count) * 100) : 0}%</small>
            )}
          </button>
        ))}
      </div>
      <div className="section-head">
        <small>
          {count} votes {poll.vote !== null && "· You voted"}
        </small>
        <button
          className="primary compact"
          disabled={choice === null || choice === poll.vote || poll.closed}
          onClick={vote}
        >
          {poll.vote === null ? "Vote" : "Update vote"}
        </button>
      </div>
    </article>
  );
}
const nav = [
  { id: "", label: "Overview", icon: ClipboardList },
  { id: "decisions", label: "Decisions", icon: Scale },
  { id: "polls", label: "Polls", icon: Vote },
  { id: "itinerary", label: "Itinerary", icon: CalendarDays },
  { id: "guests", label: "Guests", icon: Users },
  { id: "budget", label: "Budget", icon: Wallet },
  { id: "posts", label: "Posts", icon: MessageCircle },
  { id: "ai", label: "Planner", icon: Route },
];
export default function TripWorkspace({
  trip,
  section = "",
}: {
  trip: Trip;
  section?: string;
}) {
  const router = useRouter();
  const { state, tripUpdate, update } = useGather();
  const [modal, setModal] = useState("");
  const [expanded,setExpanded] = useState(false);
  const [post, setPost] = useState("");
  const [filter, setFilter] = useState("All");
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState(false);
  const [copied, setCopied] = useState(false);
  const base = "/trips/" + trip.id;
  const spent = trip.expenses.reduce((s, e) => s + e.amount, 0);
  const going = trip.guests.filter((g) => g.status === "Going").length;
  const days = Array.from(new Set(trip.itinerary.map((a) => a.day))).sort();
  function add(fn: (t: Trip) => Trip) {
    tripUpdate(trip.id, fn);
    setModal("");
  }
  function sendPost(e: FormEvent) {
    e.preventDefault();
    if (!post.trim()) return;
    add((t) => ({
      ...t,
      posts: [
        {
          id: uid(),
          author: state.profile.name,
          text: post.trim(),
          time: now(),
          likes: 0,
          liked: false,
        },
        ...t.posts,
      ],
    }));
    setPost("");
  }
  function applyDraft() {
    const date = new Date().toISOString().slice(0, 10);
    add((t) => ({
      ...t,
      itinerary: [
        ...t.itinerary,
        {
          id: uid(),
          day: date,
          time: "09:00",
          title: prompt.trim(),
          place: t.destination,
          confirmed: false,
        },
        {
          id: uid(),
          day: date,
          time: "14:00",
          title: "Explore together",
          place: t.destination,
          confirmed: false,
        },
      ],
      tasks: [
        ...t.tasks,
        {
          id: uid(),
          title: "Confirm dates, preferences and estimated costs",
          assignee: state.profile.name,
          done: false,
        },
      ],
    }));
    setDraft(false);
  }
  const postList = (
    <>
      {trip.posts.map((p) => (
        <article className="card feed-card" key={p.id}>
          <div className="person">
            <Avatar name={p.author} color="rose" />
            <div>
              <strong>{p.author}</strong>
              <small>{p.time}</small>
            </div>
          </div>
          <p className="post-body">{p.text}</p>
          <button
            className={"text-btn " + (p.liked ? "liked" : "")}
            onClick={() =>
              tripUpdate(trip.id, (t) => ({
                ...t,
                posts: t.posts.map((x) =>
                  x.id === p.id
                    ? {
                        ...x,
                        liked: !x.liked,
                        likes: x.likes + (x.liked ? -1 : 1),
                      }
                    : x,
                ),
              }))
            }
          >
            <Heart size={18} fill={p.liked ? "currentColor" : "none"} />{" "}
            {p.likes} Likes
          </button>
        </article>
      ))}
    </>
  );
  const itinerary = (
    <>
      {days.map((day) => (
        <div className="day-group" key={day}>
          <h3>
            {new Date(day + "T12:00:00").toLocaleDateString("en", {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </h3>
          {trip.itinerary
            .filter((a) => a.day === day)
            .sort((a, b) => a.time.localeCompare(b.time))
            .map((a) => (
              <article className="card timeline" key={a.id}>
                <div className="meta">
                  <Clock size={15} />
                  {a.time}
                  <button
                    className={"chip " + (a.confirmed ? "good" : "pending")}
                    onClick={() =>
                      tripUpdate(trip.id, (t) => ({
                        ...t,
                        itinerary: t.itinerary.map((x) =>
                          x.id === a.id ? { ...x, confirmed: !x.confirmed } : x,
                        ),
                      }))
                    }
                  >
                    {a.confirmed ? "Confirmed" : "Tentative"}
                  </button>
                </div>
                <h3>{a.title}</h3>
                <p>
                  <MapPin size={16} />
                  {a.place}
                </p>
              </article>
            ))}
        </div>
      ))}
    </>
  );
  let heading: ReactNode;
  let content: ReactNode;
  switch (section) {
    case "polls":
      heading = (
        <>
          <h2>Group decisions</h2>
          <button className="primary compact" onClick={() => setModal("poll")}>
            <Plus size={17} /> New poll
          </button>
        </>
      );
      content = trip.polls.length ? (
        trip.polls.map((p) => <PollCard key={p.id} poll={p} tripId={trip.id} />)
      ) : (
        <Empty
          title="No polls yet"
          detail="Create a poll and let everyone have a say."
        />
      );
      break;
    case "posts":
      heading = <h2>Group updates</h2>;
      content = (
        <>
          <form className="card composer" onSubmit={sendPost}>
            <textarea
              aria-label="Write an update"
              placeholder="Share an update with the group…"
              value={post}
              onChange={(e) => setPost(e.target.value)}
            />
            <button className="primary compact" disabled={!post.trim()}>
              <Send size={16} /> Post
            </button>
          </form>
          {postList}
          {!trip.posts.length && (
            <Empty
              title="No updates yet"
              detail="Share your first message with the group."
            />
          )}
        </>
      );
      break;
    case "itinerary":
      heading = (
        <>
          <h2>Itinerary</h2>
          <button
            className="primary compact"
            onClick={() => setModal("activity")}
          >
            <Plus size={17} /> Activity
          </button>
        </>
      );
      content = trip.itinerary.length ? (
        itinerary
      ) : (
        <Empty
          title="Make time for something memorable"
          detail="Add your first activity."
        />
      );
      break;
    case "guests":
      heading = (
        <>
          <h2>Guests ({trip.guests.length})</h2>
          <button className="primary compact" onClick={() => setModal("guest")}>
            <Plus size={17} /> Invite
          </button>
        </>
      );
      content = (
        <>
          <Tabs
            items={["All", "Going", "Invited", "Declined"]}
            value={filter}
            onChange={setFilter}
          />
          <div className="card people-list">
            {trip.guests
              .filter((g) => filter === "All" || g.status === filter)
              .map((g) => (
                <div className="person person-row" key={g.id}>
                  <Avatar name={g.name} color={g.color} />
                  <strong>{g.name}</strong>
                  <select
                    aria-label={g.name + " RSVP"}
                    value={g.status}
                    onChange={(e) =>
                      tripUpdate(trip.id, (t) => ({
                        ...t,
                        guests: t.guests.map((x) =>
                          x.id === g.id
                            ? {
                                ...x,
                                status: e.target.value as typeof g.status,
                              }
                            : x,
                        ),
                      }))
                    }
                  >
                    <option>Going</option>
                    <option>Invited</option>
                    <option>Declined</option>
                  </select>
                </div>
              ))}
          </div>
          <button
            className="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.origin + base);
                setCopied(true);
              } catch {
                setModal("link");
              }
            }}
          >
            <Copy size={17} />{" "}
            {copied ? "Link copied" : "Copy trip link (local demo)"}
          </button>
        </>
      );
      break;
    case "budget":
      heading = (
        <>
          <h2>Budget</h2>
          <button
            className="primary compact"
            onClick={() => setModal("expense")}
          >
            <Plus size={17} /> Expense
          </button>
        </>
      );
      content = (
        <>
          <div className="card budget-card">
            <small>Group spending</small>
            <div className="big-number">{money(spent, trip.currency)}</div>
            <p>of {money(trip.budget, trip.currency)} planned</p>
            <div className="progress">
              <span
                style={{
                  width:
                    Math.min(100, (spent / Math.max(1, trip.budget)) * 100) +
                    "%",
                }}
              />
            </div>
            <div className="section-head">
              <span>{money(trip.budget - spent, trip.currency)} remaining</span>
              <button className="text-btn" onClick={() => setModal("budget")}>
                Edit budget
              </button>
            </div>
          </div>
          <div className="mini-grid">
            <div className="card stat">
              <small>Per going guest (equal split)</small>
              <strong>{money(going ? spent / going : 0, trip.currency)}</strong>
            </div>
            <div className="card stat">
              <small>Expenses</small>
              <strong>{trip.expenses.length}</strong>
            </div>
          </div>
          <div className="card people-list">
            {trip.expenses.map((e) => (
              <div key={e.id} className="person person-row">
                <span className="soft-icon">
                  <Wallet size={19} />
                </span>
                <div className="grow">
                  <strong>{e.title}</strong>
                  <small>Paid by {e.paidBy}</small>
                </div>
                <strong>{money(e.amount, trip.currency)}</strong>
                <button
                  className="text-btn danger"
                  onClick={() =>
                    tripUpdate(trip.id, (t) => ({
                      ...t,
                      expenses: t.expenses.filter((x) => x.id !== e.id),
                    }))
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            {!trip.expenses.length && (
              <p className="muted">No expenses recorded.</p>
            )}
          </div>
        </>
      );
      break;
    case "decisions":
      heading = <h2>Decision centre</h2>;
      content = <DecisionCenter trip={trip} />;
      break;
    case "ai":
      heading = <h2>Plan your day</h2>;
      content = (
        <div className="day-planner">
          <p className="muted">Start with a sample day in {trip.destination}. Your idea becomes the morning activity.</p>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (prompt.trim()) setDraft(true);
            }}
          >
            <label>
              Morning activity
              <textarea
                required
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  setDraft(false);
                }}
                placeholder="Walk through the local market"
              />
            </label>
            <button className="primary">
              <Route size={17} /> Draft a plan
            </button>
          </form>
          {draft && (
            <div className="draft">
              <strong>Sample plan for {trip.destination}</strong>
              <p>09:00 — {prompt.trim()}</p>
              <p>14:00 — Explore together.</p>
              <p>Task — Confirm dates and estimated costs.</p>
              <small>
                Uses today&apos;s date as a placeholder. Review before adding.
              </small>
              <button className="primary" onClick={applyDraft}>
                Add draft to itinerary
              </button>
            </div>
          )}
        </div>
      );
      break;
    default:
      heading = (
        <>
          <h2>Trip overview</h2>
          <Link className="secondary compact" href={base + "/ai"}>
            <Route size={17} /> Plan a day
          </Link>
        </>
      );
      content = (
        <>
          <Link
            href={base + "/decisions"}
            className="decision-intro decision-link"
          >
            <span className="soft-icon">
              <Scale size={23} />
            </span>
            <div>
              <h3>Find your group&apos;s best fit</h3>
              <p>Compare options against preferences and budgets.</p>
            </div>
            <ChevronRight size={20} />
          </Link>
          <div className="mini-grid overview-stats">
            {[
              {
                label: "Guests going",
                value: going,
                icon: Users,
                link: "guests",
              },
              {
                label: "Open polls",
                value: trip.polls.filter((p) => !p.closed).length,
                icon: Vote,
                link: "polls",
              },
              {
                label: "Spent",
                value: money(spent, trip.currency),
                icon: Wallet,
                link: "budget",
              },
              {
                label: "Activities",
                value: trip.itinerary.length,
                icon: CalendarDays,
                link: "itinerary",
              },
            ].map((s) => (
              <Link
                className="card stat"
                key={s.label}
                href={base + "/" + s.link}
              >
                <s.icon size={20} />
                <small>{s.label}</small>
                <strong>{s.value}</strong>
                <ChevronRight size={16} className="stat-arrow" />
              </Link>
            ))}
          </div>
          <div className="section-head">
            <h3>To-do list</h3>
            <button className="text-btn" onClick={() => setModal("task")}>
              <Plus size={16} /> Add task
            </button>
          </div>
          <div className="card task-list">
            {trip.tasks.map((task) => (
              <label className="task" key={task.id}>
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() =>
                    tripUpdate(trip.id, (t) => ({
                      ...t,
                      tasks: t.tasks.map((x) =>
                        x.id === task.id ? { ...x, done: !x.done } : x,
                      ),
                    }))
                  }
                />
                <span className={task.done ? "done" : ""}>
                  {task.title}
                  <small>{task.assignee}</small>
                </span>
              </label>
            ))}
            {!trip.tasks.length && <p className="muted">No tasks yet.</p>}
          </div>
          <div className="section-head">
            <h3>Latest decisions</h3>
            <Link className="text-btn" href={base + "/polls"}>
              All polls <ChevronRight size={16} />
            </Link>
          </div>
          {trip.polls.slice(0, 1).map((p) => (
            <PollCard key={p.id} poll={p} tripId={trip.id} />
          ))}
          {!trip.polls.length && (
            <Empty
              title="Ready to plan?"
              detail="Create a poll to start making decisions together."
            />
          )}
          <div className="section-head">
            <h3>Recent updates</h3>
            <Link href={base + "/posts"} className="text-btn">
              All posts <ChevronRight size={16} />
            </Link>
          </div>
          {postList}
        </>
      );
  }
  return (
    <>
      <Link href="/demo" className="back">
        <ArrowLeft size={17} /> All trips
      </Link>
      <section className={"trip-hero " + trip.color}>
        <TripCover id={trip.id} hero />
        <span className="chip hero-chip">{trip.status}</span>
        <h1>{trip.title}</h1>
        <p>{trip.description}</p>
        <div className="hero-meta">
          <span>
            <MapPin size={16} />
            {trip.destination}
          </span>
          <span>
            <CalendarDays size={16} />
            {trip.dates}
          </span>
        </div>
        <div className="hero-actions">
          <Link className="hero-button" href={base + "/guests"}>
            <Users size={17} /> {trip.guests.length} guests
          </Link>
          <button
            className="hero-button"
            onClick={() => {
              if (!state.threads.some((t) => t.id === trip.id))
                update((s) => ({
                  ...s,
                  threads: [
                    ...s.threads,
                    {
                      id: trip.id,
                      name: trip.title,
                      color: trip.color,
                      kind: "Group",
                      messages: [],
                      unread: 0,
                    },
                  ],
                }));
              router.push("/messages/" + encodeURIComponent(trip.id));
            }}
          >
            <MessageCircle size={17} /> Group chat
          </button>
        </div>
      </section>
      <nav className="trip-nav" aria-label="Trip sections" data-expanded={expanded}>
        <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
          <Ellipsis size={17}/>{expanded?"Less":"More"}
        </button>
        {nav.map((n) => (
          <Link
            key={n.id}
            href={base + (n.id ? "/" + n.id : "")}
            aria-current={section === n.id ? "page" : undefined}
            className={section === n.id ? "active" : ""}
          >
            <n.icon size={17} />
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="section-head section-title">{heading}</div>
      <div className="content-stack">{content}</div>
      {modal && (
        <Dialog
          title={
            {
              poll: "Create a poll",
              activity: "Add activity",
              guest: "Invite a guest",
              expense: "Record expense",
              budget: "Edit group budget",
              task: "Add task",
              link: "Trip link",
            }[modal] || modal
          }
          onClose={() => setModal("")}
        >
          {modal === "poll" && (
            <FormFields
              label="Create poll"
              fields={[
                { name: "question", label: "Question" },
                {
                  name: "options",
                  label: "Options (comma separated)",
                  placeholder: "Hike, Beach, Museum",
                },
              ]}
              submit={(v) => {
                const options = [
                  ...new Set(
                    v.options
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  ),
                ];
                if (options.length < 2) {
                  alert("Enter at least two options.");
                  return;
                }
                add((t) => ({
                  ...t,
                  polls: [
                    ...t.polls,
                    {
                      id: uid(),
                      question: v.question,
                      options: options.map((label) => ({ label, votes: 0 })),
                      vote: null,
                      closed: false,
                    },
                  ],
                }));
              }}
            />
          )}
          {modal === "activity" && (
            <FormFields
              fields={[
                { name: "title", label: "Activity" },
                { name: "day", label: "Date", type: "date" },
                { name: "time", label: "Time", type: "time" },
                { name: "place", label: "Location" },
              ]}
              submit={(v) =>
                add((t) => ({
                  ...t,
                  itinerary: [
                    ...t.itinerary,
                    {
                      id: uid(),
                      title: v.title,
                      day: v.day,
                      time: v.time,
                      place: v.place,
                      confirmed: false,
                    },
                  ],
                }))
              }
            />
          )}
          {modal === "guest" && (
            <FormFields
              label="Add guest"
              fields={[
                { name: "name", label: "Guest name", placeholder: "Alex" },
              ]}
              submit={(v) =>
                add((t) => ({
                  ...t,
                  guests: [
                    ...t.guests,
                    {
                      id: uid(),
                      name: v.name,
                      status: "Invited",
                      color: "blue",
                    },
                  ],
                }))
              }
            />
          )}
          {modal === "expense" && (
            <FormFields
              fields={[
                { name: "title", label: "Expense" },
                {
                  name: "amount",
                  label: "Amount (" + trip.currency + ")",
                  type: "number",
                  min: 0.01,
                },
                {
                  name: "paidBy",
                  label: "Paid by",
                  options: trip.guests.map((g) => g.name),
                },
              ]}
              submit={(v) =>
                add((t) => ({
                  ...t,
                  expenses: [
                    ...t.expenses,
                    {
                      id: uid(),
                      title: v.title,
                      amount: Number(v.amount),
                      paidBy: v.paidBy,
                    },
                  ],
                }))
              }
            />
          )}
          {modal === "budget" && (
            <FormFields
              fields={[
                {
                  name: "budget",
                  label: "Budget (" + trip.currency + ")",
                  type: "number",
                  min: 1,
                  defaultValue: String(trip.budget),
                },
              ]}
              submit={(v) => add((t) => ({ ...t, budget: Number(v.budget) }))}
            />
          )}
          {modal === "task" && (
            <FormFields
              fields={[
                { name: "title", label: "Task" },
                {
                  name: "assignee",
                  label: "Assigned to",
                  options: trip.guests.map((g) => g.name),
                },
              ]}
              submit={(v) =>
                add((t) => ({
                  ...t,
                  tasks: [
                    ...t.tasks,
                    {
                      id: uid(),
                      title: v.title,
                      assignee: v.assignee,
                      done: false,
                    },
                  ],
                }))
              }
            />
          )}
          {modal === "link" && (
            <input
              readOnly
              value={location.origin + base}
              aria-label="Trip link"
            />
          )}
        </Dialog>
      )}
    </>
  );
}

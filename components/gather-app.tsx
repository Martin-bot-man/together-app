"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  House,
  MessageCircle,
  Bell,
  UserRound,
  Plus,
  CalendarDays,
  MapPin,
  Users,
  ChevronRight,
  Compass,
  Search,
  Send,
  ArrowLeft,
  Check,
  Inbox,
  Sparkles,
  Menu,
  Settings2,
  Vote,
  ClipboardList,
} from "lucide-react";
import { useGather } from "./store";
import { Avatar, Brand, Dialog, Empty, Tabs } from "./ui";
import TripWorkspace, { FormFields } from "./trip-workspace";
import { type Trip, createTrip, uid, now } from "../lib/model";
const mainNav = [
  { label: "Home", href: "/", icon: House },
  { label: "Messages", href: "/messages", icon: MessageCircle },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Profile", href: "/profile", icon: UserRound },
];

function TripCard({ trip }: { trip: Trip }) {
  const { tripUpdate } = useGather();
  return (
    <article className="trip-card">
      <Link href={"/trips/" + trip.id} className={"card-top " + trip.color}>
        <div className="section-head">
          <span className="chip hero-chip">{trip.status}</span>
          <Compass size={27} />
        </div>
        <h3>{trip.title}</h3>
      </Link>
      <div className="card-bottom">
        <div className="trip-info">
          <span>
            <CalendarDays size={16} />
            {trip.dates}
          </span>
          <span>
            <MapPin size={16} />
            {trip.destination}
          </span>
        </div>
        <div className="card-members">
          <div className="avatar-stack">
            {trip.guests.slice(0, 4).map((g) => (
              <Avatar key={g.id} name={g.name} color={g.color} size="small" />
            ))}
          </div>
          <small>{trip.guests.length} guests</small>
        </div>
        {trip.status === "Invited" ? (
          <div className="invite-actions">
            <button
              className="secondary"
              onClick={() =>
                tripUpdate(trip.id, (t) => ({
                  ...t,
                  status: "Declined",
                  guests: t.guests.map((g) =>
                    g.id === "me" ? { ...g, status: "Declined" } : g,
                  ),
                }))
              }
            >
              Decline
            </button>
            <button
              className="primary"
              onClick={() =>
                tripUpdate(trip.id, (t) => ({
                  ...t,
                  status: "Going",
                  guests: t.guests.map((g) =>
                    g.id === "me" ? { ...g, status: "Going" } : g,
                  ),
                }))
              }
            >
              <Check size={16} />
               I'm in
            </button>
          </div>
        ) : (
          <Link className="trip-open" href={"/trips/" + trip.id}>
            Open trip <ChevronRight size={17} />
          </Link>
        )}
      </div>
    </article>
  );
}
function Home({ onCreate }: { onCreate: () => void }) {
  const { state } = useGather();
  const [tab, setTab] = useState("All");
  const [query, setQuery] = useState("");
  const trips = state.trips.filter(
    (t) =>
      (tab === "All" ? t.status !== "Declined" : t.status === tab) &&
      (t.title + " " + t.destination)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const nextActions = state.trips
    .filter((t) => t.status === "Going")
    .flatMap((t) => [
      ...t.polls
        .filter((p) => !p.closed && p.vote === null)
        .map((p) => ({
          id: p.id,
          trip: t.title,
          title: p.question,
          link: "/trips/" + t.id + "/polls",
          kind: "Poll",
        })),
      ...t.tasks
        .filter((task) => !task.done)
        .map((task) => ({
          id: task.id,
          trip: t.title,
          title: task.title,
          link: "/trips/" + t.id,
          kind: "Task",
        })),
    ])
    .slice(0, 4);
  const inviteCount = state.trips.filter((t) => t.status === "Invited").length;
  return (
    <>
      <section className="welcome">
        <div>
          <p className="hello">
            Hey {state.profile.name.split(" ")[0]}, <span>✦</span>
          </p>
          <h1>Good plans start together.</h1>
          <p>Trips, invitations and group decisions — all together.</p>
        </div>
        <button className="primary desktop-only" onClick={onCreate}>
          <Plus size={19} /> New trip
        </button>
      </section>
      <div className="summary-row">
        <button className="summary-card" onClick={() => setTab("Going")}>
          <span className="soft-icon">
            <CalendarDays size={22} />
          </span>
          <div>
            <small>Upcoming plans</small>
            <strong>
              {state.trips.filter((t) => t.status === "Going").length}
            </strong>
          </div>
          <ChevronRight size={18} />
        </button>
        <button
          className="summary-card invite-summary"
          onClick={() => setTab("Invited")}
        >
          <span className="soft-icon">
            <Inbox size={22} />
          </span>
          <div>
            <small>Invitations</small>
            <strong>{inviteCount}</strong>
          </div>
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="section-head section-title">
        <h2>Your trips</h2>
        <div className="trip-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a trip"
            aria-label="Find a trip"
          />
        </div>
      </div>
      <Tabs
        items={["All", "Going", "Invited", "Declined"]}
        value={tab}
        onChange={setTab}
      />
      <div className="trip-grid">
        {trips.map((t) => (
          <TripCard trip={t} key={t.id} />
        ))}
      </div>
      {!trips.length && (
        <Empty
          title="Nothing here yet"
          detail="Create a trip or switch to another filter."
        />
      )}
      <section className="next-actions">
        <div className="section-head">
          <div>
            <h2>Needs your attention</h2>
            <p className="muted">Keep your plans moving.</p>
          </div>
          <span className="chip good">{nextActions.length} shown</span>
        </div>
        {nextActions.length ? (
          <div className="card action-list">
            {nextActions.map((a) => (
              <Link href={a.link} className="action-item" key={a.id}>
                <span className="soft-icon">
                  {a.kind === "Poll" ? (
                    <Vote size={19} />
                  ) : (
                    <ClipboardList size={19} />
                  )}
                </span>
                <div className="grow">
                  <small>
                    {a.trip} · {a.kind}
                  </small>
                  <strong>{a.title}</strong>
                </div>
                <ChevronRight size={20} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="card">
            <p className="muted">You're caught up on your upcoming plans.</p>
          </div>
        )}
      </section>
      <section className="home-note">
        <Sparkles size={24} />
        <div>
          <h3>Plan together, not just in a chat.</h3>
          <p>
            Compare everyone's budgets and interests in the decision centre.
          </p>
        </div>
        {state.trips.some((t) => t.status === "Going") ? (
          <Link
            href={
              "/trips/" +
              state.trips.find((t) => t.status === "Going")!.id +
              "/decisions"
            }
            className="secondary compact"
          >
            Try decision centre <ChevronRight size={16} />
          </Link>
        ) : (
          <button className="secondary compact" onClick={onCreate}>
            Create a trip <ChevronRight size={16} />
          </button>
        )}
      </section>
    </>
  );
}
function Messages({ id }: { id?: string }) {
  const { state, update } = useGather();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [compose, setCompose] = useState(false);
  const active = state.threads.find((t) => t.id === id);
  const visible = state.threads.filter(
    (t) =>
      (filter === "All" || t.kind === filter) &&
      t.name.toLowerCase().includes(query.toLowerCase()),
  );
  function select(threadId: string) {
    update((s) => ({
      ...s,
      threads: s.threads.map((t) =>
        t.id === threadId ? { ...t, unread: 0 } : t,
      ),
    }));
    setMessage("");
    router.push("/messages/" + threadId);
  }
  function send(e: FormEvent) {
    e.preventDefault();
    if (!active || !message.trim()) return;
    update((s) => ({
      ...s,
      threads: s.threads.map((t) =>
        t.id === active.id
          ? {
              ...t,
              messages: [
                ...t.messages,
                { id: uid(), author: "You", text: message.trim(), time: now() },
              ],
            }
          : t,
      ),
    }));
    setMessage("");
  }
  return (
    <>
      <div className="page-heading">
        <h1>Messages</h1>
        <p>Keep the conversation going.</p>
      </div>
      <div className={"messaging " + (active ? "has-chat" : "")}>
        <section className="card thread-list">
          <div className="section-head">
            <h2>Conversations</h2>
            <button
              className="icon-btn"
              aria-label="New conversation"
              onClick={() => setCompose(true)}
            >
              <Plus size={21} />
            </button>
          </div>
          <div className="search">
            <Search size={17} />
            <input
              value={query}
              placeholder="Search messages"
              aria-label="Search messages"
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Tabs
            items={["All", "Group", "Direct"]}
            value={filter}
            onChange={setFilter}
          />
          {visible.map((t) => (
            <button
              className={"thread " + (id === t.id ? "selected" : "")}
              key={t.id}
              onClick={() => select(t.id)}
            >
              <Avatar name={t.name} color={t.color} />
              <div className="grow">
                <strong>{t.name}</strong>
                <small>
                  {t.messages.at(-1)?.text || "Start the conversation"}
                </small>
              </div>
              <div className="thread-meta">
                <small>{t.messages.at(-1)?.time || ""}</small>
                {t.unread > 0 && <span className="unread">{t.unread}</span>}
              </div>
            </button>
          ))}
          {!visible.length && (
            <p className="muted">No matching conversations.</p>
          )}
        </section>
        <section className="card chat">
          {active ? (
            <>
              <div className="chat-header">
                <Link
                  href="/messages"
                  className="mobile-only icon-btn"
                  aria-label="Back"
                >
                  <ArrowLeft size={20} />
                </Link>
                <Avatar name={active.name} color={active.color} />
                <div>
                  <strong>{active.name}</strong>
                  <small>{active.kind} conversation · Local demo</small>
                </div>
              </div>
              <div className="bubbles">
                {active.messages.map((m) => (
                  <div
                    className={"bubble " + (m.author === "You" ? "mine" : "")}
                    key={m.id}
                  >
                    {m.author !== "You" && <small>{m.author}</small>}
                    <p>{m.text}</p>
                    <small>{m.time}</small>
                  </div>
                ))}
                {!active.messages.length && (
                  <Empty title="Say hello" detail="Start the conversation." />
                )}
              </div>
              <form className="chat-input" onSubmit={send}>
                <input
                  aria-label="Message"
                  placeholder="Write a message…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <button
                  className="primary"
                  disabled={!message.trim()}
                  aria-label="Send message"
                >
                  <Send size={19} />
                </button>
              </form>
            </>
          ) : (
            <Empty
              title="Your conversations"
              detail="Choose a conversation to start chatting."
            />
          )}
        </section>
      </div>
      {compose && (
        <Dialog
          title="New direct conversation"
          onClose={() => setCompose(false)}
        >
          <FormFields
            label="Start conversation"
            fields={[{ name: "name", label: "Contact name" }]}
            submit={(v) => {
              const newId = uid();
              update((s) => ({
                ...s,
                threads: [
                  ...s.threads,
                  {
                    id: newId,
                    name: v.name,
                    color: "blue",
                    kind: "Direct",
                    messages: [],
                    unread: 0,
                  },
                ],
              }));
              setCompose(false);
              router.push("/messages/" + newId);
            }}
          />
        </Dialog>
      )}
    </>
  );
}
function Notifications() {
  const { state, update } = useGather();
  return (
    <>
      <div className="section-head page-heading">
        <div>
          <h1>Notifications</h1>
          <p>You're all caught up when everything is read.</p>
        </div>
        <button
          className="text-btn"
          onClick={() =>
            update((s) => ({
              ...s,
              notices: s.notices.map((n) => ({ ...n, read: true })),
            }))
          }
        >
          Mark all read
        </button>
      </div>
      <div className="card people-list">
        {state.notices.map((n) => (
          <Link
            href={"/trips/" + n.tripId}
            onClick={() =>
              update((s) => ({
                ...s,
                notices: s.notices.map((x) =>
                  x.id === n.id ? { ...x, read: true } : x,
                ),
              }))
            }
            className={"notice " + (!n.read ? "unread-notice" : "")}
            key={n.id}
          >
            <span className="soft-icon">
              <Bell size={20} />
            </span>
            <div className="grow">
              <strong>{n.title}</strong>
              <p>{n.detail}</p>
            </div>
            {!n.read && <span className="dot" />}
            <ChevronRight size={18} />
          </Link>
        ))}
        {!state.notices.length && (
          <Empty title="No notifications" detail="Updates will appear here." />
        )}
      </div>
    </>
  );
}
function Profile() {
  const { state, update, reset } = useGather();
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [bio, setBio] = useState(state.profile.bio);
  return (
    <>
      <div className="page-heading">
        <h1>My profile</h1>
        <p>Make Gather yours.</p>
      </div>
      <div className="card profile-card">
        <Avatar name={state.profile.name} size="large" />
        <h2>{state.profile.name}</h2>
        <p>{state.profile.email}</p>
      </div>
      <div className="card profile-settings">
        <h2>
          <Settings2 size={21} /> Personal details
        </h2>
        <form
          className="stack-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            update((s) => ({
              ...s,
              profile: {
                name: name.trim(),
                email: email.trim(),
                bio: bio.trim(),
              },
            }));
            setSaved(true);
          }}
        >
          <label>
            Name
            <input
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <label>
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <label>
            About you
            <textarea
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <button className="primary">Save changes</button>
          {saved && (
            <span role="status" className="saved">
              <Check size={17} /> Profile updated.
            </span>
          )}
        </form>
      </div>
      <div className="card profile-settings">
        <h2>Demo data</h2>
        <p className="muted">
          This prototype saves changes on this browser, not on a server.
        </p>
        <button
          className="secondary danger"
          onClick={() => {
            if (confirm("Reset all local Gather data?")) {
              reset();
              setName("Martin Owino");
              setEmail("martin@example.com");
              setBio("Always up for the next adventure.");
              setSaved(false);
            }
          }}
        >
          Reset demo data
        </button>
      </div>
    </>
  );
}
export default function GatherApp({ screen }: { screen: string[] }) {
  const { state, update, ready } = useGather();
  const router = useRouter();
  const [create, setCreate] = useState(false);
  const [menu, setMenu] = useState(false);
  const section = screen[0] || "home";
  const activeTrip =
    section === "trips"
      ? state.trips.find((t) => t.id === screen[1])
      : undefined;
  const count = state.notices.filter((n) => !n.read).length;
  const messages = state.threads.reduce((s, t) => s + t.unread, 0);
  function navActive(href: string) {
    return href === "/"
      ? section === "home" || section === "trips"
      : "/" + section === href;
  }
  const navlinks = mainNav.map((n) => (
    <Link
      key={n.href}
      className={"nav-link " + (navActive(n.href) ? "selected" : "")}
      href={n.href}
      onClick={() => setMenu(false)}
      aria-current={navActive(n.href) ? "page" : undefined}
    >
      <n.icon size={22} />
      <span>{n.label}</span>
      {((n.href === "/notifications" && count > 0) ||
        (n.href === "/messages" && messages > 0)) && <i className="nav-dot" />}
    </Link>
  ));
  return (
    <div className="shell" data-ready={ready}>
      <aside className={"sidebar " + (menu ? "open" : "")}>
        <Link href="/" aria-label="Gather home" onClick={() => setMenu(false)}>
          <Brand />
        </Link>
        <button
          className="primary sidebar-create"
          onClick={() => {
            setCreate(true);
            setMenu(false);
          }}
        >
          <Plus size={20} /> Create a trip
        </button>
        <nav aria-label="Main menu">{navlinks}</nav>
        <div className="sidebar-foot">
          <Avatar name={state.profile.name} />
          <div>
            <strong>{state.profile.name}</strong>
            <small>Personal workspace</small>
          </div>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <Link href="/" className="mobile-brand" aria-label="Gather home">
            <Brand />
          </Link>
          <div className="desktop-breadcrumb">
            <Compass size={18} /> Gather <ChevronRight size={14} />{" "}
            {section === "trips"
              ? "Trips"
              : section.charAt(0).toUpperCase() + section.slice(1)}
          </div>
          <div className="header-actions">
            <Link
              className="icon-btn notification"
              href="/notifications"
              aria-label="Notifications"
            >
              <Bell size={21} />
              {count > 0 && <span className="dot" />}
            </Link>
            <Link href="/profile" aria-label="Profile">
              <Avatar name={state.profile.name} />
            </Link>
            <button
              className="icon-btn mobile-only"
              aria-label="Toggle menu"
              onClick={() => setMenu(!menu)}
            >
              <Menu size={23} />
            </button>
          </div>
        </header>
        <main className="main-content">
          {section === "home" ? (
            <Home onCreate={() => setCreate(true)} />
          ) : section === "trips" ? (
            activeTrip ? (
              <TripWorkspace
                key={activeTrip.id + "/" + (screen[2] || "")}
                trip={activeTrip}
                section={screen[2] || ""}
              />
            ) : !ready ? (
              <div className="empty" role="status">Loading your trip…</div>
            ) : (
              <Empty
                title="Trip not found"
                detail="This trip may exist on a different browser. Go home to view local trips."
              />
            )
          ) : section === "messages" ? (
            <Messages id={screen[1]} />
          ) : section === "notifications" ? (
            <Notifications />
          ) : section === "profile" ? (
            ready ? <Profile /> : <div className="empty" role="status">Loading your profile…</div>
          ) : (
            <Empty
              title="Page not found"
              detail="Choose a page from the navigation."
            />
          )}
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {navlinks.slice(0, 2)}
        <button
          aria-label="Create trip"
          className="mobile-create"
          onClick={() => setCreate(true)}
        >
          <Plus size={26} />
        </button>
        {navlinks.slice(2)}
      </nav>
      {create && (
        <Dialog title="Create a trip" onClose={() => setCreate(false)}>
          <p className="muted">Add a few details to get your group started.</p>
          <FormFields
            label="Create trip"
            fields={[
              {
                name: "title",
                label: "Trip name",
                placeholder: "Weekend with friends",
              },
              {
                name: "destination",
                label: "Destination",
                placeholder: "Lisbon, Portugal",
              },
              {
                name: "dates",
                label: "When?",
                placeholder: "June 12–15, 2027 or TBD",
              },
              {
                name: "description",
                label: "What are you planning?",
                placeholder: "A few days exploring together",
              },
            ]}
            submit={(v) => {
              const trip = createTrip(
                v.title,
                v.destination,
                v.dates,
                v.description,
              );
              trip.guests[0].name = state.profile.name;
              update((s) => ({ ...s, trips: [trip, ...s.trips] }));
              setCreate(false);
              router.push("/trips/" + trip.id);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}

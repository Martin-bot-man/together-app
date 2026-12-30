"use client";

import Discover from "./discover";
import ProfilePhoto from "./profile-photo";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Brand } from "./ui";
import { currentMember, SessionExpired, submitAccount, type Member } from "../lib/accounts";
import styles from "./account.module.css";

const titles = {
  login: "Sign in", register: "Create account", me: "Your account",
  "forgot-password": "Request a reset link", "reset-password": "Reset password",
};
type Mode = keyof typeof titles;
type Action = Parameters<typeof submitAccount>[0];

function resumeTrip(params:URLSearchParams) {
  if (!params.get("plan")) return false;
  const trip = new URLSearchParams();
  for (const field of ["plan","group","start","end","people"]) {
    const value=params.get(field);
    if(value) trip.set(field,value.slice(0,120));
  }
  location.replace("/my-trips#"+trip.toString());
  return true;
}

export default function Account({ route }: { route: string }) {
  const [editing, setEditing] = useState(false);
  const [requested,setRequested] = useState("");
  const [mode, setMode] = useState<Mode>(route === "reset-password" || route === "register" ? route : "login");
  const [user, setUser] = useState<Member | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [verify, setVerify] = useState(route === "verify-email");
  const fragment = useRef(new URLSearchParams());

  useEffect(() => {
    const controller = new AbortController();
    if (location.hash) {
      fragment.current = new URLSearchParams(location.hash.slice(1));
      history.replaceState(history.state, "", "/account");
    }
    const link = fragment.current;
    if ((route === "verify-email" || route === "reset-password") && (!link.get("token") || (route === "reset-password" && !link.get("uid")))) {
      queueMicrotask(() => {
        if (!controller.signal.aborted) {
          setMode(route === "reset-password" ? "forgot-password" : "login");
          setVerify(false);
          setError("Incomplete link. Request a new email.");
          setLoading(false);
        }
      });
      return () => controller.abort();
    }
    currentMember(controller.signal).then((person) => {
      if (controller.signal.aborted || route === "reset-password") return;
      setRequested(link.get("city")?.slice(0,120) || "");
      if (person && !resumeTrip(link)) { setUser(person); setMode("me"); }
    }).catch(() => {
      if (!controller.signal.aborted) setOffline(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [route, attempt]);

  function change(next: Mode, note = "") {
    if (route === "register" && next !== "register") {
      history.replaceState(history.state, "", "/account");
    }
    setVisible(false);
    if (next === "me") setEditing(false);
    setMode(next);
    setError("");
    setMessage(note);
  }

  async function run(action: Action, fields: Record<string, string> = {}) {
    if (busy) return;
    setVisible(false);
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const person = await submitAccount(action, fields);
      if (person) {
        if ((action==="login" || action==="register") && resumeTrip(fragment.current)) return;
        if (action === "me") {setRevision(value => value + 1); setRequested("");}
        setUser(person);
        change("me", action === "me" ? "Profile saved." : action === "verify-email" ? "Email verified." : "");
        if (action === "verify-email") { setVerify(false); fragment.current = new URLSearchParams(); }
      } else if (action === "resend-verification") {
        setMessage("If eligible, you’ll receive a link. Allow a minute between requests.");
      } else {
        setUser(null);
        if (action === "logout") {setEmail(""); setRequested(""); setEditing(false); fragment.current = new URLSearchParams();}
        if (action === "reset-password") fragment.current = new URLSearchParams();
        const notices: Partial<Record<Action, string>> = {
          register: "Account created. Sign in below with your new password.",
          logout: "Signed out.",
          "forgot-password": "If your account is eligible, check your email for a reset link.",
          "reset-password": "Password changed. Sign in with your new password.",
        };
        change("login", notices[action]);
      }
    } catch (reason) {
      if (reason instanceof SessionExpired) { setUser(null); setMode("login"); }
      setError(reason instanceof SessionExpired || (reason instanceof Error && reason.constructor === Error)
        ? reason.message : "Could not complete this request. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (mode === "reset-password") {
      fields.uid = fragment.current.get("uid") || "";
      fields.token = fragment.current.get("token") || "";
    }
    for (const name of ["email", "first_name", "last_name"]) {
      if (name in fields) fields[name] = fields[name].trim();
    }
    void run(mode, fields);
  }

  function edited() {
    setError("");
    setMessage("Unsaved changes");
  }

  if (user && !editing && !verify && !loading) {
    return <Discover user={user} message={error || message}
      requested={requested}
      logout={() => run("logout")} edit={() => {setEditing(true); setMessage("");}}/>;
  }
  const reset = mode === "reset-password";
  const login = mode === "login";
  return (
    <main className={styles.page}>
      <Image src="/trips/coast.webp" alt="A dhow sailing off Diani Beach" width={1536} height={1024}
        sizes="(max-width: 720px) 100vw, 48vw" className={styles.photo} />
      <section>
        <Link href="/" aria-label="Gather home"><Brand /></Link>
        {loading ? <p role="status">Checking your session…</p> : offline ? <>
          <h1>Account service unavailable</h1>
          <p role="alert">We couldn’t connect to Gather. Your account details haven’t changed.</p>
          <button className="primary" onClick={() => {
            setOffline(false);
            setLoading(true);
            setAttempt(value => value + 1);
          }}>Reconnect</button>
        </> : <>
          <h1>{titles[mode]}</h1>
          {verify && !user && <p>Sign in with the account that received this verification link.</p>}
          {!user && message && <p role="status">{message}</p>}
          {!user && error && <p role="alert">{error}</p>}
          <fieldset disabled={busy || processing} aria-busy={busy || processing}>
            {user && <>
              {!verify && <button className="text-btn" onClick={() => {setEditing(false);setMessage("");}}>← Back to discovery</button>}
              <Link className="secondary" href="/my-trips">My private trips</Link>
              <p>{user.email} · {user.is_email_verified ? "Verified" : "Unverified"}</p>
              {!user.is_email_verified && <div className={styles.row}>
                {verify && <button className="primary" onClick={() => run("verify-email", {token: fragment.current.get("token") || ""})}>Verify email</button>}
                <button className="text-btn" onClick={() => run("resend-verification")}>Resend verification</button>
              </div>}
            </>}
            <form key={mode + revision} className="stack-form" onSubmit={submit}
              onChange={event => { if (user && event.target.getAttribute("type") !== "file") edited(); }}>
              {user && <ProfilePhoto initial={user.avatar} initials={(user.first_name.charAt(0) + user.last_name.charAt(0)).toUpperCase()}
                onEdit={edited} onProcessing={setProcessing}/>}
              {(mode === "register" || user) && <>
                <label>First name<input required name="first_name" autoComplete="given-name" maxLength={150} defaultValue={user?.first_name} /></label>
                <label>Last name<input required name="last_name" autoComplete="family-name" maxLength={150} defaultValue={user?.last_name} /></label>
              </>}
              {user ? <label>Bio<textarea name="bio" maxLength={500} defaultValue={user.bio} /></label> :
                !reset && <label>Email<input required type="email" name="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete={login ? "username" : "email"} maxLength={254} /></label>}
              {!user && mode !== "forgot-password" && <div className={styles.password}>
                <label htmlFor="account-password">{reset ? "New password" : "Password"}</label>
                <button className="text-btn" type="button" aria-controls="account-password"
                  onClick={() => setVisible(value => !value)}>{visible ? "Hide password" : "Show password"}</button>
                <input id="account-password" required type={visible ? "text" : "password"} name={reset ? "new_password" : "password"} minLength={login ? 1 : 12} maxLength={128} autoComplete={login ? "current-password" : "new-password"} />
              </div>}
              {(mode === "register" || reset) && <small>Use at least 12 characters. Avoid common passwords and anything similar to your name or email.</small>}
              {reset && <label>Confirm password<input required type="password" name="confirm_password" autoComplete="new-password" maxLength={128} /></label>}
              {user && error && <p role="alert">{error}</p>}
              {user && <div role="status">{processing ? "Preparing photo…" : message}</div>}
              <button className="primary">{busy ? "Please wait…" : user ? "Save profile" : titles[mode]}</button>
            </form>
            <div className={styles.row}>
              {user ? <button className="text-btn" onClick={() => run("logout")}>Sign out</button> :
                login ? <>
                  <button className="text-btn" onClick={() => change("register")}>Create account</button>
                  <button className="text-btn" onClick={() => change("forgot-password")}>Forgot password?</button>
                </> : mode === "register" ? <>
                  <button className="text-btn" onClick={() => change("login")}>Sign in instead</button>
                  <button className="text-btn" onClick={() => change("forgot-password")}>Forgot password?</button>
                </> : <button className="text-btn" onClick={() => change(reset ? "forgot-password" : "login")}>{reset ? "Request another link" : "Back to sign in"}</button>}
            </div>
          </fieldset>
        </>}
        <Link className="text-btn" href="/demo">Explore the travel demo</Link>
      </section>
    </main>
  );
}

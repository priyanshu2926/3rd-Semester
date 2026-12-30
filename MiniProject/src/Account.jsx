import { api } from "./api";
import React, { useState } from "react";
import { Link, useLocation, Navigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Users,
  ShieldCheck,
  Check,
  Mail,
  LockKeyhole,
  UserRound,
} from "lucide-react";
const roles = {
  Student: [GraduationCap, "Find events and keep track of your registrations."],
  Club: [Users, "Publish events and manage your guest list."],
  Admin: [ShieldCheck, "Manage events, accounts and clubs across campus."],
};
const clean = (s) => s.trim().toLowerCase();
export function Auth({ clubs, profile, refresh }) {
  const loc = useLocation(),
    signup = loc.pathname === "/signup";
  const [role, choose] = useState(
    roles[loc.state?.role] && !(signup && loc.state.role === "Admin")
      ? loc.state.role
      : "Student",
  );
  const [err, error] = useState({}),
    [busy, wait] = useState(false),
    [show, reveal] = useState(false);
  const [fields, edit] = useState({
    name: "",
    email: "",
    password: "",
    confirmation: "",
    club: "",
    remember: false,
  });
  const back = loc.state?.back;
  const after = (r) =>
    r === "Student"
      ? back?.startsWith("/admin")
        ? "/dashboard"
        : back || "/dashboard"
      : back === "/notifications"
        ? back
        : "/admin";
  if (profile) return <Navigate to={after(profile.role)} replace />;
  const change = (key, val) => {
    edit({ ...fields, [key]: val });
    error({ ...err, [key]: null, form: null });
  };
  async function submit(event) {
    event.preventDefault();
    const f = fields,
      email = clean(f.email),
      issues = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      issues.email = "Enter a valid email address.";
    if (!f.password) issues.password = "Enter your password.";
    if (signup) {
      if (!f.name.trim()) issues.name = "Enter your name.";
      if (f.password.trim().length < 8)
        issues.password = "Use at least 8 characters.";
      if (f.password !== f.confirmation)
        issues.confirmation = "Passwords don’t match.";
      if (role === "Club" && !clubs.includes(f.club))
        issues.club = "Choose the club you represent.";
    }
    if (Object.keys(issues).length) {
      error(issues);
      document.getElementById(Object.keys(issues)[0])?.focus();
      return;
    }
    wait(true);
    try {
      const result = await api(
        signup ? "/auth/signup" : "/auth/login",
        "POST",
        {
          role,
          email,
          password: f.password,
          name: f.name,
          club: f.club,
          remember: f.remember,
        },
      );
      if (result.pending) {
        error({
          form: "Request submitted. Log in after an administrator approves your club access.",
        });
        return;
      }
      await refresh();
    } catch (err) {
      error({ form: err.message });
    } finally {
      wait(false);
    }
  }
  function field(key, title, Icon, placeholder) {
    const secret = key === "password" || key === "confirmation";
    return (
      <div className="inputGroup">
        <label htmlFor={key}>{title}</label>
        <div className="fieldBox">
          <Icon size={18} />
          <input
            id={key}
            name={key}
            type={
              secret && !show ? "password" : key === "email" ? "email" : "text"
            }
            maxLength={200}
            autoComplete={
              secret
                ? signup
                  ? "new-password"
                  : "current-password"
                : key === "email"
                  ? "username"
                  : "name"
            }
            placeholder={placeholder}
            value={fields[key]}
            onChange={(e) => change(key, e.target.value)}
            required
            aria-invalid={!!err[key]}
            aria-describedby={err[key] ? key + "Err" : undefined}
          />
          {key === "password" && (
            <button
              type="button"
              aria-label={show ? "Hide passwords" : "Show passwords"}
              onClick={() => reveal(!show)}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
          {key === "confirmation" &&
            fields.confirmation &&
            fields.password === fields.confirmation && <Check size={18} />}
        </div>
        {err[key] && (
          <small role="alert" id={key + "Err"}>
            {err[key]}
          </small>
        )}
      </div>
    );
  }
  return (
    <div className="accountPage">
      <section
        className="authArt"
        style={{
          backgroundImage:
            "linear-gradient(0deg,#29071ef0,transparent 78%),url(/images/" +
            (role === "Student"
              ? "students"
              : role === "Club"
                ? "concert"
                : "campus") +
            ".webp)",
        }}
      >
        <h2>
          More than
          <br />
          <em>classes.</em>
        </h2>
        <p>Your campus. Your community.</p>
      </section>
      <section className="authBody">
        <h1>{signup ? "Create your account." : "Welcome back."}</h1>
        <div className="switch rolePick" role="group" aria-label="Account type">
          {Object.entries(roles)
            .filter(([r]) => !signup || r !== "Admin")
            .map(([r, [Icon]]) => (
              <button
                key={r}
                disabled={busy}
                aria-pressed={role === r}
                onClick={() => {
                  choose(r);
                  error({});
                  reveal(false);
                }}
              >
                <Icon size={17} />
                {r}
              </button>
            ))}
        </div>
        <p className="subtle">{roles[role][1]}</p>
        <form noValidate onSubmit={submit}>
          {signup && field("name", "Full name", UserRound, "Your full name")}
          {signup && role === "Club" && (
            <div className="inputGroup">
              <label htmlFor="club">Club</label>
              <select
                required
                id="club"
                value={fields.club}
                onChange={(e) => change("club", e.target.value)}
              >
                <option value="">Choose a club</option>
                {clubs.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              {err.club && <small role="alert">{err.club}</small>}
            </div>
          )}
          {field(
            "email",
            role === "Club" ? "Club email" : "Email address",
            Mail,
            "you@college.edu",
          )}
          {field(
            "password",
            "Password",
            LockKeyhole,
            signup ? "At least 8 characters" : "Enter your password",
          )}
          {signup &&
            field(
              "confirmation",
              "Confirm password",
              LockKeyhole,
              "Repeat your password",
            )}
          <label className="remember">
            <input
              type="checkbox"
              checked={fields.remember}
              onChange={(e) => change("remember", e.target.checked)}
            />
            Keep me signed in on this device
          </label>
          {err.form && <p role="alert">{err.form}</p>}
          <button className="btn" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Log in"}{" "}
            <ArrowRight size={18} />
          </button>
        </form>
        <p className="alternative">
          {signup ? "Already have an account?" : "New to EventHive?"}{" "}
          <Link to={signup ? "/login" : "/signup"} state={{ role, back }}>
            {signup ? "Log in" : "Sign up"}
          </Link>
        </p>
        {signup && role === "Club" && (
          <p className="localNote">
            An administrator must approve club access.
          </p>
        )}
      </section>
    </div>
  );
}
export function Profile({ profile, change, leave }) {
  const [err, error] = useState("");
  if (!profile) return <Navigate to="/login" replace />;
  return (
    <div className="inner">
      <div className="pageTop">
        <h1>
          Your <em>profile.</em>
        </h1>
        <button className="btn outline" onClick={leave}>
          Log out
        </button>
      </div>
      <div className="cards">
        <form
          className="tile form"
          onSubmit={(e) => {
            e.preventDefault();
            let name = new FormData(e.currentTarget).get("name").trim();
            if (!name) return error("Enter a name.");
            error("");
            change("/profile", "PATCH", { name }, "Profile saved");
          }}
        >
          <h2>{profile.role} account</h2>
          <label>
            Name
            <input required name="name" defaultValue={profile.name} />
          </label>
          <p>{profile.email}</p>
          {profile.club && <p>{profile.club}</p>}
          {err && <p role="alert">{err}</p>}
          <button className="btn">Save changes</button>
        </form>
        <aside className="tile yellow profileMenu">
          <h2>My EventHive</h2>
          <Link to={profile.role === "Student" ? "/dashboard" : "/admin"}>
            {profile.role} dashboard <ArrowRight />
          </Link>
          <Link to="/notifications">
            Notifications <ArrowRight />
          </Link>
          <Link to="/calendar">
            Calendar <ArrowRight />
          </Link>
        </aside>
      </div>
    </div>
  );
}

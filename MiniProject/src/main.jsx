import Calendar, { SaveDate, iso, chronological } from "./Calendar";
import Inbox, { feed } from "./Inbox";
import { Auth, Profile } from "./Account";

import "@fontsource-variable/dm-sans";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";
import {
  Search,
  Bell,
  User,
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  Users,
  Ticket,
  Megaphone,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { api } from "./api";
import "./style.css";
import "./updates.css";
const img = (n) => `/images/${n}.webp`;
function App({ initial }) {
  const [state, setState] = useState(initial);
  const {
    profile,
    events,
    accounts,
    clubs,
    profiles,
    bookings,
    messages,
    states,
  } = state;
  const session = profile?.id;
  const toast = React.useRef();
  const [modal, setModal] = useState(null);
  const nav = useNavigate(),
    loc = useLocation();
  const role = profile?.role,
    manager = role === "Club" || role === "Admin",
    canManage = (e) =>
      role === "Admin" || (role === "Club" && e.club === profile.club),
    visible = events.filter(
      (e) =>
        e.status === "Published" ||
        e.status === "Completed" ||
        e.status === "Ongoing",
    ),
    regs = bookings
      .filter((b) => b.user === session && b.status === "Active")
      .map((b) => b.event),
    managed = events.filter(canManage),
    roster = bookings.filter(
      (b) => b.status === "Active" && managed.some((e) => e.id === b.event),
    );
  const timeline = [...visible].sort(chronological);
  const items = feed(messages, session, states, visible);
  const unread = items.filter((n) => !n.archived && !n.read).length;
  const timer = React.useRef();
  function notify(t) {
    clearTimeout(timer.current);
    toast.current.textContent = t;
    toast.current.hidden = false;
    timer.current = setTimeout(() => {
      toast.current.hidden = true;
    }, 3500);
  }
  async function refresh() {
    setState(await api("/state"));
  }
  async function change(path, method, body = {}, message) {
    try {
      const result = await api(path, method, body);
      await refresh();
      if (message) notify(message);
      return result;
    } catch (err) {
      notify(err.message);
      return null;
    }
  }
  function updateInbox(list, patch) {
    if (!session) {
      const next = { ...states };
      for (const n of list)
        next["guest:" + n.id] = { ...next["guest:" + n.id], ...patch };
      setState({ ...state, states: next });
    } else if (list.length)
      change("/inbox", "PATCH", { ids: list.map((n) => n.id), patch });
  }
  function mark(b, index, present) {
    change("/events/" + b.event + "/bookings/" + b.id, "PATCH", {
      index,
      present,
    });
  }
  async function leave() {
    if (await change("/auth/logout", "POST"))
      nav("/login", { replace: true, state: { role } });
  }
  const auth = <Auth key={loc.pathname} {...{ profile, clubs, refresh }} />;
  const calendarProps = { profile, events: timeline, regs };
  React.useEffect(() => {
    window.scrollTo(0, 0);
    setModal(null);
  }, [loc.pathname]);
  function register(e) {
    if (!profile) {
      nav("/login", { state: { back: loc.pathname } });
      return;
    }
    if (role !== "Student") {
      notify("Use a Student account to register");
      return;
    }
    setModal(e);
  }
  function confirm(ev) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget),
      members = [
        profile.name,
        ...(modal.mode === "Team"
          ? String(f.get("members"))
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean)
          : []),
      ];
    if (
      modal.mode === "Team" &&
      (members.length < 2 || !String(f.get("team")).trim())
    )
      return notify("Add a team name and one teammate.");
    change(
      "/events/" + modal.id + "/bookings",
      "POST",
      { team: f.get("team"), teammates: members.slice(1) },
      "Registration confirmed",
    ).then((result) => {
      if (result) setModal(null);
    });
  }
  function EventList({ items = visible }) {
    return (
      <div>
        {items.length ? (
          items.map((e) => (
            <Link className="eventrow" key={e.id} to={"/events/" + e.id}>
              <span className="date">
                {e.date.slice(-2)}
                <small>
                  {new Date(e.date + "T12:00")
                    .toLocaleString("en", { month: "short" })
                    .toUpperCase()}
                </small>
              </span>
              <span>
                <strong>{e.title}</strong>
                <small>
                  {e.category} · {e.time}
                </small>
              </span>
              <ArrowRight size={20} />
            </Link>
          ))
        ) : (
          <p>No events to display.</p>
        )}
      </div>
    );
  }
  function Home() {
    const featured = visible[0];
    return (
      <div className="home">
        <section className="hero">
          <small>CAMPUS LIFE — EVENTS / CLUBS / COMMUNITY</small>
          <h1>
            More
            <br />
            Than
            <br />
            <em>Classes.</em>
          </h1>
          <p>
            Discover events, explore communities and make the most of your
            college life.
          </p>
          <div className="actions">
            <Link className="btn" to="/events">
              Explore Events <ArrowUpRight size={17} />
            </Link>
            <Link className="btn outline" to="/clubs">
              Explore Clubs
            </Link>
          </div>
          <p className="subtle">Your campus. Your community.</p>
        </section>
        <Link
          to={featured ? "/events/" + featured.id : "/events"}
          className="tile featured"
          style={{
            backgroundImage: `linear-gradient(0deg,#130c15ed,transparent 85%),url(${img("concert")})`,
          }}
        >
          <small>FEATURED EVENT</small>
          <div>
            <h2>{featured?.title || "Explore campus events"}</h2>
            <p>{featured?.description}</p>
            <span className="square">
              <ArrowRight />
            </span>
          </div>
        </Link>
        <div className="side">
          <Calendar {...calendarProps} />
          <section className="tile yellow">
            <Link to="/notifications">
              <h2>
                <Megaphone /> Announcements
              </h2>
              <ul>
                {items
                  .filter((n) => !n.archived)
                  .slice(0, 3)
                  .map((n) => (
                    <li key={n.id}>{n.title || n.text}</li>
                  ))}
              </ul>
              {!items.some((n) => !n.archived) && <p>Open notifications →</p>}
            </Link>
          </section>
        </div>
        <div
          className="tile photo students"
          style={{ backgroundImage: `url(${img("students")})` }}
          role="img"
          aria-label="Students on campus"
        />
        <Link to="/clubs" className="tile club">
          <small>FEATURED CLUB</small>
          <h2>
            Photography
            <br />
            Club
          </h2>
          <p>Capture campus life, events and everything in between.</p>
          <span className="square">
            <ArrowRight />
          </span>
        </Link>
        <section className="tile quick">
          <h2>Quick Actions</h2>
          <div>
            {[
              [
                CalendarDays,
                manager ? "Create Event" : "Calendar",
                manager ? "/admin/create" : "/calendar",
              ],
              [Users, "Find a Club", "/clubs"],
              [
                Ticket,
                manager ? "Dashboard" : "My Registrations",
                manager ? "/admin" : "/registrations",
              ],
              [User, "My Profile", "/profile"],
            ].map(([Icon, t, path]) => (
              <Link key={t} to={path}>
                <Icon />
                <span>{t}</span>
              </Link>
            ))}
          </div>
        </section>
        <section className="tile yellow stats">
          {[
            [clubs.length, "Active Clubs"],
            [events.length, "Listed Events"],
            [regs.length, "Your Registrations"],
          ].map(([n, t]) => (
            <div key={t}>
              <strong>{n}</strong>
              {t}
            </div>
          ))}
        </section>
        <section className="tile upcoming">
          <div className="between">
            <h2>Upcoming Events</h2>
            <Link to="/events">View all ↗</Link>
          </div>
          <EventList items={visible.slice(1, 4)} />
        </section>
        <div
          className="tile photo banner"
          style={{ backgroundImage: `url(${img("campus")})` }}
        >
          <h2>
            <mark>
              Your Campus.
              <br />
              Your Events.
              <br />
              Your Story.
            </mark>
          </h2>
        </div>
      </div>
    );
  }
  function Discovery() {
    const [q, Q] = useState(new URLSearchParams(loc.search).get("q") || ""),
      [cat, C] = useState("All");
    const list = visible.filter(
      (e) =>
        (cat === "All" || e.category === cat) &&
        e.title.toLowerCase().includes(q.toLowerCase()),
    );
    return (
      <>
        <h1 className="pageTitle">Discover events.</h1>
        <div className="filters">
          <input
            aria-label="Search events"
            placeholder="Search events"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <select
            aria-label="Category"
            value={cat}
            onChange={(e) => C(e.target.value)}
          >
            {["All", ...new Set(events.map((e) => e.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="cards">
          {list.map((e) => (
            <Link className="tile eventcard" key={e.id} to={"/events/" + e.id}>
              <img src={img(e.image)} alt="" />
              <small>
                {e.category} · {e.date}
              </small>
              <h2>{e.title}</h2>
              <p>
                {e.venue} · {e.time}
              </p>
            </Link>
          ))}
        </div>
        {!list.length && <p>No matching events.</p>}
      </>
    );
  }
  function Detail() {
    const { id } = useParams(),
      e = visible.find((e) => e.id === id);
    return e ? (
      <div className="detail">
        <img src={img(e.image)} alt="" />
        <section>
          <small>{e.category}</small>
          <h1 className="pageTitle">{e.title}</h1>
          <p>{e.description}</p>
          <p>
            {e.date} · {e.time} · {e.venue}
          </p>
          <p>
            {e.club} · {e.mode} ·{" "}
            {Number(e.price) ? `₹${e.price} per person` : "Free"} · {e.capacity}{" "}
            seats
          </p>
          <div className="actions">
            <SaveDate event={e} />
            <Link className="textLink" to={"/calendar?date=" + e.date}>
              View date ↗
            </Link>
          </div>
          {manager ? (
            <Link className="btn" to="/admin">
              Dashboard
            </Link>
          ) : (
            <button
              className="btn"
              disabled={
                regs.includes(id) ||
                e.status !== "Published" ||
                e.deadline < iso(new Date())
              }
              onClick={() => register(e)}
            >
              {regs.includes(id)
                ? "Registered"
                : e.status !== "Published" || e.deadline < iso(new Date())
                  ? "Registration closed"
                  : "Register now"}
            </button>
          )}
        </section>
      </div>
    ) : (
      <p>Event not found.</p>
    );
  }
  function Guard() {
    const organizer = loc.pathname.startsWith("/admin");
    return (
      <section className="tile locked">
        <h2>{profile ? "Access restricted." : "Log in to continue."}</h2>
        {profile ? (
          <Link className="btn" to={manager ? "/admin" : "/dashboard"}>
            Back to dashboard
          </Link>
        ) : (
          <Link
            className="btn"
            to="/login"
            state={{ role: organizer ? "Club" : "Student", back: loc.pathname }}
          >
            Log in
          </Link>
        )}
      </section>
    );
  }
  function EventForm() {
    const { id } = useParams(),
      old = events.find((e) => e.id === id);
    if (!manager || (id && (!old || !canManage(old)))) return <Guard />;
    return (
      <>
        <h1 className="pageTitle">{old ? "Edit" : "Create"} event.</h1>
        <form
          className="form tile"
          onSubmit={(ev) => {
            ev.preventDefault();
            const data = Object.fromEntries(new FormData(ev.currentTarget));
            const item = {
              ...data,
              club: role === "Club" ? profile.club : data.club,

              image: data.image || "students",
            };
            if (item.deadline > item.date)
              return notify(
                "The registration deadline must be on or before the event.",
              );
            change(
              old ? "/events/" + id : "/events",
              old ? "PUT" : "POST",
              item,
              "Event saved",
            ).then((result) => {
              if (result) nav("/admin/events");
            });
          }}
        >
          {[
            "title",
            "category",
            "date",
            "time",
            "venue",
            "description",
            "deadline",
            "capacity",
            "price",
          ].map((k) => (
            <label key={k}>
              {k}
              <input
                required
                name={k}
                min={k === "capacity" ? 1 : k === "price" ? 0 : undefined}
                pattern={
                  k === "time"
                    ? "([01]?[0-9]|2[0-3]):[0-5][0-9]|(0?[1-9]|1[0-2]):[0-5][0-9] ?[AaPp][Mm]"
                    : undefined
                }
                title={k === "time" ? "Use 14:30 or 2:30 PM" : undefined}
                placeholder={k === "time" ? "2:30 PM" : undefined}
                type={
                  ["date", "deadline"].includes(k)
                    ? "date"
                    : ["capacity", "price"].includes(k)
                      ? "number"
                      : "text"
                }
                defaultValue={
                  old?.[k] ?? (k === "capacity" ? 100 : k === "price" ? 0 : "")
                }
              />
            </label>
          ))}
          {role === "Admin" && (
            <label>
              Club
              <select name="club" defaultValue={old?.club}>
                {clubs.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          {[
            ["mode", ["Individual", "Team"]],
            [
              "status",
              ["Published", "Draft", "Ongoing", "Completed", "Cancelled"],
            ],
            ["image", ["students", "concert", "camera", "campus"]],
          ].map(([k, opts]) => (
            <label key={k}>
              {k}
              <select name={k} defaultValue={old?.[k]}>
                {opts.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          ))}
          <button className="btn">Save event</button>
        </form>
      </>
    );
  }
  function Admin() {
    const page = loc.pathname.split("/")[2] || "dashboard";
    const [q, Q] = useState(""),
      [filter, F] = useState("");
    if (!manager) return <Guard />;
    const pages = [
      "dashboard",
      "events",
      "registrations",
      "attendance",
      "analytics",
      "create",
      ...(role === "Admin" ? ["clubs", "users"] : ["club-profile"]),
    ];
    return (
      <>
        <h1 className="pageTitle">
          {role} / {page}
        </h1>
        <nav className="adminnav">
          {pages.map((p) => (
            <Link key={p} to={"/admin/" + p}>
              {p}
            </Link>
          ))}
        </nav>
        {["dashboard", "analytics"].includes(page) ? (
          <div className="cards">
            {[
              [managed.length, "Events"],
              [
                roster.reduce((n, b) => n + b.members.length, 0),
                "Participants",
              ],
              [roster.reduce((n, b) => n + b.present.length, 0), "Present"],
              ["₹" + roster.reduce((n, b) => n + b.paid, 0), "Demo revenue"],
            ].map(([v, t]) => (
              <section key={t} className="tile yellow">
                <h1>{v}</h1>
                {t}
              </section>
            ))}
          </div>
        ) : page === "events" ? (
          <section className="tile">
            {managed.map((e) => (
              <div className="between eventrow" key={e.id}>
                <strong>
                  {e.title} · {e.status}
                </strong>
                <Link to={"/admin/edit/" + e.id}>Edit</Link>
                <button
                  onClick={() => {
                    if (window.confirm("Delete this event?")) {
                      change("/events/" + e.id, "DELETE", {}, "Event removed");
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </section>
        ) : page === "users" && role === "Admin" ? (
          <section className="tile">
            {accounts.map((a) => (
              <div className="eventrow" key={a.id}>
                <span>
                  {a.name} · {a.email}
                </span>
                <strong>{a.role}</strong>
                {a.role === "Club" && (
                  <select
                    value={a.club}
                    onChange={(e) =>
                      change("/users/" + a.id, "PATCH", {
                        club: e.target.value,
                      })
                    }
                  >
                    {clubs.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                )}
                {a.pending && (
                  <button
                    onClick={() =>
                      change(
                        "/users/" + a.id,
                        "PATCH",
                        { club: a.club, approve: true },
                        "Club access approved",
                      )
                    }
                  >
                    Approve club access
                  </button>
                )}
                {a.id !== session && (
                  <button
                    onClick={() =>
                      window.confirm(
                        "Remove this account and its registrations?",
                      ) && change("/users/" + a.id, "DELETE")
                    }
                  >
                    Remove account
                  </button>
                )}
              </div>
            ))}
          </section>
        ) : page === "clubs" && role === "Admin" ? (
          <section className="tile">
            <form
              className="filters"
              onSubmit={(e) => {
                e.preventDefault();
                let c = new FormData(e.currentTarget).get("club").trim();
                if (c && !clubs.includes(c))
                  change("/clubs", "POST", { name: c }, "Club created");
                e.currentTarget.reset();
              }}
            >
              <input name="club" required placeholder="New club name" />
              <button className="btn">Create club</button>
            </form>
            {clubs.map((c) => (
              <p key={c} className="eventrow">
                {c}
              </p>
            ))}
          </section>
        ) : page === "club-profile" && role === "Club" ? (
          <form
            className="tile form"
            onSubmit={(e) => {
              e.preventDefault();
              change(
                "/clubs/mine",
                "PUT",
                Object.fromEntries(new FormData(e.currentTarget)),
                "Club profile saved",
              );
            }}
          >
            <h2>{profile.club}</h2>
            {["description", "contact", "website"].map((k) => (
              <label key={k}>
                {k}
                <input
                  name={k}
                  defaultValue={profiles[profile.club]?.[k] || ""}
                />
              </label>
            ))}
            <button className="btn">Save profile</button>
          </form>
        ) : ["attendance", "registrations"].includes(page) ? (
          <section className="tile">
            <div className="filters">
              <input
                placeholder="Search participants"
                value={q}
                onChange={(e) => Q(e.target.value)}
              />
              <select value={filter} onChange={(e) => F(e.target.value)}>
                <option value="">All events</option>
                {managed.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
            {roster
              .filter((b) => !filter || b.event === filter)
              .flatMap((b) =>
                b.members.map(
                  (m, i) =>
                    m.toLowerCase().includes(q.toLowerCase()) && (
                      <div className="eventrow" key={b.id + i}>
                        <span>
                          {m} {b.team && " · " + b.team}
                        </span>
                        <strong>
                          {events.find((e) => e.id === b.event)?.title}
                        </strong>
                        {page === "attendance" && (
                          <label>
                            <input
                              type="checkbox"
                              checked={b.present.includes(i)}
                              onChange={(e) => mark(b, i, e.target.checked)}
                            />{" "}
                            Present
                          </label>
                        )}
                      </div>
                    ),
                ),
              )}
            {!roster.length && "No registrations yet."}
          </section>
        ) : (
          <Guard />
        )}
      </>
    );
  }
  function ClubDetail() {
    const { id } = useParams();
    const c = clubs.find((x) => x === id);
    return c ? (
      <>
        <h1 className="pageTitle">{c}</h1>
        <section className="tile">
          <p>
            {profiles[c]?.description ||
              "Discover events hosted by this campus club."}
          </p>
          <p>{profiles[c]?.contact}</p>
          <p>{profiles[c]?.website}</p>
          <EventList items={visible.filter((e) => e.club === c)} />
        </section>
      </>
    ) : (
      <p>Club not found.</p>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <Link className="brand" to="/">
          EventHive<span>.</span>
        </Link>
        <span className="tagline">College Event Management System</span>
        <nav>
          {[
            ["Discover", "/"],
            ["Events", "/events"],
            ["Clubs", "/clubs"],
            ["Calendar", "/calendar"],
          ].map(([t, p]) => (
            <NavLink end={p === "/"} key={p} to={p}>
              {t}
            </NavLink>
          ))}
        </nav>
        <div className="headericons">
          <Link aria-label="Search" to="/events">
            <Search />
          </Link>
          <Link
            className="bellIcon"
            aria-label={"Notifications, " + unread + " unread"}
            to="/notifications"
          >
            <Bell />
            {unread > 0 && <b>{unread > 99 ? "99+" : unread}</b>}
          </Link>
          {profile ? (
            <Link className="avatar" aria-label="Profile" to="/profile">
              {profile.name.trim()[0]?.toUpperCase() || <User />}
            </Link>
          ) : (
            <Link className="signIn" to="/login">
              Log in
            </Link>
          )}
        </div>
      </header>
      <main>
        <motion.div
          key={loc.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<Discovery />} />
            <Route path="/events/:id" element={<Detail />} />
            <Route
              path="/calendar"
              element={<Calendar large {...calendarProps} />}
            />
            <Route
              path="/clubs"
              element={
                <>
                  <h1 className="pageTitle">Find your people.</h1>
                  <div className="cards">
                    {clubs.map((c, i) => (
                      <section className="tile eventcard" key={c}>
                        <img
                          src={img(i === 0 ? "camera" : "students")}
                          alt=""
                        />
                        <h2>{c}</h2>
                        <Link
                          className="btn"
                          to={"/clubs/" + encodeURIComponent(c)}
                        >
                          Explore club
                        </Link>
                      </section>
                    ))}
                  </div>
                </>
              }
            />
            <Route path="/clubs/:id" element={<ClubDetail />} />
            <Route
              path="/registrations"
              element={
                profile ? (
                  <>
                    <h1 className="pageTitle">My registrations.</h1>
                    <section className="tile">
                      {!bookings.some((b) => b.user === session) && (
                        <Link to="/events">
                          No registrations yet. Explore events →
                        </Link>
                      )}
                      {bookings
                        .filter((b) => b.user === session)
                        .map((b) => (
                          <div className="eventrow" key={b.id}>
                            <span>
                              {events.find((e) => e.id === b.event)?.title ||
                                "Removed event"}{" "}
                              ·{" "}
                              {events.find((e) => e.id === b.event)?.status ===
                              "Cancelled"
                                ? "Event cancelled"
                                : b.status}{" "}
                              · {b.members.join(", ")} · {b.present.length}{" "}
                              attended
                            </span>
                            {b.status === "Active" && !b.present.length && (
                              <button
                                onClick={() => {
                                  change(
                                    "/events/" + b.event + "/bookings/" + b.id,
                                    "DELETE",
                                    {},
                                    "Registration cancelled",
                                  );
                                }}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        ))}
                    </section>
                  </>
                ) : (
                  <Guard />
                )
              }
            />
            <Route
              path="/dashboard"
              element={
                profile ? (
                  <>
                    <h1 className="pageTitle">Hello, {profile.name}.</h1>
                    <section className="tile">
                      <h2>Your events</h2>
                      <EventList
                        items={events.filter((e) => regs.includes(e.id))}
                      />
                      <Link to="/registrations">Manage registrations</Link>
                    </section>
                  </>
                ) : (
                  <Guard />
                )
              }
            />
            <Route
              path="/notifications"
              element={<Inbox {...{ items, profile }} update={updateInbox} />}
            />
            <Route
              path="/profile"
              element={<Profile {...{ profile, change, leave }} />}
            />
            <Route path="/login" element={auth} />
            <Route path="/signup" element={auth} />
            <Route path="/admin/create" element={<EventForm />} />
            <Route path="/admin/edit/:id" element={<EventForm />} />
            <Route path="/admin/*" element={<Admin />} />
            <Route
              path="*"
              element={
                <p>
                  Page not found. <Link to="/">Return home</Link>
                </p>
              }
            />
          </Routes>
        </motion.div>
      </main>
      <footer>
        {profile ? (
          <>
            <Link to={manager ? "/admin" : "/dashboard"}>{role} dashboard</Link>
            <Link to="/profile">Profile</Link>
            <button onClick={leave}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/signup">Sign up</Link>
          </>
        )}
        <span>EventHive</span>
      </footer>
      <div role="status" ref={toast} hidden className="toast" />
      {modal && (
        <div className="overlay" onClick={() => setModal(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Confirm registration"
            className="tile modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Register for {modal.title}?</h2>
            <p>
              {modal.date} · {modal.venue}
            </p>
            <form className="form" onSubmit={confirm}>
              {modal.mode === "Team" && (
                <>
                  <label>
                    Team name
                    <input name="team" required />
                  </label>
                  <label>
                    Teammate names (comma separated)
                    <input name="members" required />
                  </label>
                </>
              )}
              {Number(modal.price) > 0 && (
                <p>
                  Demo payment: ₹{modal.price} per participant. No real charge.
                </p>
              )}
              <button className="btn">Confirm registration</button>
              <button type="button" onClick={() => setModal(null)}>
                Cancel
              </button>
            </form>
          </section>
        </div>
      )}
    </MotionConfig>
  );
}
const root = createRoot(document.getElementById("root"));
api("/state")
  .then((initial) =>
    root.render(
      <BrowserRouter>
        <App initial={initial} />
      </BrowserRouter>,
    ),
  )
  .catch(() =>
    root.render(
      <section className="tile" role="alert">
        <h2>EventHive is offline</h2>
        <p>Check that MongoDB and the backend are running.</p>
        <button className="btn" onClick={() => location.reload()}>
          Retry
        </button>
      </section>,
    ),
  );

import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  CheckCheck,
  Mail,
  MailOpen,
  Bell,
  Ticket,
  CalendarDays,
  Megaphone,
  ArrowUpRight,
  Users,
} from "lucide-react";
const icons = {
  Campus: Megaphone,
  Registration: Ticket,
  Event: CalendarDays,
  Attendance: Users,
};
export function feed(messages, session, states, events) {
  const campus = [
    {
      id: "campus-fest",
      title: "Cultural Fest registration is open",
      text: "See the line-up and reserve a place at the main auditorium.",
      event: "fest",
      to: "/events/fest",
    },
    {
      id: "campus-clubs",
      title: "Meet the clubs on campus",
      text: "Explore club profiles and discover their upcoming events.",
      to: "/clubs",
    },
    {
      id: "campus-calendar",
      title: "Plan your month",
      text: "Switch to the agenda view to see events in order and save dates to your calendar.",
      to: "/calendar?view=agenda",
    },
  ].filter(
    (n) =>
      !n.event ||
      events.some(
        (e) =>
          e.id === n.event &&
          e.status === "Published" &&
          e.deadline >= new Date().toLocaleDateString("sv-SE"),
      ),
  );
  const own = messages
    .filter((m) => m.user === session)
    .slice()
    .reverse();
  return [...own, ...campus].map((n) => ({
    kind: "Campus",
    ...n,
    to:
      n.to?.startsWith("/events/") &&
      !events.some((e) => n.to === "/events/" + e.id)
        ? "/events"
        : n.to,
    ...states[(session || "guest") + ":" + n.id],
  }));
}
export default function Inbox({ items, update, profile }) {
  const [tab, pick] = useState("All");
  const active = items.filter((n) => !n.archived),
    unread = active.filter((n) => !n.read);
  const list =
    tab === "Archived"
      ? items.filter((n) => n.archived)
      : tab === "Unread"
        ? unread
        : tab === "All"
          ? active
          : active.filter((n) =>
              tab === "Campus" ? n.kind === "Campus" : n.kind !== "Campus",
            );
  return (
    <div className="inner inbox">
      <div className="pageTop">
        <h1>
          Notifications<em>.</em>
        </h1>
        <button
          className="btn outline"
          disabled={!unread.length}
          onClick={() => update(unread, { read: true })}
        >
          <CheckCheck size={18} />
          Mark all as read
        </button>
      </div>
      <div className="inboxGrid">
        <aside>
          <div className="tile yellow tally">
            <Bell size={24} />
            <h2 aria-live="polite">{unread.length} unread</h2>
            <p>
              {profile ? "Updates for " + profile.name : "Campus announcements"}
            </p>
          </div>
          <div className="mailTabs">
            {["All", "Unread", "Activity", "Campus", "Archived"].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => pick(t)}>
                {t}
                {t === "Unread" && <span>{unread.length}</span>}
              </button>
            ))}
          </div>
          {!profile && (
            <Link
              to="/login"
              state={{ back: "/notifications" }}
              className="textLink"
            >
              Log in for personal updates <ArrowUpRight size={16} />
            </Link>
          )}
        </aside>
        <section className="tile letters">
          {list.map((n) => {
            const Icon = icons[n.kind] || Bell;
            const target = n.to;
            const title = n.title || n.text;
            return (
              <article key={n.id} className={n.read ? "seen" : "unseen"}>
                <span className="letterIcon">
                  <Icon size={22} />
                </span>
                <Link
                  className="letterText"
                  onClick={() => update([n], { read: true })}
                  to={target || "/dashboard"}
                >
                  <small>
                    {!n.read && <i aria-label="Unread" />}
                    {n.kind}
                    {n.at &&
                      " · " +
                        new Date(n.at).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                  </small>
                  <h3>
                    {title} <ArrowUpRight size={16} />
                  </h3>
                  {n.title && <p>{n.text}</p>}
                </Link>
                <div className="letterButtons">
                  {[
                    [
                      n.read ? "Mark unread" : "Mark read",
                      n.read ? Mail : MailOpen,
                      { read: !n.read },
                    ],
                    [
                      n.archived ? "Restore" : "Archive",
                      n.archived ? ArchiveRestore : Archive,
                      { archived: !n.archived },
                    ],
                  ].map(([name, I, patch]) => (
                    <button
                      key={name}
                      title={name}
                      aria-label={name + " · " + title}
                      onClick={() => update([n], patch)}
                    >
                      <I size={18} />
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
          {!list.length && (
            <div className="nothing">
              <CheckCheck />
              <h2>
                {tab === "Unread"
                  ? "You’re all caught up."
                  : tab === "Archived"
                    ? "Nothing archived."
                    : "No updates yet."}
              </h2>
              <button className="textLink" onClick={() => pick("All")}>
                View all notifications
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  CalendarDays,
  List,
  Clock,
  MapPin,
  CalendarPlus,
  ArrowRight,
} from "lucide-react";

const pad = (x) => String(x).padStart(2, "0");
export const iso = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
const local = (x) => new Date(x + "T12:00:00");
const print = (s, opt) => local(s).toLocaleDateString("en-GB", opt);
const count = (n) => n + " event" + (n === 1 ? "" : "s");
function minutes(time) {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (!match) return null;
  const [, h, m, ampm] = match;
  return (
    (ampm ? (+h % 12) + (ampm.toLowerCase() === "pm" ? 12 : 0) : +h) * 60 +
    Number(m)
  );
}
export function chronological(a, b) {
  return a.date.localeCompare(b.date) || minutes(a.time) - minutes(b.time);
}
function download(e) {
  const clean = (s) =>
    s.replace(/[\\,;]/g, (x) => "\\" + x).replace(/\r?\n/g, "\\n");
  const start = minutes(e.time),
    d = e.date.replaceAll("-", "");
  const date =
    start === null
      ? "DTSTART;VALUE=DATE:" + d
      : "DTSTART:" +
        d +
        "T" +
        pad(Math.floor(start / 60)) +
        pad(start % 60) +
        "00";
  const text = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EventHive//Campus//EN",
    "BEGIN:VEVENT",
    "UID:" + e.id + "@eventhive.local",
    "DTSTAMP:" +
      new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
      "Z",
    date,
    "SUMMARY:" + clean(e.title),
    "LOCATION:" + clean(e.venue),
    "DESCRIPTION:" + clean(e.description),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  a.download = e.title + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function SaveDate({ event }) {
  return (
    <button className="textLink" onClick={() => download(event)}>
      <CalendarPlus size={17} /> Add to calendar
    </button>
  );
}
export default function Calendar({ events, large = false, profile, regs }) {
  const [params, change] = useSearchParams();
  const today = iso(new Date()),
    next =
      events.find((e) => e.date >= today && e.status !== "Completed")?.date ||
      today;
  const input = params.get("date"),
    valid =
      input && /^\d{4}-\d\d-\d\d$/.test(input) && iso(local(input)) === input;
  const [mini, miniSet] = useState(next);
  const chosen = large ? (valid ? input : next) : mini;
  const mode = large && params.get("view") === "agenda" ? "agenda" : "month";
  const kind =
    large &&
    ["free", "paid", ...(profile ? ["mine"] : [])].includes(
      params.get("filter"),
    )
      ? params.get("filter")
      : "all";
  const set = (date = chosen, view = mode, filter = kind) =>
    large ? change({ date, view, filter }, { replace: true }) : miniSet(date);
  const current = local(chosen),
    year = current.getFullYear(),
    month = current.getMonth();
  const match = (e, filter) =>
    filter === "mine"
      ? profile &&
        (profile.role === "Student"
          ? regs.includes(e.id)
          : profile.role === "Admin" || profile.club === e.club)
      : filter === "free"
        ? !Number(e.price)
        : filter === "paid"
          ? Number(e.price) > 0
          : true;
  const pool = events.filter((e) => match(e, kind)),
    monthly = pool.filter((e) => e.date.startsWith(chosen.slice(0, 7))),
    picked = monthly.filter((e) => e.date === chosen);
  const first = new Date(year, month, 1),
    offset = (first.getDay() + 6) % 7;
  const cells =
    Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7) * 7;
  const nextDate = pool.find((e) => e.date > chosen)?.date;
  function shift(delta) {
    const start = iso(new Date(year, month + delta, 1));
    set(pool.find((e) => e.date.startsWith(start.slice(0, 7)))?.date || start);
  }
  const controls = (
    <div className="monthNav">
      <button aria-label="Previous month" onClick={() => shift(-1)}>
        <ChevronLeft size={19} />
      </button>
      <button aria-label="Next month" onClick={() => shift(1)}>
        <ChevronRight size={19} />
      </button>
    </div>
  );
  const grid = (
    <div className="monthGrid">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
        <small key={day}>{large ? day : day[0]}</small>
      ))}
      {Array.from({ length: cells }, (_, i) => {
        const date = new Date(year, month, i - offset + 1),
          s = iso(date),
          items = pool.filter((e) => e.date === s);
        return (
          <button
            key={s}
            className={[
              date.getMonth() !== month ? "outside" : "",
              items.length ? "hasDate" : "",
              today === s ? "today" : "",
            ].join(" ")}
            aria-label={
              print(s, { dateStyle: "long" }) + ", " + count(items.length)
            }
            aria-pressed={s === chosen}
            onClick={() => set(s)}
          >
            <span>{date.getDate()}</span>
            {large &&
              items.slice(0, 2).map((e) => (
                <i key={e.id} className={"chip tone" + (events.indexOf(e) % 4)}>
                  {e.title}
                </i>
              ))}
            {large && items.length > 2 && <b>+{items.length - 2}</b>}
          </button>
        );
      })}
    </div>
  );
  const title = print(chosen, { month: "long", year: "numeric" });
  if (!large)
    return (
      <section className="tile mini">
        <div className="between">
          <h2>
            <Link to="/calendar">{title}</Link>
          </h2>
          {controls}
        </div>
        {grid}
        <Link className="miniLink" to={"/calendar?date=" + chosen}>
          {picked.length
            ? count(picked.length) +
              " on " +
              print(chosen, { day: "numeric", month: "short" })
            : "Open calendar"}{" "}
          <ArrowUpRight size={16} />
        </Link>
      </section>
    );
  const listings = mode === "agenda" ? monthly : picked;
  return (
    <div className="inner">
      <div className="pageTop">
        <h1>
          Campus <em>calendar.</em>
        </h1>
        <div className="switch">
          {[
            ["month", CalendarDays, "Month"],
            ["agenda", List, "Agenda"],
          ].map(([v, Icon, t]) => (
            <button
              key={v}
              aria-pressed={mode === v}
              onClick={() => set(chosen, v)}
            >
              <Icon size={17} />
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className={"plan " + mode}>
        <section className="tile board">
          <div className="between calBar">
            <h2 aria-live="polite">{title}</h2>
            <div className="monthNav">
              <button className="backToday" onClick={() => set(today)}>
                Today
              </button>
              {controls}
            </div>
          </div>
          <div className="scope">
            {[
              ["all", "All events"],
              ["free", "Free"],
              ["paid", "Paid"],
              ...(profile
                ? [
                    [
                      "mine",
                      profile.role === "Student" ? "Registered" : "Managed",
                    ],
                  ]
                : []),
            ].map(([k, t]) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() =>
                  set(
                    events.find(
                      (e) =>
                        e.date.startsWith(chosen.slice(0, 7)) && match(e, k),
                    )?.date || chosen,
                    mode,
                    k,
                  )
                }
              >
                {t}
              </button>
            ))}
            <small>{count(monthly.length)}</small>
          </div>
          {mode === "month" && grid}
        </section>
        <section className="tile itinerary">
          <div className="between">
            <h2>
              {mode === "agenda"
                ? "This month"
                : print(chosen, {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                  })}
            </h2>
            <small>{count(listings.length)}</small>
          </div>
          {listings.map((e) => (
            <article key={e.id}>
              <Link to={"/events/" + e.id}>
                <img src={"/images/" + e.image + ".webp"} alt="" />
                <div>
                  <small>
                    {mode === "agenda"
                      ? print(e.date, {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        }) + " · "
                      : ""}
                    {e.category} · {+e.price ? "₹" + e.price : "Free"}
                    {regs.includes(e.id) ? " · Registered" : ""}
                  </small>
                  <h3>
                    {e.title} <ArrowUpRight size={19} />
                  </h3>
                  <p>
                    <Clock size={14} />
                    {e.time}
                    <MapPin size={14} />
                    {e.venue}
                  </p>
                </div>
              </Link>
              <SaveDate event={e} />
            </article>
          ))}
          {!listings.length && (
            <div className="nothing">
              <CalendarDays />
              <h3>
                No events {mode === "agenda" ? "this month" : "this day"}.
              </h3>
              {nextDate ? (
                <button className="textLink" onClick={() => set(nextDate)}>
                  Next event ·{" "}
                  {print(nextDate, { day: "numeric", month: "short" })}
                  <ArrowRight size={16} />
                </button>
              ) : (
                <Link className="textLink" to="/events">
                  Explore events <ArrowRight size={16} />
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

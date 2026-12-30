const { randomUUID } = require("node:crypto");
const { check, field } = require("./db");
const active = (e) => e.bookings.filter((b) => b.status === "Active");
const seats = (e) => active(e).reduce((sum, b) => sum + b.members.length, 0);
const manage = (u, e) =>
  check(
    u.role === "Admin" || (u.role === "Club" && u.club === e.club),
    "You cannot manage this event.",
    403,
  );
function date(s) {
  check(
    typeof s === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s),
    "Invalid date.",
  );
  return s;
}
function integer(value, min, max) {
  check(
    (typeof value === "number" || typeof value === "string") &&
      /^\d+$/.test(String(value)) &&
      +value >= min &&
      +value <= max,
    "Invalid capacity or price.",
  );
  return Number(value);
}
function details(b) {
  check(["Individual", "Team"].includes(b.mode), "Invalid registration mode.");
  check(
    ["Published", "Ongoing", "Completed", "Cancelled", "Draft"].includes(
      b.status,
    ),
    "Invalid status.",
  );
  check(
    ["students", "concert", "camera", "campus"].includes(b.image),
    "Invalid image.",
  );
  check(
    typeof b.time === "string" &&
      /^(([01]?\d|2[0-3]):[0-5]\d|(0?[1-9]|1[0-2]):[0-5]\d ?[ap]m)$/i.test(
        b.time,
      ),
    "Use 14:30 or 2:30 PM.",
  );
  check(
    date(b.deadline) <= date(b.date),
    "Deadline must be on or before the event.",
  );
  return {
    title: field(b.title, "title", 160),
    category: field(b.category, "category"),
    description: field(b.description, "description", 5000),
    club: field(b.club, "club"),
    venue: field(b.venue, "venue", 200),
    mode: b.mode,
    status: b.status,
    image: b.image,
    time: b.time,
    date: b.date,
    deadline: b.deadline,
    price: integer(b.price, 0, 1000000),
    capacity: integer(b.capacity, b.mode === "Team" ? 2 : 1, 5000),
  };
}
module.exports = function eventRoutes(api, { events, users, messages, clubs }) {
  async function get(id) {
    const e = await events.findOne({ _id: id });
    check(e, "Event not found.", 404);
    return e;
  }
  // Comparing the version in the write ensures simultaneous requests cannot claim the same seats.
  async function save(e, remove = false) {
    const filter = { _id: e.id, version: e.version };
    const result = remove
      ? await events.deleteOne(filter)
      : await events.replaceOne(filter, { ...e, version: e.version + 1 });
    check(
      result.deletedCount || result.matchedCount,
      "This event just changed. Refresh and try again.",
      409,
    );
  }
  async function notify(ids, kind, title, text, to) {
    const docs = [...new Set(ids)].map((user) => ({
      user,
      id: randomUUID(),
      at: Date.now(),
      kind,
      title,
      text,
      to,
    }));
    if (docs.length)
      await messages
        .insertMany(docs)
        .catch(() => console.warn("Notification delivery failed"));
  }
  async function announce(e, u, action) {
    const ids =
      action === "published"
        ? await users.distinct("_id", { role: "Student" })
        : active(e).map((b) => b.user);
    await notify([u._id], "Event", "Event " + action, e.title, "/admin/events");
    await notify(
      ids,
      "Event",
      "Event " + action,
      e.title,
      action === "removed" || e.status === "Cancelled"
        ? "/registrations"
        : "/events/" + e.id,
    );
  }
  async function edit(req, res) {
    const old = req.params.id ? await get(req.params.id) : null;
    if (old) manage(req.user, old);
    const data = details(req.body);
    manage(req.user, data);
    check(await clubs.findOne({ _id: data.club }), "Unknown club.");
    const id = old?.id || randomUUID();
    const event = { _id: id, id, bookings: [], version: 0, ...old, ...data };
    check(
      event.capacity >= seats(event),
      "Capacity is below the current number of participants.",
      409,
    );
    if (seats(event))
      check(
        event.status !== "Draft" &&
          event.mode === old.mode &&
          event.club === old.club,
        "Events with registrations must keep their club and mode and cannot become drafts.",
        409,
      );
    if (old) await save(event);
    else await events.insertOne(event);
    const action =
      event.status === "Published" && old?.status !== "Published"
        ? "published"
        : event.status === "Cancelled"
          ? "cancelled"
          : event.status === "Draft"
            ? "saved as draft"
            : "updated";
    await announce(event, req.user, action);
    res.status(old ? 200 : 201).json({ id, action });
  }
  api.post("/events", edit);
  api.put("/events/:id", edit);
  api.delete("/events/:id", async ({ params, user }, res) => {
    const e = await get(params.id);
    manage(user, e);
    await save(e, true);
    await announce(e, user, "removed");
    res.json({ ok: true });
  });
  async function receipt(e, u, added) {
    const title = added ? "Registration confirmed" : "Registration cancelled";
    await notify(
      [u._id],
      "Registration",
      title,
      e.title + " · " + e.date + " · " + e.time,
      "/registrations",
    );
    const managers = await users.distinct("_id", {
      $or: [{ role: "Admin" }, { role: "Club", club: e.club, pending: false }],
    });
    await notify(
      managers,
      "Registration",
      added ? "New registration" : title,
      u.name + " · " + e.title,
      "/admin/registrations",
    );
  }
  api.post(
    "/events/:id/bookings",
    async ({ params, user: u, body: b }, res) => {
      check(u.role === "Student", "Student access required.", 403);
      const e = await get(params.id);
      check(
        e.status === "Published" &&
          e.deadline >=
            new Date().toLocaleDateString("sv-SE", {
              timeZone: "Asia/Kolkata",
            }),
        "Registration closed.",
        409,
      );
      check(
        !active(e).some((x) => x.user === u._id),
        "Already registered.",
        409,
      );
      const members = [u.name];
      let team = "";
      if (e.mode === "Team") {
        team = field(b.team, "team name");
        check(
          Array.isArray(b.teammates) &&
            b.teammates.length >= 1 &&
            b.teammates.length < 50,
          "Add 1–49 teammates.",
        );
        members.push(...b.teammates.map((m) => field(m, "teammate name")));
      }
      check(seats(e) + members.length <= e.capacity, "Not enough seats.", 409);
      const id = randomUUID();
      e.bookings = e.bookings.filter((x) => x.user !== u._id);
      e.bookings.push({
        id,
        event: e.id,
        user: u._id,
        members,
        team,
        paid: e.price * members.length,
        status: "Active",
        present: [],
      });
      await save(e);
      await receipt(e, u, true);
      res.status(201).json({ id });
    },
  );
  api.delete("/events/:id/bookings/:booking", async ({ params, user }, res) => {
    const e = await get(params.id);
    const b = active(e).find(
      (x) => x.id === params.booking && x.user === user._id,
    );
    check(b, "Registration not found.", 404);
    check(!b.present.length, "Attendance already recorded.", 409);
    b.status = "Cancelled";
    await save(e);
    await receipt(e, user, false);
    res.json({ ok: true });
  });
  api.patch(
    "/events/:id/bookings/:booking",
    async ({ params, user, body: { index, present } }, res) => {
      const e = await get(params.id);
      manage(user, e);
      const b = active(e).find((x) => x.id === params.booking);
      check(b, "Registration not found.", 404);
      check(
        Number.isInteger(index) &&
          index >= 0 &&
          index < b.members.length &&
          typeof present === "boolean",
        "Check participant and attendance.",
      );
      b.present = b.present.filter((i) => i !== index);
      if (present) b.present.push(index);
      await save(e);
      await notify(
        [b.user],
        "Attendance",
        present ? "Attendance recorded" : "Attendance corrected",
        b.members[index] + " · " + e.title,
        "/registrations",
      );
      res.json({ ok: true });
    },
  );
};

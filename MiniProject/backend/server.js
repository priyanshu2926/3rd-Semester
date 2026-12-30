const express = require("express");
const path = require("node:path");
const { randomUUID, randomBytes } = require("node:crypto");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const { connect, check, field, address, account, matches } = require("./db");
const eventRoutes = require("./events");

const publicUser = ({ _id, name, email, role, club, pending }) => ({
  id: _id,
  name,
  email,
  role,
  club,
  pending,
});
function createApp(store) {
  const { users, clubs, messages, events } = store;
  const app = express(),
    api = express.Router();
  const secret = process.env.JWT_SECRET || randomBytes(48).toString("hex");
  check(secret.length >= 32, "JWT_SECRET must contain at least 32 characters.");
  const cookie = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
  app.disable("x-powered-by");
  app.use("/api", api);
  api.use(express.json({ limit: "64kb" }));
  api.use(async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET")
      check(
        req.is("application/json") && req.body && !Array.isArray(req.body),
        "Send a JSON object.",
        415,
      );
    const token = req.headers.cookie?.match(/(?:^|;\s*)eh=([^;]+)/)?.[1];
    if (token) {
      let claims;
      try {
        claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
      } catch {}
      if (claims)
        req.user = await users.findOne({
          _id: claims.sub,
          session: claims.jti,
          pending: { $ne: true },
        });
    }
    next();
  });
  const limit = rateLimit({
    windowMs: 600000,
    limit: 40,
    message: { error: "Too many attempts. Try again in 10 minutes." },
  });
  async function signIn(res, user, remember) {
    const session = randomUUID(),
      ttl = remember ? 604800 : 43200;
    await users.updateOne({ _id: user._id }, { $set: { session } });
    const token = jwt.sign({ sub: user._id, jti: session }, secret, {
      expiresIn: ttl,
    });
    res
      .cookie("eh", token, {
        ...cookie,
        ...(remember ? { maxAge: ttl * 1000 } : {}),
      })
      .json({ profile: publicUser(user) });
  }
  api.post("/auth/signup", limit, async ({ body: b }, res) => {
    check(["Student", "Club"].includes(b.role), "Choose Student or Club.");
    if (b.role === "Club")
      check(
        await clubs.findOne({ _id: field(b.club, "club") }),
        "Choose an existing club.",
      );
    const user = await account({ ...b, club: b.club?.trim?.() });
    await users.insertOne(user);
    if (user.pending) return res.status(202).json({ pending: true });
    await signIn(res, user, b.remember === true);
  });
  api.post("/auth/login", limit, async ({ body: b }, res) => {
    check(["Student", "Club", "Admin"].includes(b.role), "Choose your role.");
    const user = await users.findOne({ email: address(b.email), role: b.role });
    check(
      await matches(user, b.password),
      "Check your email, password and role.",
      401,
    );
    check(
      !user.pending,
      "Your club request is waiting for admin approval.",
      403,
    );
    await signIn(res, user, b.remember === true);
  });
  api.post("/auth/logout", async ({ user }, res) => {
    if (user)
      await users.updateOne(
        { _id: user._id, session: user.session },
        { $unset: { session: "" } },
      );
    res.clearCookie("eh", cookie).json({ ok: true });
  });

  // One read supplies the calendar, dashboards and inbox. Filter private fields here.
  api.get("/state", async ({ user: u }, res) => {
    const admin = u?.role === "Admin",
      organizer = u?.role === "Club";
    const scope = [{ status: { $in: ["Published", "Ongoing", "Completed"] } }];
    if (organizer) scope.push({ club: u.club });
    if (u) scope.push({ "bookings.user": u._id });
    const all = await events.find(admin ? {} : { $or: scope }).toArray();
    const bookings = [],
      items = [];
    for (const { _id, bookings: roster, version, ...e } of all) {
      const manages = admin || (organizer && u.club === e.club);
      if (u)
        bookings.push(...roster.filter((b) => manages || b.user === u._id));
      if (manages || e.status !== "Draft") items.push(e);
      else
        items.push({ id: e.id, title: "Unavailable event", status: "Draft" });
    }
    const groups = await clubs.find().toArray();
    const inbox = u
      ? await messages
          .find({ user: u._id }, { projection: { _id: 0 } })
          .sort({ at: -1 })
          .limit(200)
          .toArray()
      : [];
    res.json({
      profile: u ? publicUser(u) : null,
      events: items,
      bookings,
      accounts: admin ? (await users.find().toArray()).map(publicUser) : [],
      clubs: groups.map((c) => c._id),
      profiles: Object.fromEntries(groups.map((c) => [c._id, c.profile])),
      messages: inbox.reverse(),
      states: u?.states || {},
    });
  });
  api.use((req, res, next) => {
    check(req.user, "Please log in again.", 401);
    next();
  });
  api.patch("/profile", async ({ user, body }, res) => {
    await users.updateOne(
      { _id: user._id },
      { $set: { name: field(body.name, "name") } },
    );
    res.json({ ok: true });
  });
  api.patch("/inbox", async ({ user, body: { ids, patch } }, res) => {
    check(
      Array.isArray(ids) && ids.length > 0 && ids.length <= 205 && patch,
      "Select notifications.",
    );
    const changes = {};
    for (const id of ids) {
      check(
        typeof id === "string" && /^[a-z0-9-]{1,40}$/.test(id),
        "Invalid notification.",
      );
      for (const key of ["read", "archived"])
        if (typeof patch[key] === "boolean")
          changes["states." + user._id + ":" + id + "." + key] = patch[key];
    }
    check(Object.keys(changes).length, "Missing update.");
    await users.updateOne({ _id: user._id }, { $set: changes });
    res.json({ ok: true });
  });
  api.put("/clubs/mine", async ({ user, body }, res) => {
    check(user.role === "Club", "Club access required.", 403);
    const profile = {};
    for (const k of ["description", "contact", "website"])
      profile[k] = field(body[k] ?? "", k, 1500, true);
    await clubs.updateOne({ _id: user.club }, { $set: { profile } });
    res.json({ ok: true });
  });
  eventRoutes(api, store);
  api.use((req, res, next) => {
    check(req.user.role === "Admin", "Admin access required.", 403);
    next();
  });
  api.post("/clubs", async ({ body }, res) => {
    const name = field(body.name, "club name");
    check(
      !/[/?#%\\]/.test(name) && ![".", "..", "__proto__"].includes(name),
      "Choose a different club name.",
    );
    await clubs.insertOne({ _id: name, profile: {} });
    res.status(201).json({ ok: true });
  });
  api.patch("/users/:id", async ({ params, body }, res) => {
    const club = field(body.club, "club");
    check(await clubs.findOne({ _id: club }), "Unknown club.");
    const result = await users.updateOne(
      { _id: params.id, role: "Club" },
      { $set: { club, ...(body.approve === true ? { pending: false } : {}) } },
    );
    check(result.matchedCount, "Club account missing.", 404);
    res.json({ ok: true });
  });
  api.delete("/users/:id", async ({ params, user }, res) => {
    check(params.id !== user._id, "You cannot remove yourself.");
    const result = await users.deleteOne({ _id: params.id });
    check(result.deletedCount, "Account missing.", 404);
    await events.updateMany(
      { "bookings.user": params.id },
      { $pull: { bookings: { user: params.id } }, $inc: { version: 1 } },
    );
    await messages.deleteMany({ user: params.id });
    res.json({ ok: true });
  });
  api.use((req, res) => res.status(404).json({ error: "Unknown endpoint." }));
  const dist = path.resolve(__dirname, "../dist");
  app.use(express.static(dist));
  app.get("/{*path}", (req, res) =>
    res.sendFile(path.join(dist, "index.html")),
  );
  app.use((err, req, res, next) => {
    if (err.public) return res.status(err.status).json({ error: err.message });
    if (err.code === 11000)
      return res
        .status(409)
        .json({ error: "That account or club already exists." });
    if (err.status && err.status < 500)
      return res
        .status(err.status)
        .json({ error: "Invalid request or missing resource." });
    console.error(err.name, err.code);
    res
      .status(500)
      .json({ error: "Server error. Refresh to check your changes." });
  });
  return app;
}
module.exports = createApp;
if (require.main === module)
  connect()
    .then((store) => {
      const port = Number(process.env.PORT || 5000);
      const server = createApp(store).listen(port, () =>
        console.log("EventHive http://localhost:" + port),
      );
      for (const signal of ["SIGTERM", "SIGINT"])
        process.once(signal, () => server.close(() => store.client.close()));
    })
    .catch((err) => {
      console.error(
        err.public
          ? err.message
          : "Startup failed. Check MongoDB and backend/.env.",
        err.name,
      );
      process.exit(1);
    });

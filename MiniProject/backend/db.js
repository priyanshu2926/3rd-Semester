const { MongoClient } = require("mongodb");
const {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} = require("node:crypto");
const derive = require("node:util").promisify(scrypt);

function check(condition, message, status = 400) {
  if (!condition)
    throw Object.assign(new Error(message), { status, public: true });
}
function field(value, label, max = 100, optional = false) {
  check(
    typeof value === "string" &&
      (optional || value.trim()) &&
      value.trim().length <= max,
    "Check " + label + " (maximum " + max + " characters).",
  );
  return value.trim();
}
function address(value) {
  const email = field(value, "email", 254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email.");
  return email;
}
async function account({ name, email, password, role, club }) {
  check(
    typeof password === "string" &&
      password.trim().length >= 8 &&
      password.length <= 256,
    "Use 8–256 characters for your password.",
  );
  const salt = randomBytes(16).toString("hex");
  return {
    _id: randomUUID(),
    name: field(name, "name"),
    email: address(email),
    role,
    ...(role === "Club" ? { club, pending: true } : {}),
    salt,
    hash: await derive(password, salt, 64).then((x) => x.toString("hex")),
  };
}
async function matches(user, password) {
  check(
    typeof password === "string" && password.length <= 256,
    "Invalid password.",
  );
  const hash = await derive(password, user?.salt || "missing", 64);
  return user && timingSafeEqual(hash, Buffer.from(user.hash, "hex"));
}
async function connect(
  uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eventhive",
) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  const db = client.db();
  const users = db.collection("users"),
    events = db.collection("events"),
    clubs = db.collection("clubs"),
    messages = db.collection("messages");
  try {
    await users.createIndex({ email: 1, role: 1 }, { unique: true });
    await messages.createIndex({ user: 1, at: -1 });
    const seed = await import("../src/data.js");
    if (!(await db.collection("setup").findOne({ _id: "seed" }))) {
      for (const name of seed.clubs)
        await clubs.updateOne(
          { _id: name },
          { $setOnInsert: { profile: {} } },
          { upsert: true },
        );
      if (process.env.SEED_EVENTS !== "false") {
        for (const [i, e] of seed.initialEvents.entries()) {
          await events.updateOne(
            { _id: e.id },
            {
              $setOnInsert: {
                ...e,
                club: seed.clubs[[3, 0, 1, 2][i]],
                price: i === 2 ? 150 : 0,
                capacity: 100,
                mode: i === 2 ? "Team" : "Individual",
                status: "Published",
                deadline: e.date,
                bookings: [],
                version: 0,
              },
            },
            { upsert: true },
          );
        }
      }
      await db
        .collection("setup")
        .updateOne({ _id: "seed" }, { $set: { done: true } }, { upsert: true });
    }
    return { client, db, users, events, clubs, messages };
  } catch (err) {
    await client.close();
    throw err;
  }
}
module.exports = { connect, check, field, address, account, matches };

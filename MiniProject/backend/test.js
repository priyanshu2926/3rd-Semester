const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { connect, account } = require("./db");
const createApp = require("./server");
test("EventHive API with an isolated MongoDB database", async (t) => {
  const db = await connect("mongodb://127.0.0.1:27017/test_" + randomUUID());
  const server = createApp(db).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    server.close();
    await db.db.dropDatabase();
    await db.client.close();
  });
  function client() {
    let cookie = "";
    return async (path = "/state", method = "GET", data = {}, status = 200) => {
      const r = await fetch(
        "http://127.0.0.1:" + server.address().port + "/api" + path,
        {
          method,
          headers: { cookie, "Content-Type": "application/json" },
          body: method === "GET" ? undefined : JSON.stringify(data),
        },
      );
      const json = await r.json();
      assert.equal(
        r.status,
        status,
        path + " " + JSON.stringify(json).slice(0, 200),
      );
      if (r.headers.has("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      return json;
    };
  }
  const student = client(),
    other = client(),
    admin = client(),
    club = client(),
    guest = client();
  const credentials = (role) => ({
    role,
    name: role,
    email: role + "@example.org",
    password: "example-test-123",
    club: "Coding Club",
  });
  const event = {
    ...(await guest()).events.find((e) => e.id === "hack"),
    date: "2099-01-01",
    deadline: "2099-01-01",
    capacity: 2,
    title: "Test event",
  };
  let path;
  await t.test(
    "Student signup, duplicate prevention and admin restrictions",
    async () => {
      await guest("/auth/signup", "POST", credentials("Admin"), 400);
      await student("/auth/signup", "POST", credentials("Student"));
      await other("/auth/signup", "POST", credentials("Student"), 409);
      await other("/auth/signup", "POST", {
        ...credentials("Student"),
        email: "another@example.org",
      });
      await student("/events", "POST", event, 403);
      await student("/clubs", "POST", { name: "Art" }, 403);
      await guest("/events", "POST", event, 401);
      assert.equal((await student()).profile.hash, undefined);
    },
  );
  await t.test("Club approval and draft visibility", async () => {
    await db.users.insertOne(await account(credentials("Admin")));
    await admin("/auth/login", "POST", credentials("Admin"));
    await club("/auth/signup", "POST", credentials("Club"), 202);
    await club("/auth/login", "POST", credentials("Club"), 403);
    const pending = (await admin()).accounts.find((a) => a.pending);
    await admin("/users/" + pending.id, "PATCH", {
      club: pending.club,
      approve: true,
    });
    await club("/auth/login", "POST", credentials("Club"));
    await club("/events/fest", "DELETE", {}, 403);
    const { id } = await club(
      "/events",
      "POST",
      { ...event, status: "Draft" },
      201,
    );
    path = "/events/" + id;
    assert(!(await guest()).events.some((e) => e.id === id));
    await club(path, "PUT", event);
  });
  await t.test(
    "Team booking, privacy, attendance, inbox and cancellation",
    async () => {
      const url = path + "/bookings";
      const { id } = await student(
        url,
        "POST",
        { team: "Hive", teammates: ["Jo"], paid: 0 },
        201,
      );
      const b = (await club()).bookings[0];
      assert.equal(b.paid, 300);
      assert.equal((await other()).bookings.length, 0);
      assert.equal((await guest()).bookings.length, 0);
      await student(url, "POST", { team: "Hive", teammates: ["Jo"] }, 409);
      await other(url + "/" + id, "DELETE", {}, 404);
      await club(url + "/" + id, "PATCH", { index: 1, present: true });
      await student(url + "/" + id, "DELETE", {}, 409);
      const state = await student();
      assert.deepEqual(state.bookings[0].present, [1]);
      const msg = state.messages.find((n) => n.kind === "Attendance");
      await student("/inbox", "PATCH", {
        ids: [msg.id],
        patch: { read: true },
      });
      assert((await student()).states[state.profile.id + ":" + msg.id].read);
      await club(url + "/" + id, "PATCH", { index: 1, present: false });
      await student(url + "/" + id, "DELETE");
      await club(path, "DELETE");
    },
  );
  await t.test("Only one student can claim the last seat", async () => {
    const { id } = await admin(
      "/events",
      "POST",
      { ...event, mode: "Individual", capacity: 1 },
      201,
    );
    const results = await Promise.allSettled(
      [student, other].map((c) =>
        c("/events/" + id + "/bookings", "POST", {}, 201),
      ),
    );
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(
      results.find((r) => r.status === "rejected").reason.actual,
      409,
    );
    assert.equal((await admin()).bookings.length, 1);
  });
  await t.test("Profile persistence and logout", async () => {
    await student("/profile", "PATCH", { name: "Changed" });
    await student("/auth/logout", "POST");
    assert.equal((await student()).profile, null);
    await student("/auth/login", "POST", credentials("Student"));
    assert.equal((await student()).profile.name, "Changed");
  });
});

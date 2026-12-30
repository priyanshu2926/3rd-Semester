const { connect, account } = require("./db");
const { randomBytes } = require("node:crypto");
async function create() {
  const password = randomBytes(18).toString("base64url");
  const email = process.env.ADMIN_EMAIL || "admin@eventhive.local";
  const admin = await account({
    name: "Administrator",
    role: "Admin",
    email,
    password,
  });
  const { client, users } = await connect();
  try {
    await users.insertOne(admin);
    console.log(
      "Save these credentials privately. The password is shown only once.\nAdmin email:",
      admin.email,
      "\nPassword:",
      password,
    );
  } finally {
    await client.close();
  }
}
create().catch((err) => {
  console.error(
    err.code === 11000
      ? "This administrator already exists."
      : err.public
        ? err.message
        : "Cannot create administrator. Check MongoDB and backend/.env.",
  );
  process.exitCode = 1;
});

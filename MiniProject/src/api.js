export async function api(path, method = "GET", body = {}) {
  const response = await fetch("/api" + path, {
    method,
    ...(method === "GET"
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(
      data?.error || "Could not reach EventHive. Check the backend.",
    );
  return data;
}

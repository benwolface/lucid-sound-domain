const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { fakeStore, startServer, resetStore } = require("./helpers");
const { PUBLIC_CAP } = require("../src/routes/rsvp");

let server;
let request;

before(async () => {
  ({ server, request } = await startServer());
});
after(() => server.close());
beforeEach(resetStore);

async function join(name, contact) {
  const res = await request("/api/waitlist", { method: "POST", body: { name, contact } });
  return res.json();
}

test("health responds", async () => {
  const res = await request("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, service: "api" });
});

test("unknown routes are json 404s", async () => {
  const res = await request("/api/nope");
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: "not_found" });
});

test("waitlist: join, then the same person is already joined", async () => {
  const first = await join("Ada", "ada@example.com");
  assert.equal(first.status, "joined");

  const again = await join("Ada", "ADA@example.com");
  assert.equal(again.status, "already_joined");
  assert.equal(again.referralCode, first.referralCode);
  assert.equal(fakeStore.db.participants.length, 1);
});

test("waitlist: rejects a bad email", async () => {
  const res = await request("/api/waitlist", { method: "POST", body: { name: "Ada", contact: "nope" } });
  assert.equal(res.status, 400);
});

test("admin routes need the secret", async () => {
  assert.equal((await request("/api/admin/participants")).status, 401);
  assert.equal(
    (await request("/api/admin/participants", { headers: { "x-admin-secret": "wrong" } })).status,
    401,
  );
  const ok = await request("/api/admin/participants", { headers: { "x-admin-secret": "test-admin-secret" } });
  assert.equal(ok.status, 200);
});

test("the event location is never served by the site", async () => {
  const { referralCode } = await join("Ada", "ada@example.com");
  const res = await request(`/api/settings/private?ref=${referralCode}`);
  assert.equal(res.status, 404);
  assert.doesNotMatch(await res.text(), /test location/);
});

test("a name alone never hands out someone's referral code", async () => {
  await join("Ada", "ada@example.com");
  const res = await request("/api/waitlist/check-referrer", { method: "POST", body: { name: "Ada" } });
  assert.equal(res.status, 404);
});

test("rsvp is closed when no portal date is set", async () => {
  const res = await request("/api/rsvp/status");
  assert.equal((await res.json()).open, false);
});

test("rsvp: public capacity never leaks the real count, and caps at PUBLIC_CAP", async () => {
  fakeStore.db.settings = { next_portal_date: "2026-12-01" };
  const codes = [];
  for (let i = 0; i < PUBLIC_CAP + 1; i++) {
    codes.push((await join(`Guest ${i}`, `g${i}@example.com`)).referralCode);
  }

  for (const code of codes.slice(0, PUBLIC_CAP)) {
    const res = await request("/api/rsvp", { method: "POST", body: { referralCode: code, response: "attending" } });
    assert.equal((await res.json()).status, "ok");
  }

  const late = await request("/api/rsvp", {
    method: "POST",
    body: { referralCode: codes[PUBLIC_CAP], response: "attending" },
  });
  assert.equal((await late.json()).status, "full");

  const status = await (await request("/api/rsvp/status")).json();
  assert.equal(status.full, true);
  assert.equal(Object.keys(status).includes("count"), false);
});

test("rsvp: someone already attending can re-confirm when full", async () => {
  fakeStore.db.settings = { next_portal_date: "2026-12-01" };
  const codes = [];
  for (let i = 0; i < PUBLIC_CAP; i++) {
    const code = (await join(`Guest ${i}`, `g${i}@example.com`)).referralCode;
    codes.push(code);
    await request("/api/rsvp", { method: "POST", body: { referralCode: code, response: "attending" } });
  }

  const res = await request("/api/rsvp", { method: "POST", body: { referralCode: codes[0], response: "attending" } });
  assert.equal((await res.json()).status, "ok");
});

const { welcomeEmail } = require("../src/lib/welcomeEmail");

test("welcome email: greets by first name and thanks the referrer", () => {
  const { subject, text } = welcomeEmail({ name: "Ada Lovelace", referredBy: "Grace Hopper" });
  assert.equal(subject, "welcome in, Ada");
  assert.match(text, /^hi Ada,/);
  assert.match(text, /we're glad Grace brought you in!/);
  assert.match(text, /reply "stop"/);
});

test("welcome email: no referrer line without one, or when it's yourself", () => {
  assert.doesNotMatch(welcomeEmail({ name: "Ada" }).text, /brought you in/);
  assert.doesNotMatch(welcomeEmail({ name: "Ada", referredBy: "ada" }).text, /brought you in/);
});

test("welcome email: escapes names in html", () => {
  const { html } = welcomeEmail({ name: "<b>Ada</b>", referredBy: "Grace<script>" });
  assert.doesNotMatch(html, /<script>|<b>Ada/);
  assert.match(html, /&lt;b&gt;Ada/);
});

const ADMIN = { "x-admin-secret": "test-admin-secret" };

test("partiful link: admin saves it and the public settings serve it", async () => {
  const res = await request("/api/admin/settings", {
    method: "POST",
    headers: ADMIN,
    body: { nextPortalPartifulUrl: "  https://partiful.com/e/abc123  " },
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).nextPortalPartifulUrl, "https://partiful.com/e/abc123");

  const pub = await (await request("/api/settings")).json();
  assert.equal(pub.nextPortalPartifulUrl, "https://partiful.com/e/abc123");
});

test("partiful link: anything but an https partiful.com link is refused", async () => {
  for (const bad of ["http://partiful.com/e/x", "https://evil.example/partiful.com", "not a url"]) {
    const res = await request("/api/admin/settings", {
      method: "POST",
      headers: ADMIN,
      body: { nextPortalPartifulUrl: bad },
    });
    assert.equal(res.status, 400, bad);
  }
  assert.equal(fakeStore.db.settings.next_portal_partiful_url, undefined);
});

test("partiful link: an empty value clears it", async () => {
  fakeStore.db.settings = { next_portal_partiful_url: "https://partiful.com/e/old" };
  const res = await request("/api/admin/settings", {
    method: "POST",
    headers: ADMIN,
    body: { nextPortalPartifulUrl: "" },
  });
  assert.equal(res.status, 200);
  assert.equal(fakeStore.db.settings.next_portal_partiful_url, null);
});

test("partiful link: saving it needs the admin secret", async () => {
  const res = await request("/api/admin/settings", {
    method: "POST",
    body: { nextPortalPartifulUrl: "https://partiful.com/e/abc123" },
  });
  assert.equal(res.status, 401);
});

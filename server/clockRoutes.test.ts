import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import express from "express";
import { test } from "node:test";
import { registerClockRoutes } from "./clockRoutes";

type TestUser = {
  id: string;
  username: string;
  displayName: string;
  role: "admin" | "staff";
  isActive: boolean;
  mustChangePassword: boolean;
  passwordHash: string;
};

type TestEntry = {
  id: string;
  userId: string;
  maskId: string;
  maskLabel: string;
  clockInAt: Date;
  clockOutAt: Date | null;
};

const tokens = {
  admin: "admin-test-token",
  staff: "staff-test-token",
  staffTwo: "staff-two-test-token",
  temporary: "temporary-test-token",
};

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

class ClockDatabase {
  users: TestUser[] = [
    {
      id: "admin-id",
      username: "admin",
      displayName: "Admin",
      role: "admin",
      isActive: true,
      mustChangePassword: false,
      passwordHash: "unused",
    },
    {
      id: "staff-id",
      username: "staff",
      displayName: "Staff One",
      role: "staff",
      isActive: true,
      mustChangePassword: false,
      passwordHash: "unused",
    },
    {
      id: "staff-two-id",
      username: "staff-two",
      displayName: "Staff Two",
      role: "staff",
      isActive: true,
      mustChangePassword: false,
      passwordHash: "unused",
    },
  ];
  entries: TestEntry[] = [];
  masks = [
    { id: "mask-id", label: "Front Desk", isActive: true, sortOrder: 1 },
  ];
  private nextEntryId = 1;
  private sessions = new Map<string, string>([
    [hashToken(tokens.admin), "admin-id"],
    [hashToken(tokens.staff), "staff-id"],
    [hashToken(tokens.staffTwo), "staff-two-id"],
    [hashToken(tokens.temporary), "staff-id"],
  ]);

  async query(sql: string, values: unknown[] = []) {
    const statement = sql.replace(/\s+/g, " ").trim();

    if (statement.includes("FROM clock_sessions s JOIN clock_users u")) {
      const userId = this.sessions.get(String(values[0]));
      const user = this.users.find(
        (candidate) => candidate.id === userId && candidate.isActive,
      );
      return {
        rows: user
          ? [
              {
                id: user.id,
                username: user.username,
                displayName: user.displayName,
                role: user.role,
                isActive: user.isActive,
                mustChangePassword: user.mustChangePassword,
              },
            ]
          : [],
      };
    }

    if (statement.startsWith("INSERT INTO clock_entries")) {
      const [userId, maskId] = values.map(String);
      const activeEntry = this.entries.find(
        (entry) => entry.userId === userId && !entry.clockOutAt,
      );
      if (activeEntry) {
        throw Object.assign(new Error("duplicate active shift"), {
          code: "23505",
        });
      }
      const mask = this.masks.find(
        (candidate) => candidate.id === maskId && candidate.isActive,
      );
      if (!mask) return { rows: [] };
      const entry: TestEntry = {
        id: `entry-${this.nextEntryId++}`,
        userId,
        maskId,
        maskLabel: mask.label,
        clockInAt: new Date("2026-11-13T12:00:00.000Z"),
        clockOutAt: null,
      };
      this.entries.push(entry);
      return { rows: [this.entryResponse(entry)] };
    }

    if (statement.startsWith("UPDATE clock_entries SET clock_out_at")) {
      const userId = String(values[0]);
      const entry = this.entries.find(
        (candidate) => candidate.userId === userId && !candidate.clockOutAt,
      );
      if (!entry) return { rows: [] };
      entry.clockOutAt = new Date("2026-11-13T13:00:00.000Z");
      return { rows: [this.entryResponse(entry)] };
    }

    if (statement.includes("FROM clock_entries e JOIN clock_users u")) {
      const [all, userId] = values;
      const rows = this.entries
        .filter((entry) => all === true || entry.userId === userId)
        .map((entry) => ({
          ...this.entryResponse(entry),
          displayName: this.users.find((user) => user.id === entry.userId)
            ?.displayName,
          username: this.users.find((user) => user.id === entry.userId)
            ?.username,
        }));
      return { rows };
    }

    if (statement.startsWith("SELECT password_hash AS")) {
      const user = this.users.find((candidate) => candidate.id === values[0]);
      return { rows: user ? [{ passwordHash: user.passwordHash }] : [] };
    }

    if (statement.includes("FROM clock_users ORDER BY created_at DESC")) {
      return { rows: this.users.map((user) => this.userResponse(user)) };
    }

    if (statement.startsWith("UPDATE clock_users SET password_hash")) {
      const [passwordHash, userId] = values.map(String);
      const user = this.users.find((candidate) => candidate.id === userId);
      if (user) {
        user.passwordHash = passwordHash;
        user.mustChangePassword = false;
      }
      return { rows: [] };
    }

    if (statement.includes("FROM clock_users WHERE id = $1")) {
      const user = this.users.find((candidate) => candidate.id === values[0]);
      return { rows: user ? [this.userResponse(user)] : [] };
    }

    if (statement.includes("COUNT(*)::text AS count FROM clock_users")) {
      const count = this.users.filter(
        (user) => user.role === "admin" && user.isActive,
      ).length;
      return { rows: [{ count: String(count) }] };
    }

    if (statement.startsWith("UPDATE clock_users")) {
      const [role, isActive, displayName, passwordHash, userId] = values;
      const user = this.users.find((candidate) => candidate.id === userId);
      if (!user) return { rows: [] };
      if (role) user.role = role as TestUser["role"];
      if (typeof isActive === "boolean") user.isActive = isActive;
      if (typeof displayName === "string") user.displayName = displayName;
      if (typeof passwordHash === "string") {
        user.passwordHash = passwordHash;
        user.mustChangePassword = true;
      }
      return { rows: [this.userResponse(user)] };
    }

    throw new Error(`Unexpected SQL in test database: ${statement}`);
  }

  async connect(): Promise<never> {
    throw new Error("A database connection was not expected in these tests.");
  }

  private entryResponse(entry: TestEntry) {
    return {
      id: entry.id,
      userId: entry.userId,
      maskId: entry.maskId,
      maskLabel: entry.maskLabel,
      clockInAt: entry.clockInAt,
      clockOutAt: entry.clockOutAt,
    };
  }

  private userResponse(user: TestUser) {
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
    };
  }
}

async function startTestApp(database = new ClockDatabase()) {
  const app = express();
  app.use(express.json());
  registerClockRoutes(app, database as never);
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address !== "string");
  return {
    database,
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}

async function request(
  baseUrl: string,
  path: string,
  token: string,
  options: { method?: string; body?: unknown } = {},
) {
  return fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      authorization: `Bearer ${token}`,
      ...(options.body === undefined
        ? {}
        : { "content-type": "application/json" }),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

test("duplicate clock-ins and clock-outs are rejected", async (t) => {
  const app = await startTestApp();
  t.after(app.close);

  const firstClockIn = await request(
    app.baseUrl,
    "/api/clock/clock-in",
    tokens.staff,
    {
      method: "POST",
      body: { maskId: "mask-id" },
    },
  );
  assert.equal(firstClockIn.status, 201);

  const duplicateClockIn = await request(
    app.baseUrl,
    "/api/clock/clock-in",
    tokens.staff,
    {
      method: "POST",
      body: { maskId: "mask-id" },
    },
  );
  assert.equal(duplicateClockIn.status, 409);
  assert.deepEqual(await duplicateClockIn.json(), {
    error: "You are already clocked in.",
  });

  const firstClockOut = await request(
    app.baseUrl,
    "/api/clock/clock-out",
    tokens.staff,
    { method: "POST" },
  );
  assert.equal(firstClockOut.status, 200);

  const duplicateClockOut = await request(
    app.baseUrl,
    "/api/clock/clock-out",
    tokens.staff,
    { method: "POST" },
  );
  assert.equal(duplicateClockOut.status, 409);
  assert.deepEqual(await duplicateClockOut.json(), {
    error: "You are not currently clocked in.",
  });
});

test("staff cannot use admin routes or retrieve another staff member's records", async (t) => {
  const database = new ClockDatabase();
  database.entries = [
    {
      id: "staff-entry",
      userId: "staff-id",
      maskId: "mask-id",
      maskLabel: "Front Desk",
      clockInAt: new Date("2026-11-13T08:00:00.000Z"),
      clockOutAt: null,
    },
    {
      id: "other-staff-entry",
      userId: "staff-two-id",
      maskId: "mask-id",
      maskLabel: "Front Desk",
      clockInAt: new Date("2026-11-13T09:00:00.000Z"),
      clockOutAt: null,
    },
  ];
  const app = await startTestApp(database);
  t.after(app.close);

  for (const [path, options] of [
    ["/api/clock/users", {}],
    ["/api/clock/entries/other-staff-entry/history", {}],
    [
      "/api/clock/entries/export.csv?startAt=2026-11-13T00:00:00.000Z&endBefore=2026-11-14T00:00:00.000Z",
      {},
    ],
    ["/api/clock/entries?startAt=2026-11-13T00:00:00.000Z", {}],
    ["/api/clock/masks", { method: "POST", body: { label: "Admin Only" } }],
  ] as const) {
    const response = await request(app.baseUrl, path, tokens.staff, options);
    assert.equal(response.status, 403, `${path} should be forbidden to staff`);
  }

  const ownEntriesResponse = await request(
    app.baseUrl,
    "/api/clock/entries?all=true",
    tokens.staff,
  );
  assert.equal(ownEntriesResponse.status, 200);
  const ownEntries = (await ownEntriesResponse.json()) as {
    id: string;
    userId: string;
  }[];
  assert.deepEqual(
    ownEntries.map((entry) => entry.id),
    ["staff-entry"],
  );
  assert.ok(ownEntries.every((entry) => entry.userId === "staff-id"));
});

test("temporary passwords block clock-in and admin controls until replaced", async (t) => {
  const database = new ClockDatabase();
  const temporaryUser = database.users.find((user) => user.id === "staff-id")!;
  temporaryUser.mustChangePassword = true;
  database.users.find((user) => user.id === "admin-id")!.mustChangePassword =
    true;
  const app = await startTestApp(database);
  t.after(app.close);

  const clockInBeforeChange = await request(
    app.baseUrl,
    "/api/clock/clock-in",
    tokens.temporary,
    {
      method: "POST",
      body: { maskId: "mask-id" },
    },
  );
  assert.equal(clockInBeforeChange.status, 403);

  const adminControlBeforeChange = await request(
    app.baseUrl,
    "/api/clock/users",
    tokens.temporary,
  );
  assert.equal(adminControlBeforeChange.status, 403);

  const temporaryAdminControlBeforeChange = await request(
    app.baseUrl,
    "/api/clock/users",
    tokens.admin,
  );
  assert.equal(temporaryAdminControlBeforeChange.status, 403);

  const changePassword = await request(
    app.baseUrl,
    "/api/clock/password",
    tokens.temporary,
    {
      method: "POST",
      body: { newPassword: "a-long-temporary-test-password" },
    },
  );
  assert.equal(changePassword.status, 200);
  assert.equal(temporaryUser.mustChangePassword, false);

  const clockInAfterChange = await request(
    app.baseUrl,
    "/api/clock/clock-in",
    tokens.temporary,
    {
      method: "POST",
      body: { maskId: "mask-id" },
    },
  );
  assert.equal(clockInAfterChange.status, 201);

  const changeAdminPassword = await request(
    app.baseUrl,
    "/api/clock/password",
    tokens.admin,
    {
      method: "POST",
      body: { newPassword: "a-new-admin-test-password" },
    },
  );
  assert.equal(changeAdminPassword.status, 200);
  const adminControlAfterChange = await request(
    app.baseUrl,
    "/api/clock/users",
    tokens.admin,
  );
  assert.equal(adminControlAfterChange.status, 200);
});

test("the last active administrator cannot be demoted or disabled", async (t) => {
  for (const change of [{ role: "staff" }, { isActive: false }]) {
    const database = new ClockDatabase();
    database.users = database.users.filter((user) => user.id === "admin-id");
    const app = await startTestApp(database);
    t.after(app.close);

    const response = await request(
      app.baseUrl,
      "/api/clock/users/admin-id",
      tokens.admin,
      {
        method: "PATCH",
        body: change,
      },
    );

    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      error: "Keep at least one active administrator.",
    });
    assert.equal(database.users[0].role, "admin");
    assert.equal(database.users[0].isActive, true);
  }
});

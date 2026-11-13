import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { Express, NextFunction, Request, Response } from "express";
import type { PoolClient, QueryResultRow } from "pg";
import { pool } from "./clockStorage";

const DEFAULT_MASKS = [
  "CEO/VP",
  "Board Member Dept.",
  "Senior Advisor Dept",
  "Live Now",
  "Staff Meeting",
];
const SESSION_HOURS = 12;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,32}$/;

interface AuthRequest extends Request {
  clockUser?: { id: string; username: string; displayName: string; role: string; mustChangePassword: boolean };
}

interface UserRow extends QueryResultRow {
  id: string;
  username: string;
  displayName: string;
  role: string;
  isActive: boolean;
  mustChangePassword: boolean;
}

interface MaskRow extends QueryResultRow {
  id: string;
  label: string;
  isActive: boolean;
  sortOrder: number;
}

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ error: message });
}

function isIsoDateTime(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) {
    return false;
  }
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

function csvCell(value: string) {
  const safeValue = /^[\s=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replace(/"/g, '""')}"`;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function checkPassword(password: string, stored: string) {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function issueSession(user: UserRow, database: typeof pool = pool) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  await database.query(
    `INSERT INTO clock_sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, $3)`,
    [hashToken(token), user.id, expiresAt],
  );
  return {
    token,
    expiresAt: expiresAt.toISOString(),
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  };
}

function createRequireAuth(database: typeof pool) {
  return async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const header = req.header("authorization") || "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : "";
      if (!token) return sendError(res, 401, "Sign in to continue.");
      const result = await database.query<UserRow>(
        `SELECT u.id, u.username, u.display_name AS "displayName", u.role,
                u.is_active AS "isActive",
                u.must_change_password AS "mustChangePassword"
         FROM clock_sessions s
         JOIN clock_users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.is_active = true`,
        [hashToken(token)],
      );
      const user = result.rows[0];
      if (!user) return sendError(res, 401, "Your session expired. Sign in again.");
      req.clockUser = user;
      return next();
    } catch {
      return sendError(res, 500, "Unable to verify your session.");
    }
  };
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.clockUser?.mustChangePassword) {
    return sendError(res, 403, "Change your temporary password before using administrator controls.");
  }
  if (req.clockUser?.role !== "admin") {
    return sendError(res, 403, "Administrator access is required.");
  }
  return next();
}

type AccountInputResult =
  | { username: string; displayName: string; password: string }
  | { error: string };

function validateAccountInput(
  input: Record<string, unknown>,
  includeDisplayName = true,
): AccountInputResult {
  const username = typeof input.username === "string" ? input.username.trim().toLowerCase() : "";
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!USERNAME_PATTERN.test(username)) {
    return { error: "Username must be 3–32 letters, numbers, dots, dashes, or underscores." };
  }
  if (includeDisplayName && (displayName.length < 2 || displayName.length > 80)) {
    return { error: "Display name must be between 2 and 80 characters." };
  }
  if (password.length < 12 || password.length > 200) {
    return { error: "Password must be at least 12 characters." };
  }
  return { username, displayName, password };
}

async function seedMasks(database: typeof pool = pool) {
  const { rows } = await database.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM clock_masks",
  );
  if (Number(rows[0]?.count) > 0) return;
  await database.query(
    `INSERT INTO clock_masks (label, sort_order)
     SELECT label, position::integer
     FROM unnest($1::text[]) WITH ORDINALITY AS defaults(label, position)
     ON CONFLICT (label) DO NOTHING`,
    [DEFAULT_MASKS],
  );
}

export function registerClockRoutes(app: Express, database: typeof pool = pool) {
  const requireAuth = createRequireAuth(database);

  app.get("/api/clock/status", async (_req, res) => {
    try {
      const { rows } = await database.query<{ needsSetup: boolean }>(
        `SELECT NOT EXISTS (
           SELECT 1 FROM clock_users WHERE role = 'admin' AND is_active = true
         ) AS "needsSetup"`,
      );
      res.json({ needsSetup: rows[0]?.needsSetup ?? true });
    } catch {
      sendError(res, 503, "Clock-in database is not ready. Apply the project database schema, then try again.");
    }
  });

  app.post("/api/clock/setup", async (req, res) => {
    const configuredCode = process.env.CHTK_ADMIN_SETUP_CODE;
    if (!configuredCode) {
      return sendError(res, 503, "CHTK_ADMIN_SETUP_CODE is not available to the app. Add it in Replit Secrets and restart.");
    }
    if (configuredCode.length < 16) {
      return sendError(res, 503, "CHTK_ADMIN_SETUP_CODE must be at least 16 characters.");
    }
    const suppliedCode = typeof req.body?.setupCode === "string" ? req.body.setupCode : "";
    const expected = Buffer.from(configuredCode);
    const actual = Buffer.from(suppliedCode);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return sendError(res, 403, "The setup code is not valid.");
    }
    const account = validateAccountInput(req.body || {});
    if (!("username" in account)) return sendError(res, 400, account.error);
    const client = await database.connect();
    try {
      await client.query("BEGIN");
      await client.query("LOCK TABLE clock_users IN SHARE ROW EXCLUSIVE MODE");
      const existing = await client.query(
        "SELECT 1 FROM clock_users WHERE role = 'admin' AND is_active = true LIMIT 1",
      );
      if (existing.rowCount) {
        await client.query("ROLLBACK");
        return sendError(res, 409, "An administrator is already set up.");
      }
      const { rows } = await client.query<UserRow>(
        `INSERT INTO clock_users (username, display_name, role, password_hash)
         VALUES ($1, $2, 'admin', $3)
         RETURNING id, username, display_name AS "displayName", role, is_active AS "isActive",
                   must_change_password AS "mustChangePassword"`,
        [account.username, account.displayName, hashPassword(account.password)],
      );
      await client.query("COMMIT");
      res.status(201).json(await issueSession(rows[0], database));
    } catch (error) {
      await client.query("ROLLBACK");
      if ((error as { code?: string }).code === "23505") {
        return sendError(res, 409, "That username is already in use.");
      }
      sendError(res, 500, "Unable to create the administrator account.");
    } finally {
      client.release();
    }
  });

  app.post("/api/clock/login", async (req, res) => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    try {
      const { rows } = await database.query<UserRow & { passwordHash: string }>(
        `SELECT id, username, display_name AS "displayName", role, is_active AS "isActive",
                must_change_password AS "mustChangePassword", password_hash AS "passwordHash"
         FROM clock_users WHERE username = $1 LIMIT 1`,
        [username],
      );
      const user = rows[0];
      if (!user || !user.isActive || !checkPassword(password, user.passwordHash)) {
        return sendError(res, 401, "Username or password is incorrect.");
      }
      await database.query("DELETE FROM clock_sessions WHERE expires_at <= NOW()");
      res.json(await issueSession(user, database));
    } catch {
      sendError(res, 500, "Unable to sign in.");
    }
  });

  app.post("/api/clock/logout", requireAuth, async (req: AuthRequest, res) => {
    const token = (req.header("authorization") || "").slice(7);
    await database.query("DELETE FROM clock_sessions WHERE token_hash = $1", [hashToken(token)]);
    res.sendStatus(204);
  });

  app.get("/api/clock/session", requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.clockUser });
  });

  app.post("/api/clock/password", requireAuth, async (req: AuthRequest, res) => {
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    if (newPassword.length < 12 || newPassword.length > 200) {
      return sendError(res, 400, "New password must be at least 12 characters.");
    }
    try {
      const { rows } = await database.query<{ passwordHash: string }>(
        "SELECT password_hash AS \"passwordHash\" FROM clock_users WHERE id = $1",
        [req.clockUser!.id],
      );
      if (!req.clockUser!.mustChangePassword && !checkPassword(currentPassword, rows[0]?.passwordHash || "")) {
        return sendError(res, 403, "Current password is incorrect.");
      }
      await database.query(
        "UPDATE clock_users SET password_hash = $1, must_change_password = false WHERE id = $2",
        [hashPassword(newPassword), req.clockUser!.id],
      );
      res.json({ ok: true });
    } catch {
      sendError(res, 500, "Unable to update your password.");
    }
  });

  app.get("/api/clock/masks", requireAuth, async (req: AuthRequest, res) => {
    try {
      await seedMasks(database);
      const includeHidden = req.query.all === "true" && req.clockUser?.role === "admin";
      const { rows } = await database.query<MaskRow>(
        `SELECT id, label, is_active AS "isActive", sort_order AS "sortOrder"
         FROM clock_masks WHERE ($1::boolean OR is_active = true) ORDER BY sort_order, label`,
        [includeHidden],
      );
      res.json(rows);
    } catch {
      sendError(res, 500, "Unable to load clock-in choices.");
    }
  });

  app.post("/api/clock/masks", requireAuth, requireAdmin, async (req, res) => {
    const label = typeof req.body?.label === "string" ? req.body.label.trim() : "";
    if (label.length < 2 || label.length > 80) return sendError(res, 400, "Choice must be 2–80 characters.");
    try {
      const { rows } = await database.query<MaskRow>(
        `INSERT INTO clock_masks (label, sort_order)
         VALUES ($1, COALESCE((SELECT MAX(sort_order) + 1 FROM clock_masks), 0))
         RETURNING id, label, is_active AS "isActive", sort_order AS "sortOrder"`,
        [label],
      );
      res.status(201).json(rows[0]);
    } catch (error) {
      if ((error as { code?: string }).code === "23505") return sendError(res, 409, "That choice already exists.");
      sendError(res, 500, "Unable to add clock-in choice.");
    }
  });

  app.patch("/api/clock/masks/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { rows } = await database.query<MaskRow>(
        `UPDATE clock_masks SET is_active = $1 WHERE id = $2
         RETURNING id, label, is_active AS "isActive", sort_order AS "sortOrder"`,
        [req.body?.isActive === true, req.params.id],
      );
      if (!rows[0]) return sendError(res, 404, "Clock-in choice not found.");
      res.json(rows[0]);
    } catch {
      sendError(res, 500, "Unable to update clock-in choice.");
    }
  });

  app.post("/api/clock/clock-in", requireAuth, async (req: AuthRequest, res) => {
    if (req.clockUser!.mustChangePassword) return sendError(res, 403, "Change your temporary password before clocking in.");
    const maskId = typeof req.body?.maskId === "string" ? req.body.maskId : "";
    if (!maskId) return sendError(res, 400, "Choose a clock-in option.");
    try {
      const { rows } = await database.query(
        `INSERT INTO clock_entries (user_id, mask_id, mask_label)
         SELECT $1, id, label FROM clock_masks WHERE id = $2 AND is_active = true
         RETURNING id, user_id AS "userId", mask_id AS "maskId", mask_label AS "maskLabel",
                   clock_in_at AS "clockInAt", clock_out_at AS "clockOutAt"`,
        [req.clockUser!.id, maskId],
      );
      if (!rows[0]) return sendError(res, 400, "That clock-in choice is unavailable.");
      res.status(201).json(rows[0]);
    } catch (error) {
      if ((error as { code?: string }).code === "23505") return sendError(res, 409, "You are already clocked in.");
      sendError(res, 500, "Unable to clock in.");
    }
  });

  app.post("/api/clock/clock-out", requireAuth, async (req: AuthRequest, res) => {
    try {
      const { rows } = await database.query(
        `UPDATE clock_entries SET clock_out_at = NOW(), updated_at = NOW()
         WHERE user_id = $1 AND clock_out_at IS NULL
         RETURNING id, user_id AS "userId", mask_label AS "maskLabel",
                   clock_in_at AS "clockInAt", clock_out_at AS "clockOutAt"`,
        [req.clockUser!.id],
      );
      if (!rows[0]) return sendError(res, 409, "You are not currently clocked in.");
      res.json(rows[0]);
    } catch {
      sendError(res, 500, "Unable to clock out.");
    }
  });

  app.get("/api/clock/entries", requireAuth, async (req: AuthRequest, res) => {
    const all = req.query.all === "true" && req.clockUser!.role === "admin";
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const startAt = req.query.startAt;
    const endBefore = req.query.endBefore;
    const dateFiltered = startAt !== undefined || endBefore !== undefined;
    if (dateFiltered && req.clockUser!.role !== "admin") {
      return sendError(res, 403, "Administrator access is required to filter all time records.");
    }
    if ((startAt !== undefined && !isIsoDateTime(startAt)) || (endBefore !== undefined && !isIsoDateTime(endBefore))) {
      return sendError(res, 400, "The time-record date range is invalid.");
    }
    if (startAt && endBefore && new Date(startAt as string) >= new Date(endBefore as string)) {
      return sendError(res, 400, "The date-range start must be earlier than its end.");
    }
    const parameters: (boolean | string | number | null)[] = [
      all,
      req.clockUser!.id,
      startAt ?? null,
      endBefore ?? null,
    ];
    const limitClause = dateFiltered ? "" : "LIMIT $5";
    if (!dateFiltered) parameters.push(limit);
    try {
      const { rows } = await database.query(
        `SELECT e.id, e.user_id AS "userId", u.display_name AS "displayName",
                u.username, e.mask_id AS "maskId", e.mask_label AS "maskLabel",
                e.clock_in_at AS "clockInAt", e.clock_out_at AS "clockOutAt"
         FROM clock_entries e JOIN clock_users u ON u.id = e.user_id
         WHERE ($1::boolean OR e.user_id = $2)
           AND ($3::timestamptz IS NULL OR e.clock_in_at >= $3::timestamptz)
           AND ($4::timestamptz IS NULL OR e.clock_in_at < $4::timestamptz)
         ORDER BY e.clock_in_at DESC
         ${limitClause}`,
        parameters,
      );
      res.json(rows);
    } catch {
      sendError(res, 500, "Unable to load time records.");
    }
  });

  app.get("/api/clock/entries/export.csv", requireAuth, requireAdmin, async (req, res) => {
    const { startAt, endBefore } = req.query;
    if (!isIsoDateTime(startAt) || !isIsoDateTime(endBefore)) {
      return sendError(res, 400, "Choose a valid start and end date before exporting.");
    }
    if (new Date(startAt) >= new Date(endBefore)) {
      return sendError(res, 400, "The date-range start must be earlier than its end.");
    }
    try {
      const { rows } = await database.query<{
        displayName: string;
        maskLabel: string;
        clockInAt: Date;
        clockOutAt: Date | null;
      }>(
        `SELECT u.display_name AS "displayName", e.mask_label AS "maskLabel",
                e.clock_in_at AS "clockInAt", e.clock_out_at AS "clockOutAt"
         FROM clock_entries e JOIN clock_users u ON u.id = e.user_id
         WHERE e.clock_in_at >= $1::timestamptz
           AND e.clock_in_at < $2::timestamptz
         ORDER BY e.clock_in_at ASC, u.display_name ASC`,
        [startAt, endBefore],
      );
      const header = ["Staff", "Mask", "Clock-in (UTC)", "Clock-out (UTC)", "Duration (hours)"];
      const records = rows.map((entry) => {
        const clockIn = new Date(entry.clockInAt);
        const clockOut = entry.clockOutAt ? new Date(entry.clockOutAt) : null;
        const durationHours = clockOut
          ? ((clockOut.getTime() - clockIn.getTime()) / 3_600_000).toFixed(2)
          : "";
        return [
          entry.displayName,
          entry.maskLabel,
          clockIn.toISOString(),
          clockOut?.toISOString() ?? "",
          durationHours,
        ];
      });
      const csv = [header, ...records]
        .map((row) => row.map((cell) => csvCell(cell)).join(","))
        .join("\r\n");
      res
        .status(200)
        .type("text/csv")
        .set("Content-Disposition", 'attachment; filename="payroll-records.csv"')
        .send(csv);
    } catch {
      sendError(res, 500, "Unable to export time records.");
    }
  });

  app.get("/api/clock/entries/:id/history", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { rows } = await database.query(
        `SELECT c.id, c.entry_id AS "entryId", c.admin_id AS "adminId",
                c.admin_username AS "adminUsername", c.admin_display_name AS "adminDisplayName",
                c.before_values AS "beforeValues", c.after_values AS "afterValues",
                c.changed_at AS "changedAt"
         FROM clock_entry_changes c
         WHERE c.entry_id = $1
         ORDER BY c.changed_at DESC`,
        [req.params.id],
      );
      res.json(rows);
    } catch {
      sendError(res, 500, "Unable to load time-record history.");
    }
  });

  app.get("/api/clock/users", requireAuth, requireAdmin, async (_req, res) => {
    try {
      const { rows } = await database.query<UserRow>(
        `SELECT id, username, display_name AS "displayName", role, is_active AS "isActive",
                must_change_password AS "mustChangePassword"
         FROM clock_users ORDER BY created_at DESC`,
      );
      res.json(rows);
    } catch {
      sendError(res, 500, "Unable to load staff accounts.");
    }
  });

  app.post("/api/clock/users", requireAuth, requireAdmin, async (req, res) => {
    const account = validateAccountInput(req.body || {});
    if (!("username" in account)) return sendError(res, 400, account.error);
    const role = req.body.role === "admin" ? "admin" : "staff";
    try {
      const { rows } = await database.query<UserRow>(
        `INSERT INTO clock_users (username, display_name, role, password_hash, must_change_password)
         VALUES ($1, $2, $3, $4, true)
         RETURNING id, username, display_name AS "displayName", role, is_active AS "isActive",
                   must_change_password AS "mustChangePassword"`,
        [account.username, account.displayName, role, hashPassword(account.password)],
      );
      res.status(201).json(rows[0]);
    } catch (error) {
      if ((error as { code?: string }).code === "23505") return sendError(res, 409, "That username is already in use.");
      sendError(res, 500, "Unable to create staff account.");
    }
  });

  app.patch("/api/clock/users/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    const { role, isActive, displayName, password } = req.body || {};
    if (role !== undefined && role !== "admin" && role !== "staff") return sendError(res, 400, "Role must be staff or admin.");
    if (displayName !== undefined && (typeof displayName !== "string" || displayName.trim().length < 2 || displayName.trim().length > 80)) {
      return sendError(res, 400, "Display name must be between 2 and 80 characters.");
    }
    if (password !== undefined && (typeof password !== "string" || password.length < 12 || password.length > 200)) {
      return sendError(res, 400, "Temporary password must be at least 12 characters.");
    }
    try {
      const current = await database.query<UserRow>(
        `SELECT id, username, display_name AS "displayName", role, is_active AS "isActive",
                must_change_password AS "mustChangePassword"
         FROM clock_users WHERE id = $1`,
        [req.params.id],
      );
      const user = current.rows[0];
      if (!user) return sendError(res, 404, "Staff account not found.");
      const demoting = user.role === "admin" && role === "staff";
      const disabling = user.role === "admin" && isActive === false;
      if ((demoting || disabling) && user.isActive) {
        const { rows } = await database.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM clock_users
           WHERE role = 'admin' AND is_active = true`,
        );
        if (Number(rows[0]?.count) <= 1) return sendError(res, 409, "Keep at least one active administrator.");
      }
      const updated = await database.query<UserRow>(
        `UPDATE clock_users
         SET role = COALESCE($1, role),
             is_active = COALESCE($2, is_active),
             display_name = COALESCE($3, display_name),
             password_hash = COALESCE($4, password_hash),
             must_change_password = CASE WHEN $4::text IS NULL THEN must_change_password ELSE true END
         WHERE id = $5
         RETURNING id, username, display_name AS "displayName", role, is_active AS "isActive",
                   must_change_password AS "mustChangePassword"`,
        [
          role ?? null,
          typeof isActive === "boolean" ? isActive : null,
          typeof displayName === "string" ? displayName.trim() : null,
          typeof password === "string" ? hashPassword(password) : null,
          req.params.id,
        ],
      );
      if (password !== undefined || isActive === false) {
        await database.query("DELETE FROM clock_sessions WHERE user_id = $1", [req.params.id]);
      }
      res.json(updated.rows[0]);
    } catch {
      sendError(res, 500, "Unable to update staff account.");
    }
  });

  app.patch("/api/clock/entries/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    const { clockInAt, clockOutAt, maskId } = req.body || {};
    const parseDate = (value: unknown) => {
      if (value === null) return null;
      if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return undefined;
      return new Date(value);
    };
    const clockIn = clockInAt === undefined ? undefined : parseDate(clockInAt);
    const clockOut = clockOutAt === undefined ? undefined : parseDate(clockOutAt);
    if (clockInAt !== undefined && !clockIn) return sendError(res, 400, "Clock-in time is invalid.");
    if (clockOutAt !== undefined && clockOutAt !== null && !clockOut) return sendError(res, 400, "Clock-out time is invalid.");
    if (maskId !== undefined && (typeof maskId !== "string" || !maskId)) {
      return sendError(res, 400, "Clock-in choice is invalid.");
    }
    let client: PoolClient | undefined;
    let transactionStarted = false;
    let clientReleased = false;
    try {
      client = await database.connect();
      await client.query("BEGIN");
      transactionStarted = true;
      const current = await client.query<{
        clockInAt: Date;
        clockOutAt: Date | null;
        maskId: string | null;
        maskLabel: string;
      }>(
        `SELECT clock_in_at AS "clockInAt", clock_out_at AS "clockOutAt",
                mask_id AS "maskId", mask_label AS "maskLabel"
         FROM clock_entries WHERE id = $1 FOR UPDATE`,
        [req.params.id],
      );
      const before = current.rows[0];
      if (!before) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return sendError(res, 404, "Time record not found.");
      }

      const finalClockIn = clockIn instanceof Date ? clockIn : before.clockInAt;
      const finalClockOut = clockOutAt === undefined ? before.clockOutAt : clockOut;
      if (finalClockOut && finalClockOut <= finalClockIn) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return sendError(res, 400, "Clock-out must be later than clock-in.");
      }

      let finalMaskId = before.maskId;
      let finalMaskLabel = before.maskLabel;
      if (maskId !== undefined) {
        const selectedMask = await client.query<{ id: string; label: string }>(
          "SELECT id, label FROM clock_masks WHERE id = $1",
          [maskId],
        );
        if (!selectedMask.rows[0]) {
          await client.query("ROLLBACK");
          transactionStarted = false;
          return sendError(res, 404, "Time record or selected choice not found.");
        }
        finalMaskId = selectedMask.rows[0].id;
        finalMaskLabel = selectedMask.rows[0].label;
      }

      const { rows } = await client.query(
        `UPDATE clock_entries
         SET clock_in_at = $1, clock_out_at = $2, mask_id = $3, mask_label = $4,
             updated_at = NOW()
         WHERE id = $5
         RETURNING id, user_id AS "userId", mask_id AS "maskId", mask_label AS "maskLabel",
                   clock_in_at AS "clockInAt", clock_out_at AS "clockOutAt"`,
        [finalClockIn, finalClockOut, finalMaskId, finalMaskLabel, req.params.id],
      );
      const after = rows[0];
      await client.query(
        `INSERT INTO clock_entry_changes
           (entry_id, admin_id, admin_username, admin_display_name, before_values, after_values)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
        [
          req.params.id,
          req.clockUser!.id,
          req.clockUser!.username,
          req.clockUser!.displayName,
          JSON.stringify({
            clockInAt: before.clockInAt.toISOString(),
            clockOutAt: before.clockOutAt?.toISOString() ?? null,
            maskId: before.maskId,
            maskLabel: before.maskLabel,
          }),
          JSON.stringify({
            clockInAt: after.clockInAt.toISOString(),
            clockOutAt: after.clockOutAt?.toISOString() ?? null,
            maskId: after.maskId,
            maskLabel: after.maskLabel,
          }),
        ],
      );
      await client.query("COMMIT");
      transactionStarted = false;
      res.json(after);
    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
        } catch {
          client.release(error instanceof Error ? error : true);
          clientReleased = true;
          return sendError(res, 500, "Unable to correct time record.");
        }
        transactionStarted = false;
      }
      if ((error as { code?: string }).code === "23505") {
        return sendError(res, 409, "This correction would create another active time record.");
      }
      sendError(res, 500, "Unable to correct time record.");
    } finally {
      if (client && !clientReleased) client.release();
    }
  });
}

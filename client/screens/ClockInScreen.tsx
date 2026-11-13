import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { ThemedText } from "@/components/ThemedText";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import {
  clockRequest,
  clockRequestText,
  type ClockEntry,
  type ClockEntryChange,
  type ClockMask,
  type ClockSession,
  type ClockUser,
} from "@/lib/clock-api";

type ScreenStatus = "checking" | "setup" | "login" | "ready" | "unavailable";

function formatDate(value: string | null) {
  if (!value) return "In progress";
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function elapsed(start: string, end?: string | null) {
  const milliseconds = Math.max(0, (end ? new Date(end).getTime() : Date.now()) - new Date(start).getTime());
  const totalMinutes = Math.floor(milliseconds / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
}

function localDateBoundary(value: string, dayOffset = 0) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1000 || year > 9998) return null;
  const selectedDay = new Date(year, month - 1, day);
  if (
    selectedDay.getFullYear() !== year ||
    selectedDay.getMonth() !== month - 1 ||
    selectedDay.getDate() !== day
  ) {
    return null;
  }
  try {
    return new Date(year, month - 1, day + dayOffset).toISOString();
  } catch {
    return null;
  }
}

function payrollPeriodBounds(from: string, through: string) {
  const startAt = localDateBoundary(from);
  const endDate = localDateBoundary(through);
  const endBefore = localDateBoundary(through, 1);
  if (!startAt || !endDate || !endBefore || from > through) {
    throw new Error("Enter a valid start and end date in YYYY-MM-DD format.");
  }
  return { startAt, endBefore };
}

async function downloadPayrollCsv(csv: string, filename: string) {
  const contents = `\uFEFF${csv}`;
  if (Platform.OS === "web") {
    const blob = new Blob([contents], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  if (!FileSystem.cacheDirectory) throw new Error("Unable to create the payroll export file.");
  const fileUri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(fileUri, contents, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is not available on this device.");
  }
  await Sharing.shareAsync(fileUri, {
    dialogTitle: "Export payroll records",
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
  });
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  theme,
  autoCapitalize = "none",
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
  theme: ReturnType<typeof useTheme>["theme"];
  autoCapitalize?: "none" | "words" | "sentences";
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        style={[
          styles.input,
          { color: theme.text, backgroundColor: theme.backgroundRoot, borderColor: theme.backgroundSecondary },
        ]}
        accessibilityLabel={label}
      />
    </View>
  );
}

export default function ClockInScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const [screenStatus, setScreenStatus] = useState<ScreenStatus>("checking");
  const [session, setSession] = useState<ClockSession | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [setupCode, setSetupCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [masks, setMasks] = useState<ClockMask[]>([]);
  const [entries, setEntries] = useState<ClockEntry[]>([]);
  const [users, setUsers] = useState<ClockUser[]>([]);
  const [recordStartDate, setRecordStartDate] = useState("");
  const [recordEndDate, setRecordEndDate] = useState("");
  const [appliedRecordRange, setAppliedRecordRange] = useState<{ from: string; through: string } | null>(null);
  const [selectedMask, setSelectedMask] = useState("");
  const [newMask, setNewMask] = useState("");
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffUsername, setNewStaffUsername] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");
  const [newStaffRole, setNewStaffRole] = useState<"staff" | "admin">("staff");
  const [resetPassword, setResetPassword] = useState("");
  const [editingEntry, setEditingEntry] = useState<ClockEntry | null>(null);
  const [editClockIn, setEditClockIn] = useState("");
  const [editClockOut, setEditClockOut] = useState("");
  const [editMaskId, setEditMaskId] = useState("");
  const [historyEntryId, setHistoryEntryId] = useState<string | null>(null);
  const [entryHistory, setEntryHistory] = useState<ClockEntryChange[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyRequestId = useRef(0);

  const activeEntry = useMemo(
    () => entries.find((entry) => entry.userId === session?.user.id && !entry.clockOutAt),
    [entries, session],
  );
  const admin = session?.user.role === "admin";

  const loadDashboard = useCallback(async (
    token: string,
    role: ClockUser["role"],
    range?: { startAt: string; endBefore: string },
  ) => {
    const entryParams = new URLSearchParams();
    entryParams.set("limit", role === "admin" ? "100" : "30");
    if (role === "admin") entryParams.set("all", "true");
    if (range) {
      entryParams.set("startAt", range.startAt);
      entryParams.set("endBefore", range.endBefore);
    }
    const [availableMasks, recentEntries] = await Promise.all([
      clockRequest<ClockMask[]>(`/masks${role === "admin" ? "?all=true" : ""}`, token),
      clockRequest<ClockEntry[]>(`/entries?${entryParams.toString()}`, token),
    ]);
    setMasks(availableMasks);
    setEntries(recentEntries);
    if (role === "admin") setUsers(await clockRequest<ClockUser[]>("/users", token));
    else setUsers([]);
    setSelectedMask((current) =>
      availableMasks.some((mask) => mask.id === current && mask.isActive)
        ? current
        : availableMasks.find((mask) => mask.isActive)?.id || "",
    );
  }, []);

  useEffect(() => {
    let mounted = true;
    clockRequest<{ needsSetup: boolean }>("/status")
      .then(({ needsSetup }) => {
        if (mounted) setScreenStatus(needsSetup ? "setup" : "login");
      })
      .catch((requestError: Error) => {
        if (mounted) {
          setError(requestError.message);
          setScreenStatus("unavailable");
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    if (session.user.mustChangePassword) {
      setScreenStatus("ready");
      return;
    }
    loadDashboard(session.token, session.user.role).catch((requestError: Error) => setError(requestError.message));
  }, [loadDashboard, session]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const signIn = () =>
    run(async () => {
      const result = await clockRequest<ClockSession>("/login", undefined, "POST", { username, password });
      setSession(result);
      setPassword("");
      setScreenStatus("ready");
    });

  const setupAdmin = () =>
    run(async () => {
      const result = await clockRequest<ClockSession>("/setup", undefined, "POST", {
        setupCode,
        displayName,
        username,
        password,
      });
      setSession(result);
      setSetupCode("");
      setPassword("");
      setScreenStatus("ready");
    });

  const submitPasswordChange = () =>
    run(async () => {
      await clockRequest("/password", session!.token, "POST", {
        currentPassword,
        newPassword,
      });
      const updated = { ...session!, user: { ...session!.user, mustChangePassword: false } };
      setSession(updated);
      setCurrentPassword("");
      setNewPassword("");
      await loadDashboard(updated.token, updated.user.role);
    });

  const refresh = () => {
    const range = appliedRecordRange
      ? payrollPeriodBounds(appliedRecordRange.from, appliedRecordRange.through)
      : undefined;
    return loadDashboard(session!.token, session!.user.role, range);
  };

  const applyRecordPeriod = () =>
    run(async () => {
      const from = recordStartDate.trim();
      const through = recordEndDate.trim();
      const range = payrollPeriodBounds(from, through);
      await loadDashboard(session!.token, session!.user.role, range);
      setAppliedRecordRange({ from, through });
    });

  const clearRecordPeriod = () =>
    run(async () => {
      setRecordStartDate("");
      setRecordEndDate("");
      setAppliedRecordRange(null);
      await loadDashboard(session!.token, session!.user.role);
    });

  const exportPayrollPeriod = () =>
    run(async () => {
      if (!appliedRecordRange) return;
      const { startAt, endBefore } = payrollPeriodBounds(
        appliedRecordRange.from,
        appliedRecordRange.through,
      );
      const params = new URLSearchParams({ startAt, endBefore });
      const csv = await clockRequestText(
        `/entries/export.csv?${params.toString()}`,
        session!.token,
      );
      await downloadPayrollCsv(
        csv,
        `payroll-records-${appliedRecordRange.from}-${appliedRecordRange.through}.csv`,
      );
    });

  const clockIn = () =>
    run(async () => {
      await clockRequest("/clock-in", session!.token, "POST", { maskId: selectedMask });
      await refresh();
    });

  const clockOut = () =>
    run(async () => {
      await clockRequest("/clock-out", session!.token, "POST");
      await refresh();
    });

  const signOut = () =>
    run(async () => {
      await clockRequest("/logout", session!.token, "POST");
      setSession(null);
      setMasks([]);
      setEntries([]);
      setUsers([]);
      setRecordStartDate("");
      setRecordEndDate("");
      setAppliedRecordRange(null);
      setScreenStatus("login");
    });

  const createStaff = () =>
    run(async () => {
      await clockRequest("/users", session!.token, "POST", {
        displayName: newStaffName,
        username: newStaffUsername,
        password: newStaffPassword,
        role: newStaffRole,
      });
      setNewStaffName("");
      setNewStaffUsername("");
      setNewStaffPassword("");
      await refresh();
    });

  const updateStaff = (user: ClockUser, changes: Record<string, unknown>) =>
    run(async () => {
      await clockRequest(`/users/${user.id}`, session!.token, "PATCH", changes);
      await refresh();
    });

  const addMask = () =>
    run(async () => {
      await clockRequest("/masks", session!.token, "POST", { label: newMask });
      setNewMask("");
      await refresh();
    });

  const toggleMask = (mask: ClockMask) =>
    run(async () => {
      await clockRequest(`/masks/${mask.id}`, session!.token, "PATCH", { isActive: !mask.isActive });
      await refresh();
    });

  const startEditing = (entry: ClockEntry) => {
    setEditingEntry(entry);
    setEditClockIn(new Date(entry.clockInAt).toISOString());
    setEditClockOut(entry.clockOutAt ? new Date(entry.clockOutAt).toISOString() : "");
    setEditMaskId(entry.maskId || "");
  };

  const saveEntry = () =>
    run(async () => {
      if (!editingEntry) return;
      const savedEntryId = editingEntry.id;
      await clockRequest(`/entries/${editingEntry.id}`, session!.token, "PATCH", {
        clockInAt: editClockIn,
        clockOutAt: editClockOut.trim() ? editClockOut : null,
        ...(editMaskId ? { maskId: editMaskId } : {}),
      });
      setEditingEntry(null);
      if (historyEntryId === savedEntryId) {
        historyRequestId.current += 1;
        setHistoryEntryId(null);
        setEntryHistory([]);
        setHistoryLoading(false);
      }
      await refresh();
    });

  const toggleEntryHistory = async (entryId: string) => {
    if (historyEntryId === entryId) {
      historyRequestId.current += 1;
      setHistoryEntryId(null);
      setHistoryLoading(false);
      return;
    }
    const requestId = ++historyRequestId.current;
    setHistoryEntryId(entryId);
    setEntryHistory([]);
    setHistoryLoading(true);
    setError("");
    try {
      const history = await clockRequest<ClockEntryChange[]>(`/entries/${entryId}/history`, session!.token);
      if (historyRequestId.current === requestId) setEntryHistory(history);
    } catch (requestError) {
      if (historyRequestId.current === requestId) {
        setError(requestError instanceof Error ? requestError.message : "Unable to load time-record history.");
      }
    } finally {
      if (historyRequestId.current === requestId) setHistoryLoading(false);
    }
  };

  const panelStyle = { backgroundColor: theme.backgroundDefault };
  const recordPeriodApplied = Boolean(
    appliedRecordRange &&
    appliedRecordRange.from === recordStartDate.trim() &&
    appliedRecordRange.through === recordEndDate.trim(),
  );

  if (screenStatus === "checking") {
    return (
      <View style={[styles.centered, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator color={Colors.dark.primary} />
        <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>Checking clock-in setup…</ThemedText>
      </View>
    );
  }

  if (screenStatus === "unavailable") {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
        contentContainerStyle={[styles.page, { paddingTop: headerHeight + Spacing.xl }]}
      >
        <View style={[styles.panel, panelStyle]}>
          <Feather name="database" size={28} color={Colors.dark.secondary} />
          <ThemedText type="h3" style={styles.panelTitle}>Clock-in is not ready</ThemedText>
          <ThemedText style={{ color: theme.textSecondary }}>
            The timekeeping database may need its schema applied. {error}
          </ThemedText>
        </View>
      </ScrollView>
    );
  }

  if (!session) {
    const firstSetup = screenStatus === "setup";
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
        contentContainerStyle={[
          styles.page,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: tabBarHeight + insets.bottom + Spacing.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.panel, panelStyle]}>
          <View style={[styles.heroIcon, { backgroundColor: `${Colors.dark.primary}22` }]}>
            <Feather name={firstSetup ? "shield" : "clock"} size={27} color={Colors.dark.primary} />
          </View>
          <ThemedText type="h3">{firstSetup ? "Set up CHTK admin" : "Staff clock-in"}</ThemedText>
          <ThemedText style={{ color: theme.textSecondary }}>
            {firstSetup
              ? "Create the first administrator with the one-time setup code stored in Replit Secrets."
              : "Sign in with your CHTK staff account to clock in or out."}
          </ThemedText>
          {firstSetup ? (
            <>
              <Field label="One-time setup code" value={setupCode} onChangeText={setSetupCode} placeholder="Enter your private setup code" secureTextEntry theme={theme} />
              <Field label="Your name" value={displayName} onChangeText={setDisplayName} placeholder="Full name" autoCapitalize="words" theme={theme} />
            </>
          ) : null}
          <Field label="Username" value={username} onChangeText={setUsername} placeholder="CHTK username" theme={theme} />
          <Field label={firstSetup ? "Admin password" : "Password"} value={password} onChangeText={setPassword} placeholder="At least 12 characters" secureTextEntry theme={theme} />
          <ActionButton
            label={firstSetup ? "Create administrator" : "Sign in"}
            icon={firstSetup ? "shield" : "log-in"}
            onPress={firstSetup ? setupAdmin : signIn}
            busy={busy}
            disabled={busy}
          />
          {error ? <Notice message={error} /> : null}
          <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
            Staff accounts are created by an administrator. Contact your CHTK admin if you need an account.
          </ThemedText>
        </View>
      </ScrollView>
    );
  }

  if (session.user.mustChangePassword) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
        contentContainerStyle={[styles.page, { paddingTop: headerHeight + Spacing.xl, paddingBottom: tabBarHeight + Spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.panel, panelStyle]}>
          <Feather name="key" size={26} color={Colors.dark.secondary} />
          <ThemedText type="h3">Set a new password</ThemedText>
          <ThemedText style={{ color: theme.textSecondary }}>Your administrator gave you a temporary password. Change it before using the time clock.</ThemedText>
          <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Temporary password" secureTextEntry theme={theme} />
          <Field label="New password" value={newPassword} onChangeText={setNewPassword} placeholder="At least 12 characters" secureTextEntry theme={theme} />
          <ActionButton label="Save new password" icon="check" onPress={submitPasswordChange} busy={busy} disabled={busy} />
          {error ? <Notice message={error} /> : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={[
        styles.page,
        { paddingTop: headerHeight + Spacing.xl, paddingBottom: tabBarHeight + insets.bottom + Spacing.xl },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headingRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <ThemedText type="h3">Time clock</ThemedText>
          <ThemedText style={{ color: theme.textSecondary }}>
            {session.user.displayName} · {admin ? "Administrator" : "Staff"}
          </ThemedText>
        </View>
        <Pressable onPress={() => void signOut()} accessibilityRole="button" accessibilityLabel="Sign out" style={styles.iconButton}>
          <Feather name="log-out" size={19} color={theme.textSecondary} />
        </Pressable>
      </View>

      <View style={[styles.clockCard, { backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.liveLabel}>
          <View style={[styles.statusDot, { backgroundColor: activeEntry ? Colors.dark.success : theme.textSecondary }]} />
          <ThemedText style={{ color: activeEntry ? Colors.dark.success : theme.textSecondary, fontWeight: "700", letterSpacing: 1 }}>
            {activeEntry ? "CLOCKED IN" : "NOT CLOCKED IN"}
          </ThemedText>
        </View>
        <ThemedText style={styles.clockTime}>
          {new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
        </ThemedText>
        <ThemedText style={{ color: theme.textSecondary }}>
          {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
        </ThemedText>
        {activeEntry ? (
          <>
            <View style={styles.currentChoice}>
              <Feather name="tag" size={16} color={Colors.dark.secondary} />
              <ThemedText>{activeEntry.maskLabel}</ThemedText>
              <ThemedText style={{ color: theme.textSecondary }}>· {elapsed(activeEntry.clockInAt)}</ThemedText>
            </View>
            <ActionButton label="Clock out" icon="log-out" onPress={clockOut} busy={busy} disabled={busy} danger />
          </>
        ) : (
          <>
            <ThemedText style={styles.sectionLabel}>SELECT CLOCK-IN MASK</ThemedText>
            <View style={styles.maskGrid}>
              {masks.filter((mask) => mask.isActive).map((mask) => (
                <Pressable
                  key={mask.id}
                  onPress={() => setSelectedMask(mask.id)}
                  style={[
                    styles.maskOption,
                    {
                      backgroundColor: selectedMask === mask.id ? `${Colors.dark.primary}22` : theme.backgroundRoot,
                      borderColor: selectedMask === mask.id ? Colors.dark.primary : theme.backgroundSecondary,
                    },
                  ]}
                >
                  <ThemedText style={{ color: selectedMask === mask.id ? Colors.dark.primary : theme.text, fontWeight: "600" }}>
                    {mask.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
            <ActionButton label="Clock in" icon="log-in" onPress={clockIn} busy={busy} disabled={busy || !selectedMask} />
          </>
        )}
      </View>

      {error ? <Notice message={error} /> : null}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <ThemedText type="h4">
            {admin ? (appliedRecordRange ? "Time records" : "Recent time records") : "Your recent time"}
          </ThemedText>
          <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>{entries.length} shown</ThemedText>
        </View>
        {admin ? (
          <View style={[styles.filterPanel, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={{ fontWeight: "700" }}>Payroll period</ThemedText>
            <View style={styles.dateFilterRow}>
              <View style={styles.dateFilterField}>
                <Field
                  label="Start date"
                  value={recordStartDate}
                  onChangeText={setRecordStartDate}
                  placeholder="YYYY-MM-DD"
                  theme={theme}
                />
              </View>
              <View style={styles.dateFilterField}>
                <Field
                  label="End date"
                  value={recordEndDate}
                  onChangeText={setRecordEndDate}
                  placeholder="YYYY-MM-DD"
                  theme={theme}
                />
              </View>
            </View>
            <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
              Dates use your device’s local time.
            </ThemedText>
            {appliedRecordRange && !recordPeriodApplied ? (
              <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
                Dates changed. Apply the period to update records and export.
              </ThemedText>
            ) : null}
            <View style={styles.rowActions}>
              <ActionButton
                label="Apply period"
                icon="filter"
                onPress={applyRecordPeriod}
                busy={busy}
                disabled={busy}
              />
              <Pressable
                onPress={() => void clearRecordPeriod()}
                accessibilityRole="button"
                accessibilityLabel="Clear payroll period"
                style={styles.inlineAction}
                disabled={busy}
              >
                <ThemedText style={{ color: Colors.dark.secondary, fontWeight: "600" }}>Clear</ThemedText>
              </Pressable>
            </View>
            {recordPeriodApplied ? (
              <ActionButton
                label="Export CSV"
                icon="download"
                onPress={exportPayrollPeriod}
                busy={busy}
                disabled={busy}
              />
            ) : null}
          </View>
        ) : null}
        {entries.length ? entries.map((entry) => (
          <View key={entry.id} style={[styles.entryCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.entryTop}>
              <View style={{ flex: 1 }}>
                <ThemedText style={{ fontWeight: "700" }}>{entry.maskLabel}</ThemedText>
                {admin ? <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>{entry.displayName} · @{entry.username}</ThemedText> : null}
              </View>
              <ThemedText style={{ color: entry.clockOutAt ? theme.textSecondary : Colors.dark.success, fontSize: 12, fontWeight: "700" }}>
                {entry.clockOutAt ? elapsed(entry.clockInAt, entry.clockOutAt) : "ACTIVE"}
              </ThemedText>
            </View>
            <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
              {formatDate(entry.clockInAt)} — {entry.clockOutAt ? formatDate(entry.clockOutAt) : "Still clocked in"}
            </ThemedText>
            {admin ? (
              <>
                <View style={styles.rowActions}>
                  <Pressable onPress={() => startEditing(entry)} style={styles.inlineAction} accessibilityRole="button" accessibilityLabel="Correct time record">
                    <Feather name="edit-2" size={14} color={Colors.dark.secondary} />
                    <ThemedText style={{ color: Colors.dark.secondary, fontWeight: "600" }}>Correct record</ThemedText>
                  </Pressable>
                  <Pressable
                    onPress={() => void toggleEntryHistory(entry.id)}
                    style={styles.inlineAction}
                    accessibilityRole="button"
                    accessibilityLabel={historyEntryId === entry.id ? "Hide change history" : "View change history"}
                  >
                    <Feather name="clock" size={14} color={Colors.dark.secondary} />
                    <ThemedText style={{ color: Colors.dark.secondary, fontWeight: "600" }}>
                      {historyEntryId === entry.id ? "Hide history" : "Change history"}
                    </ThemedText>
                  </Pressable>
                </View>
                {historyEntryId === entry.id ? (
                  <View style={[styles.historyPanel, { borderColor: theme.backgroundSecondary }]}>
                    <ThemedText style={{ fontWeight: "700" }}>Administrator changes</ThemedText>
                    {historyLoading ? (
                      <ActivityIndicator color={Colors.dark.primary} />
                    ) : entryHistory.length ? entryHistory.map((change) => (
                      <View key={change.id} style={[styles.historyItem, { borderColor: theme.backgroundSecondary }]}>
                        <ThemedText style={{ fontWeight: "600" }}>
                          {change.adminDisplayName} · @{change.adminUsername} · {formatDate(change.changedAt)}
                        </ThemedText>
                        <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
                          Before: {formatDate(change.beforeValues.clockInAt)} — {formatDate(change.beforeValues.clockOutAt)}
                          {" · "}{change.beforeValues.maskLabel}
                        </ThemedText>
                        <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
                          After: {formatDate(change.afterValues.clockInAt)} — {formatDate(change.afterValues.clockOutAt)}
                          {" · "}{change.afterValues.maskLabel}
                        </ThemedText>
                      </View>
                    )) : (
                      <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>No administrator changes recorded.</ThemedText>
                    )}
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        )) : (
          <View style={[styles.emptyCard, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={{ color: theme.textSecondary }}>No time records yet.</ThemedText>
          </View>
        )}
      </View>

      {admin ? (
        <View style={styles.section}>
          <ThemedText type="h4">Admin controls</ThemedText>

          <View style={[styles.panel, panelStyle]}>
            <ThemedText type="h4">Staff accounts</ThemedText>
            <Field label="Staff name" value={newStaffName} onChangeText={setNewStaffName} placeholder="Full name" autoCapitalize="words" theme={theme} />
            <Field label="Username" value={newStaffUsername} onChangeText={setNewStaffUsername} placeholder="3–32 characters" theme={theme} />
            <Field label="Temporary password" value={newStaffPassword} onChangeText={setNewStaffPassword} placeholder="At least 12 characters" secureTextEntry theme={theme} />
            <View style={styles.roleRow}>
              {(["staff", "admin"] as const).map((role) => (
                <ChoiceButton key={role} label={role === "staff" ? "Staff account" : "Admin account"} selected={newStaffRole === role} onPress={() => setNewStaffRole(role)} theme={theme} />
              ))}
            </View>
            <ActionButton label="Create account" icon="user-plus" onPress={createStaff} busy={busy} disabled={busy} />
            <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
              New staff must change the temporary password at first sign-in.
            </ThemedText>
            <View style={styles.adminList}>
              {users.map((user) => (
                <View key={user.id} style={[styles.adminRow, { borderColor: theme.backgroundSecondary }]}>
                  <View style={{ flex: 1 }}>
                    <ThemedText style={{ fontWeight: "700" }}>{user.displayName}</ThemedText>
                    <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
                      @{user.username} · {user.role} · {user.isActive ? "Active" : "Disabled"}
                    </ThemedText>
                  </View>
                  {user.id !== session.user.id ? (
                    <View style={styles.rowActions}>
                      <Pressable onPress={() => void updateStaff(user, { role: user.role === "admin" ? "staff" : "admin" })} accessibilityRole="button" accessibilityLabel="Change staff role" style={styles.smallIconButton}>
                        <Feather name="shield" size={16} color={Colors.dark.secondary} />
                      </Pressable>
                      <Pressable onPress={() => void updateStaff(user, { isActive: !user.isActive })} accessibilityRole="button" accessibilityLabel={user.isActive ? "Disable staff account" : "Enable staff account"} style={styles.smallIconButton}>
                        <Feather name={user.isActive ? "user-x" : "user-check"} size={16} color={user.isActive ? Colors.dark.error : Colors.dark.success} />
                      </Pressable>
                      <Pressable
                        onPress={() => resetPassword.trim().length >= 12 && void updateStaff(user, { password: resetPassword })}
                        accessibilityRole="button"
                        accessibilityLabel="Reset staff password"
                        style={[styles.smallIconButton, resetPassword.length < 12 && { opacity: 0.35 }]}
                      >
                        <Feather name="key" size={16} color={Colors.dark.primary} />
                      </Pressable>
                    </View>
                  ) : (
                    <ThemedText style={{ color: theme.textSecondary, fontSize: 11 }}>You</ThemedText>
                  )}
                </View>
              ))}
            </View>
            <Field label="Temporary password for reset" value={resetPassword} onChangeText={setResetPassword} placeholder="At least 12 characters" secureTextEntry theme={theme} />
          </View>

          <View style={[styles.panel, panelStyle]}>
            <ThemedText type="h4">Clock-in masks</ThemedText>
            <Field label="Add a clock-in choice" value={newMask} onChangeText={setNewMask} placeholder="Department or activity" autoCapitalize="words" theme={theme} />
            <ActionButton label="Add choice" icon="plus" onPress={addMask} busy={busy} disabled={busy} />
            {masks.map((mask) => (
              <View key={mask.id} style={[styles.adminRow, { borderColor: theme.backgroundSecondary }]}>
                <ThemedText style={{ flex: 1, color: mask.isActive ? theme.text : theme.textSecondary }}>{mask.label}{mask.isActive ? "" : " (hidden)"}</ThemedText>
                <Pressable onPress={() => void toggleMask(mask)} style={styles.inlineAction} accessibilityRole="button">
                  <ThemedText style={{ color: mask.isActive ? Colors.dark.error : Colors.dark.success, fontWeight: "600" }}>
                    {mask.isActive ? "Hide" : "Restore"}
                  </ThemedText>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {editingEntry ? (
        <View style={[styles.panel, panelStyle]}>
          <View style={styles.sectionHeader}>
            <ThemedText type="h4">Correct time record</ThemedText>
            <Pressable onPress={() => setEditingEntry(null)} accessibilityLabel="Cancel edit" style={styles.iconButton}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          </View>
          <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
            Use an ISO date-time such as 2026-11-13T14:30:00-05:00. Leave clock-out blank to mark this shift active.
          </ThemedText>
          <Field label="Clock-in date and time" value={editClockIn} onChangeText={setEditClockIn} placeholder="2026-11-13T14:30:00-05:00" theme={theme} />
          <Field label="Clock-out date and time" value={editClockOut} onChangeText={setEditClockOut} placeholder="Leave blank for active shift" theme={theme} />
          <ThemedText style={styles.fieldLabel}>Clock-in mask</ThemedText>
          <View style={styles.maskGrid}>
            {masks.map((mask) => (
              <Pressable
                key={mask.id}
                onPress={() => setEditMaskId(mask.id)}
                style={[
                  styles.maskOption,
                  { borderColor: editMaskId === mask.id ? Colors.dark.primary : theme.backgroundSecondary },
                ]}
              >
                <ThemedText>{mask.label}</ThemedText>
              </Pressable>
            ))}
          </View>
          <ActionButton label="Save correction" icon="check" onPress={saveEntry} busy={busy} disabled={busy} />
          {error ? <Notice message={error} /> : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

function ActionButton({
  label,
  icon,
  onPress,
  busy,
  disabled,
  danger,
}: {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  busy: boolean;
  disabled: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.actionButton,
        { backgroundColor: danger ? Colors.dark.error : Colors.dark.primary, opacity: disabled || pressed ? 0.7 : 1 },
      ]}
    >
      {busy ? <ActivityIndicator color="#fff" /> : <Feather name={icon} size={18} color="#fff" />}
      <ThemedText style={{ color: "#fff", fontWeight: "700" }}>{label}</ThemedText>
    </Pressable>
  );
}

function ChoiceButton({
  label,
  selected,
  onPress,
  theme,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>["theme"];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.roleChoice,
        { borderColor: selected ? Colors.dark.primary : theme.backgroundSecondary },
        selected && { backgroundColor: `${Colors.dark.primary}22` },
      ]}
    >
      <ThemedText style={{ color: selected ? Colors.dark.primary : theme.text, fontSize: 12, fontWeight: "600" }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <View style={styles.notice}>
      <Feather name="alert-circle" size={16} color="#FF8080" />
      <ThemedText style={{ color: "#FFC0C0", flex: 1 }}>{message}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Spacing.lg, gap: Spacing.lg },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  panel: { padding: Spacing.lg, borderRadius: BorderRadius.md, gap: Spacing.md },
  panelTitle: { marginTop: Spacing.sm },
  heroIcon: { width: 54, height: 54, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: "700", letterSpacing: 0.3 },
  input: { minHeight: 48, borderRadius: BorderRadius.sm, borderWidth: 1, paddingHorizontal: Spacing.md, fontSize: 15 },
  actionButton: { minHeight: 50, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.lg, flexDirection: "row", gap: Spacing.sm, alignItems: "center", justifyContent: "center" },
  clockCard: { borderRadius: BorderRadius.lg, padding: Spacing.xl, gap: Spacing.md, alignItems: "center" },
  liveLabel: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  statusDot: { width: 9, height: 9, borderRadius: 5 },
  clockTime: { fontSize: 48, fontWeight: "800", letterSpacing: -1 },
  currentChoice: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: Spacing.xs, flexWrap: "wrap", justifyContent: "center" },
  sectionLabel: { fontSize: 11, letterSpacing: 1, fontWeight: "700", color: Colors.dark.secondary, marginTop: Spacing.sm },
  maskGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, width: "100%" },
  maskOption: { minHeight: 42, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.sm, borderWidth: 1, justifyContent: "center" },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  iconButton: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  smallIconButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  section: { gap: Spacing.md },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  filterPanel: { borderRadius: BorderRadius.md, padding: Spacing.md, gap: Spacing.sm },
  dateFilterRow: { flexDirection: "row", gap: Spacing.sm },
  dateFilterField: { flex: 1, minWidth: 120 },
  entryCard: { borderRadius: BorderRadius.md, padding: Spacing.md, gap: Spacing.sm },
  entryTop: { flexDirection: "row", gap: Spacing.sm, alignItems: "center" },
  historyPanel: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.sm, gap: Spacing.sm },
  historyItem: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.sm, gap: Spacing.xs },
  emptyCard: { borderRadius: BorderRadius.md, padding: Spacing.lg },
  inlineAction: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: Spacing.xs },
  roleRow: { flexDirection: "row", gap: Spacing.sm },
  roleChoice: { minHeight: 40, borderWidth: 1, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.md, justifyContent: "center" },
  adminList: { gap: Spacing.xs },
  adminRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.sm, marginTop: Spacing.xs },
  rowActions: { flexDirection: "row", alignItems: "center" },
  notice: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, padding: Spacing.md, backgroundColor: "#5D242A", borderRadius: BorderRadius.sm },
});

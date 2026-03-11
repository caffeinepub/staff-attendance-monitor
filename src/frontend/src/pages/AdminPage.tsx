import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Calendar,
  FilterX,
  Loader2,
  LogIn as LogInIcon,
  Search,
  ShieldCheck,
  ShieldX,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { ExternalBlob } from "../backend";
import type { Record_ } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAllRecords,
  useIsAdmin,
  useRecordsByDateRange,
} from "../hooks/useQueries";

function formatTimestamp(ts: bigint): string {
  const ms = Number(ts / 1_000_000n);
  return new Date(ms).toLocaleString();
}

function getBlobUrl(photoId: string): string {
  try {
    return ExternalBlob.fromURL(photoId).getDirectURL();
  } catch {
    return "";
  }
}

function PhotoThumb({ photoId }: { photoId: string }) {
  const [error, setError] = useState(false);
  const url = getBlobUrl(photoId);

  if (!url || error) {
    return (
      <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
        <Users className="h-4 w-4 text-muted-foreground" />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt="Staff selfie"
      className="h-10 w-10 rounded-md object-cover"
      onError={() => setError(true)}
    />
  );
}

function RecordsTable({ records }: { records: Record_[] }) {
  if (records.length === 0) {
    return (
      <div
        data-ocid="admin.empty_state"
        className="flex flex-col items-center justify-center py-16 text-center"
      >
        <Users className="h-12 w-12 text-muted-foreground mb-4 opacity-40" />
        <h3 className="font-display text-lg font-semibold text-foreground mb-1">
          No records found
        </h3>
        <p className="text-sm text-muted-foreground">
          Adjust your filters or check back later.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table data-ocid="admin.records_table">
        <TableHeader>
          <TableRow className="border-border bg-card hover:bg-card">
            <TableHead className="text-muted-foreground w-16">Photo</TableHead>
            <TableHead className="text-muted-foreground">Staff Name</TableHead>
            <TableHead className="text-muted-foreground">Employee ID</TableHead>
            <TableHead className="text-muted-foreground">Type</TableHead>
            <TableHead className="text-muted-foreground">Date & Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record, index) => (
            <TableRow
              key={`${record.employeeId}-${record.timestamp}`}
              data-ocid={`admin.row.${index + 1}`}
              className="border-border hover:bg-accent/30"
            >
              <TableCell>
                <PhotoThumb photoId={record.photoId} />
              </TableCell>
              <TableCell className="font-medium text-foreground">
                {record.staffName}
              </TableCell>
              <TableCell className="text-muted-foreground font-mono text-sm">
                {record.employeeId}
              </TableCell>
              <TableCell>
                {record.punchType === "in" ? (
                  <Badge className="bg-punch-in/15 text-punch-in border-punch-in/30 text-xs">
                    Punch In
                  </Badge>
                ) : (
                  <Badge className="bg-punch-out/15 text-punch-out border-punch-out/30 text-xs">
                    Punch Out
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {formatTimestamp(record.timestamp)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AdminDashboard() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchId, setSearchId] = useState("");

  const startTs = useMemo(() => {
    if (!startDate) return null;
    return BigInt(new Date(startDate).getTime()) * 1_000_000n;
  }, [startDate]);

  const endTs = useMemo(() => {
    if (!endDate) return null;
    // End of day
    const d = new Date(endDate);
    d.setHours(23, 59, 59, 999);
    return BigInt(d.getTime()) * 1_000_000n;
  }, [endDate]);

  const hasDateFilter = startDate && endDate;
  const { data: allRecords, isLoading: loadingAll } = useAllRecords();
  const { data: rangedRecords, isLoading: loadingRange } =
    useRecordsByDateRange(
      hasDateFilter ? startTs : null,
      hasDateFilter ? endTs : null,
    );

  const isLoading = hasDateFilter ? loadingRange : loadingAll;
  const baseRecords = hasDateFilter
    ? (rangedRecords ?? [])
    : (allRecords ?? []);

  const filteredRecords = useMemo(() => {
    if (!searchId.trim()) return baseRecords;
    return baseRecords.filter((r) =>
      r.employeeId.toLowerCase().includes(searchId.toLowerCase()),
    );
  }, [baseRecords, searchId]);

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setSearchId("");
  };

  const hasFilters = startDate || endDate || searchId;

  return (
    <div className="space-y-6">
      {/* Stats bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Records", value: allRecords?.length ?? 0 },
          {
            label: "Punch Ins",
            value: allRecords?.filter((r) => r.punchType === "in").length ?? 0,
          },
          {
            label: "Punch Outs",
            value: allRecords?.filter((r) => r.punchType === "out").length ?? 0,
          },
          {
            label: "Unique Staff",
            value: new Set(allRecords?.map((r) => r.employeeId) ?? []).size,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-border bg-card p-4"
          >
            <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
            {loadingAll ? (
              <Skeleton className="h-6 w-12" />
            ) : (
              <p className="font-display text-2xl font-bold text-foreground">
                {stat.value}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5 flex-1 min-w-36">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" /> Start Date
            </Label>
            <Input
              data-ocid="admin.date_start_input"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-input border-border h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5 flex-1 min-w-36">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" /> End Date
            </Label>
            <Input
              data-ocid="admin.date_end_input"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-input border-border h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5 flex-1 min-w-44">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Search className="h-3 w-3" /> Search by Employee ID
            </Label>
            <Input
              data-ocid="admin.search_input"
              placeholder="EMP-00142"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="bg-input border-border h-8 text-sm"
            />
          </div>
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="h-8 gap-1.5 border-border text-muted-foreground hover:text-foreground"
            >
              <FilterX className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2" data-ocid="admin.records_table">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <RecordsTable records={filteredRecords} />
      )}
    </div>
  );
}

export function AdminPage() {
  const { login, loginStatus, identity, isInitializing } =
    useInternetIdentity();
  const isLoggedIn = !!identity;
  const { data: isAdmin, isLoading: checkingAdmin } = useIsAdmin();

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md"
        >
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/15">
              <ShieldCheck className="h-8 w-8 text-primary" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground text-sm mb-8">
              Sign in with your administrator account to access attendance
              records and management tools.
            </p>
            <Button
              data-ocid="admin.login_button"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => login()}
              disabled={loginStatus === "logging-in"}
            >
              {loginStatus === "logging-in" ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogInIcon className="mr-2 h-4 w-4" />
                  Sign In to Continue
                </>
              )}
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (checkingAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/15">
              <ShieldX className="h-8 w-8 text-destructive" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">
              Access Denied
            </h1>
            <p className="text-muted-foreground text-sm">
              Your account does not have administrator privileges. Please
              contact your system administrator.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-background">
      {/* Header */}
      <div
        className="relative h-32 overflow-hidden"
        style={{
          backgroundImage:
            "url('/assets/generated/attendance-hero-bg.dim_1200x400.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-background/60" />
        <div className="relative container mx-auto px-4 md:px-6 h-full flex flex-col justify-center">
          <p className="text-xs font-medium uppercase tracking-widest text-primary mb-1">
            Admin Dashboard
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
            Attendance Records
          </h1>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8">
        <AdminDashboard />
      </div>
    </div>
  );
}

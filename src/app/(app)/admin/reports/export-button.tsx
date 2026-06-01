"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ReportRow = {
  name: string;
  email: string;
  week: string;
  resource: string;
  description: string;
  minutes: number;
  signature: string;
  signedAt: string;
  reviewed: string;
};

function toCsv(rows: ReportRow[]): string {
  const headers = [
    "Team member",
    "Email",
    "Training week",
    "Resource",
    "What they learned",
    "Minutes",
    "Signature",
    "Signed at",
    "Reviewed",
  ];
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.name,
        r.email,
        r.week,
        r.resource,
        r.description,
        r.minutes,
        r.signature,
        r.signedAt,
        r.reviewed,
      ]
        .map(esc)
        .join(","),
    );
  }
  return lines.join("\n");
}

export function ExportButton({ rows }: { rows: ReportRow[] }) {
  function download() {
    const csv = toCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `training-compliance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button variant="outline" onClick={download} disabled={rows.length === 0}>
      <Download className="h-4 w-4" /> Export CSV
    </Button>
  );
}

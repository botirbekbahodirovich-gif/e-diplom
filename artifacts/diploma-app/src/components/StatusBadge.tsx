import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { CertificateStatus } from "@workspace/api-client-react/src/generated/api.schemas";

export function StatusBadge({ status }: { status: CertificateStatus }) {
  if (status === "anchored") {
    return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200">Tasdiqlangan</Badge>;
  }
  if (status === "pending") {
    return <Badge variant="secondary" className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200">Kutilmoqda</Badge>;
  }
  if (status === "revoked") {
    return <Badge variant="destructive">Bekor qilingan</Badge>;
  }
  return <Badge variant="outline">{status}</Badge>;
}

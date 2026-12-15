import type { FeeStatus } from "@/data/types";
import { Badge } from "@/components/ui/primitives";

export function FeeStatusBadge({ status }: { status: FeeStatus }) {
  if (status.kind === "paid") return <Badge tone="paid">Paid</Badge>;
  if (status.kind === "due")
    return <Badge tone="due">{status.days === 0 ? "Due today" : `Due in ${status.days}d`}</Badge>;
  return <Badge tone="overdue">Overdue +{status.days}d</Badge>;
}

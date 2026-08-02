import type { ContentStatus } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function StatusBadge({ status }: { status: ContentStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        status === "PUBLISHED" ? "border-primary/40 text-primary" : "border-muted-foreground/40 text-muted-foreground",
      )}
    >
      {status === "PUBLISHED" ? "Published" : "Draft"}
    </Badge>
  );
}

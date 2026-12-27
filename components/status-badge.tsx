import { Badge } from "@/components/ui/badge"

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={
        status === "In Stock"
          ? "bg-green-500/20 text-green-400 border-green-500/30"
          : "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
      }
    >
      {status}
    </Badge>
  )
}

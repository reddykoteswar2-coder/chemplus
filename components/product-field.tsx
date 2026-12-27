import { NOT_AVAILABLE } from "@/lib/catalog/fields"
import { cn } from "@/lib/utils"

export const cardClass = "rounded-xl bg-black/40 backdrop-blur-xl border border-white/10 shadow-xl"

export function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-xs text-white/60 uppercase tracking-wide mb-1">{label}</p>
      <p className={cn("text-sm font-semibold break-words", value ? "text-white" : "text-white/50")}>
        {value ?? NOT_AVAILABLE}
      </p>
    </div>
  )
}

import { Label } from "@/components/ui/label"

export function Field({
  name,
  label,
  optional,
  error,
  children,
}: {
  name: string
  label: string
  optional?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {children}
      <FieldError name={name} message={error} />
    </div>
  )
}

export function FieldError({ name, message }: { name: string; message?: string }) {
  return message ? (
    <p id={`${name}-error`} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  ) : null
}

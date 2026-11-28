export function Rayo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`text-menta ${className}`}>
      <path d="M9.5 1 3 9h4.5L6.5 15 13 7H8.5L9.5 1Z" fill="currentColor" />
    </svg>
  );
}

export function MarcaBeloZap() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-texto-suave">
      <Rayo />
      Belo Zap
    </span>
  );
}

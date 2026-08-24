import React from "react";

const BTN_COLORS: Record<string, string> = {
  ink: "bg-ink text-milk border-inkdeep shadow-[4px_5px_0_rgba(22,30,77,0.85)]",
  red: "bg-stopred text-milk border-inkdeep shadow-[4px_5px_0_rgba(22,30,77,0.85)]",
  sun: "bg-sun text-inkdeep border-inkdeep shadow-[4px_5px_0_rgba(22,30,77,0.85)]",
  leaf: "bg-leaf text-milk border-inkdeep shadow-[4px_5px_0_rgba(22,30,77,0.85)]",
  sea: "bg-sea text-milk border-inkdeep shadow-[4px_5px_0_rgba(22,30,77,0.85)]",
  paper: "bg-milk text-ink border-ink shadow-[4px_5px_0_rgba(37,49,110,0.25)]",
  ghost: "bg-transparent text-ink border-ink/30 shadow-none",
};

export function Btn({
  color = "ink",
  className = "",
  big = false,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  color?: keyof typeof BTN_COLORS;
  big?: boolean;
}) {
  return (
    <button
      {...rest}
      className={`btn-squish inline-flex items-center justify-center gap-2 rounded-xl border-[3px] font-display tracking-wide ${
        big ? "px-7 py-3.5 text-xl" : "px-4 py-2 text-sm"
      } ${BTN_COLORS[color]} disabled:opacity-40 disabled:pointer-events-none ${className}`}
    >
      {children}
    </button>
  );
}

export function Toggle({
  on,
  onChange,
  label,
  hint,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border-3 border-ink/15 bg-milk px-4 py-3 text-left transition hover:border-ink/40"
    >
      <span>
        <span className="block font-bold text-[15px]">{label}</span>
        {hint && <span className="block text-[13px] text-inksoft">{hint}</span>}
      </span>
      <span
        className={`relative h-7 w-13 shrink-0 rounded-full border-2 border-ink transition-colors ${
          on ? "bg-leaf" : "bg-lineblue"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full border-2 border-ink bg-milk transition-all ${
            on ? "left-6" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export function Seg<T extends string | number>({
  options,
  value,
  onChange,
  format,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <div className="inline-flex rounded-xl border-3 border-ink bg-milk p-1 gap-1">
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          onClick={() => onChange(o)}
          className={`rounded-lg px-4 py-1.5 font-display text-sm transition-all ${
            o === value
              ? "bg-ink text-milk shadow-[2px_2px_0_rgba(22,30,77,0.4)]"
              : "text-ink hover:bg-lineblue/60"
          }`}
        >
          {format ? format(o) : String(o)}
        </button>
      ))}
    </div>
  );
}

export function SectionTitle({
  n,
  children,
  color = "bg-sun",
}: {
  n: number;
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full border-3 border-ink font-display text-lg ${color}`}
      >
        {n}
      </span>
      <h2 className="font-display text-2xl tracking-wide">{children}</h2>
    </div>
  );
}

export function LetterTile({
  letter,
  size = "md",
  color = "bg-sun",
  className = "",
}: {
  letter: string;
  size?: "sm" | "md" | "lg" | "xl";
  color?: string;
  className?: string;
}) {
  const sizes = {
    sm: "h-9 w-9 text-xl rounded-lg border-2",
    md: "h-14 w-14 text-4xl rounded-xl border-3",
    lg: "h-24 w-24 text-7xl rounded-2xl border-4",
    xl: "h-36 w-36 text-[7rem] leading-none rounded-3xl border-4",
  };
  return (
    <span
      className={`inline-flex items-center justify-center border-ink font-display text-inkdeep ${sizes[size]} ${color} ${className}`}
      style={{ boxShadow: "3px 4px 0 rgba(22,30,77,0.3)" }}
    >
      {letter}
    </span>
  );
}

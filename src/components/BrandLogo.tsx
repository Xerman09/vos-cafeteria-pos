interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
}

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="7" fill="#141413" />
      <path
        d="M11.5 11.5C11.5 9.8 12.6 9.2 12.6 7.8"
        stroke="#C84B24"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16 11.5C16 9.5 17.2 8.8 17.2 7"
        stroke="#C84B24"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M20.5 11.5C20.5 9.8 21.6 9.2 21.6 7.8"
        stroke="#C84B24"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M6.5 15.5H25.5V16.5C25.5 21.4706 21.4706 25.5 16.5 25.5H15.5C10.5294 25.5 6.5 21.4706 6.5 16.5V15.5Z"
        fill="#F6F5F1"
      />
      <rect x="11" y="26.5" width="10" height="1.8" rx="0.9" fill="#C84B24" />
    </svg>
  );
}

export default function BrandLogo({ compact = false, subtitle }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <BrandMark className={compact ? "h-6 w-6 shrink-0" : "h-7 w-7 shrink-0"} />
      <div className="leading-none">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-xs font-bold tracking-wider uppercase text-[#141413]">
            VOS
          </span>
          <span className="text-[11px] font-medium tracking-tight text-[#6E6C66]">
            Cafeteria POS
          </span>
        </div>
        {subtitle && (
          <p className="mt-0.5 font-mono text-[10px] text-[#8A8882]">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

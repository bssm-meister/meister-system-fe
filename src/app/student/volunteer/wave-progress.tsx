const wavePath = `M0 10 Q 12.5 3, 25 10${Array.from({ length: 39 }, (_, index) => ` T ${(index + 2) * 25} 10`).join("")}`;

type WaveProgressProps = { value: number; max: number; label: string };

/** 채운 만큼 색이 바뀌는 물결 모양 진행 막대 */
export function WaveProgress({ value, max, label }: WaveProgressProps) {
  const line = {
    d: wavePath,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 5,
    strokeLinecap: "round",
  } as const;

  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
      className="w-full h-5 flex items-center overflow-hidden"
    >
      <svg
        viewBox="0 0 1000 20"
        preserveAspectRatio="none"
        className="w-full h-5"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="wave-fill-clip">
            <rect x="0" y="0" width={Math.round((value / max) * 1000)} height="20" />
          </clipPath>
        </defs>
        <path {...line} className="text-surface-container-highest" />
        <path {...line} clipPath="url(#wave-fill-clip)" className="text-primary" />
      </svg>
    </div>
  );
}

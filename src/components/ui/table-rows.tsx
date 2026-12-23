import { cn } from "@/lib/cn";

type SelectableRowProps = React.ComponentProps<"tr"> & {
  selected: boolean;
  selectedClassName?: string;
  onSelect: () => void;
};

/** 누르거나 Enter로 고를 수 있는 표 행 */
export function SelectableRow({
  selected,
  selectedClassName = "bg-primary-soft/50",
  onSelect,
  className,
  ...props
}: SelectableRowProps) {
  return (
    <tr
      tabIndex={0}
      aria-selected={selected}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target === event.currentTarget) onSelect();
      }}
      className={cn(
        "cursor-pointer transition-colors duration-state-change",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
        selected ? selectedClassName : "hover:bg-surface-container-low/50",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-gutter-md py-gutter-xl text-center font-body text-body-md text-on-surface-variant"
      >
        {children}
      </td>
    </tr>
  );
}

type IconProps = {
  /** Material Symbols Rounded 아이콘 이름 */
  name: string;
  className?: string;
};

export function Icon({ name, className = "" }: IconProps) {
  return (
    <span aria-hidden="true" className={`icon-symbol ${className}`}>
      {name}
    </span>
  );
}

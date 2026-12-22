const SIZES = { sm: 'h-2 w-2', md: 'h-3 w-3' };

export default function StatusDot({ color = '#2dd4bf', pulse = false, size = 'sm' }) {
  const dim = SIZES[size] || SIZES.sm;
  return (
    <span className={`relative inline-flex shrink-0 ${dim}`} aria-hidden="true">
      {pulse && (
        <span
          className="absolute inset-0 animate-ping rounded-full opacity-50"
          style={{ backgroundColor: color, animationDuration: '2s' }}
        />
      )}
      <span
        className={`relative inline-flex rounded-full ${dim}`}
        style={{
          backgroundColor: color,
          boxShadow: /^#[0-9a-f]{6}$/i.test(color) ? `0 0 8px ${color}66` : undefined,
        }}
      />
    </span>
  );
}

export function AnimatedBlueBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#071932] via-[#0D325E] to-[#114A7A]"
    >
      {/* Top-right luminous royal-cerulean current */}
      <div
        className="animate-blue-orb-a absolute -top-32 -right-24 w-[44rem] h-[44rem] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle at center, rgba(56, 189, 248, 0.34) 0%, rgba(14, 116, 184, 0.18) 45%, rgba(7, 25, 50, 0) 72%)',
        }}
      />

      {/* Bottom-left oceanic azure current */}
      <div
        className="animate-blue-orb-b absolute -bottom-40 -left-24 w-[48rem] h-[48rem] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle at center, rgba(37, 99, 235, 0.36) 0%, rgba(29, 78, 216, 0.16) 48%, rgba(7, 25, 50, 0) 74%)',
        }}
      />

      {/* Center diagonal trade-corridor shimmer */}
      <div
        className="animate-blue-wave absolute top-1/4 left-1/4 w-[52rem] h-[30rem] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(96, 165, 250, 0.24) 0%, rgba(14, 165, 233, 0.1) 50%, transparent 75%)',
        }}
      />

      {/* Subtle architectural meridian grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(147, 197, 253, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(147, 197, 253, 0.22) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
    </div>
  );
}

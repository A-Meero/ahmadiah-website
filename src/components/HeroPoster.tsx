/** Static architectural poster: used for reduced motion, no WebGL, and as the loading state. */
export default function HeroPoster() {
  return (
    <svg viewBox="0 0 400 520" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <defs>
        <linearGradient id="glass" x1="0" x2="1"><stop offset="0" stopColor="#2f4658" /><stop offset="1" stopColor="#557590" /></linearGradient>
      </defs>
      <rect x="95" y="440" width="210" height="40" fill="#b9b5ad" />
      <rect x="165" y="130" width="90" height="310" fill="url(#glass)" />
      <rect x="255" y="210" width="40" height="230" fill="#a9a59d" />
      <rect x="180" y="98" width="60" height="32" fill="#b9b5ad" />
      <rect x="209" y="50" width="2" height="48" fill="#cc0000" />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={165 + i * 8.2} y="130" width="1.2" height="310" fill="#e6e2da" opacity=".55" />)}
      {Array.from({ length: 26 }).map((_, i) => <rect key={i} x="165" y={140 + i * 11.5} width="90" height="1" fill="#e6e2da" opacity=".5" />)}
    </svg>
  );
}

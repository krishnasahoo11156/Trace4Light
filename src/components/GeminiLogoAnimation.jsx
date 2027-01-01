/**
 * Repeating animated Trace4Light mark matching public/brand/gemini-svg.svg
 * on a synchronized 5.2s CSS timeline (infinite loop, static under reduced motion).
 */
export default function GeminiLogoAnimation({ className = "" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      role="img"
      aria-label="Animated Trace4Light Logo"
      className={className}
    >
      <title>Trace4Light</title>

      <g className="t4l-gemini-group">
        <path
          d="M 62.5 79.0 L 62.5 21.0"
          pathLength="1000"
          fill="none"
          stroke="#26221C"
          strokeWidth="7.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="t4l-gemini-stem"
        />

        <path
          d="M 79.0 62.5 L 23.0 62.5 L 62.5 21.0"
          pathLength="1000"
          fill="none"
          stroke="#26221C"
          strokeWidth="7.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="t4l-gemini-main"
        />

        <circle
          cx="62.5"
          cy="21.0"
          r="9.4"
          fill="#B4532F"
          className="t4l-gemini-glow"
        />

        <g className="t4l-gemini-dot-wrap">
          <circle
            cx="0"
            cy="0"
            r="9.4"
            fill="#B4532F"
            className="t4l-gemini-dot"
          />
        </g>
      </g>
    </svg>
  );
}

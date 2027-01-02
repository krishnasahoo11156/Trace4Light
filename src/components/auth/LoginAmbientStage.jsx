/**
 * Quiet, transparent architectural trail animation for the desktop /login page.
 * Renders directly on the global Cream canvas (no second container box).
 * Synchronizes a 6.4s Bezier draw with the glowing terracotta traveler dot.
 */
export default function LoginAmbientStage() {
  return (
    <div aria-hidden="true" className="w-full max-w-[460px]">
      <svg
        viewBox="0 0 460 250"
        fill="none"
        className="h-auto w-full overflow-visible"
      >
        <defs>
          <linearGradient id="t4lAuthAxisH" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#E6DDCC" stopOpacity="0" />
            <stop offset="22%" stopColor="#E6DDCC" stopOpacity="0.9" />
            <stop offset="78%" stopColor="#E6DDCC" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#E6DDCC" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="t4lAuthAxisV" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6DDCC" stopOpacity="0" />
            <stop offset="22%" stopColor="#E6DDCC" stopOpacity="0.9" />
            <stop offset="78%" stopColor="#E6DDCC" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#E6DDCC" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g className="t4l-auth-group">
          {/* Quiet feathered meridian lines & dashed compass ring */}
          <line
            x1="12"
            y1="120"
            x2="444"
            y2="120"
            stroke="url(#t4lAuthAxisH)"
            strokeWidth="1"
          />
          <line
            x1="218"
            y1="8"
            x2="218"
            y2="236"
            stroke="url(#t4lAuthAxisV)"
            strokeWidth="1"
          />

          <g className="t4l-auth-ring-slow">
            <circle
              cx="218"
              cy="120"
              r="96"
              stroke="#D8CCB8"
              strokeOpacity="0.7"
              strokeWidth="1"
              strokeDasharray="3 7"
            />
            <circle
              cx="218"
              cy="120"
              r="58"
              stroke="#E6DDCC"
              strokeOpacity="0.85"
              strokeWidth="1"
            />
          </g>

          {/* Subtle baseline blueprint guide */}
          <path
            d="M 32 208 C 116 206, 142 134, 218 120 C 294 106, 324 50, 414 42"
            stroke="#E6DDCC"
            strokeWidth="1.4"
            strokeDasharray="4 6"
          />

          {/* Secondary subtle Sage reference route */}
          <path
            d="M 52 228 C 138 214, 184 156, 252 142 C 318 128, 368 122, 428 96"
            pathLength="1000"
            stroke="#4F6B4A"
            strokeOpacity="0.4"
            strokeWidth="1.35"
            strokeLinecap="round"
            className="t4l-auth-trail-sage"
          />

          {/* Active drawn route synced 1:1 with the traveling dot */}
          <path
            d="M 32 208 C 116 206, 142 134, 218 120 C 294 106, 324 50, 414 42"
            pathLength="1000"
            stroke="#26221C"
            strokeWidth="2.1"
            strokeLinecap="round"
            className="t4l-auth-trail-primary"
          />

          {/* Waypoint ripples timed to dot arrival */}
          <circle
            cx="32"
            cy="208"
            r="5.5"
            fill="#B4532F"
            className="t4l-auth-ripple-1"
          />
          <circle
            cx="218"
            cy="120"
            r="6"
            fill="#B4532F"
            className="t4l-auth-ripple-2"
          />
          <circle
            cx="323.63"
            cy="71.30"
            r="5.5"
            fill="#B4532F"
            className="t4l-auth-ripple-3"
          />
          <circle
            cx="414"
            cy="42"
            r="8.5"
            fill="#B4532F"
            className="t4l-auth-ripple-4"
          />

          {/* Stop markers illuminated on arrival */}
          <circle
            cx="32"
            cy="208"
            r="4.2"
            fill="#F7F2E8"
            stroke="#26221C"
            strokeWidth="1.75"
            className="t4l-auth-stop-1"
          />
          <circle
            cx="218"
            cy="120"
            r="4.8"
            fill="#F7F2E8"
            stroke="#B4532F"
            strokeWidth="1.9"
            className="t4l-auth-stop-2"
          />
          <circle
            cx="323.63"
            cy="71.30"
            r="4.2"
            fill="#F7F2E8"
            stroke="#26221C"
            strokeWidth="1.65"
            className="t4l-auth-stop-3"
          />
          <circle
            cx="414"
            cy="42"
            r="6"
            fill="#B4532F"
            className="t4l-auth-stop-4"
          />

          {/* Glowing terracotta traveler locked to exact arc-length coordinates */}
          <g className="t4l-auth-traveler">
            <circle cx="0" cy="0" r="9.5" fill="#B4532F" fillOpacity="0.18" />
            <circle cx="0" cy="0" r="4.8" fill="#B4532F" />
          </g>
        </g>
      </svg>
    </div>
  );
}

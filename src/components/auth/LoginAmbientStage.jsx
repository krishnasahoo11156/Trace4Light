/**
 * Synchronized architectural trail animation for the desktop /login left stage.
 * A glowing terracotta dot draws the smooth Bezier route at uniform arc-length
 * speed (6% -> 52% of a 6.4s loop) and lights up each stop node on arrival.
 * Respects prefers-reduced-motion by showing the completed static state.
 */
export default function LoginAmbientStage() {
  return (
    <div
      aria-hidden="true"
      className="relative flex w-full max-w-[480px] items-center justify-center"
    >
      <svg
        viewBox="0 0 480 380"
        fill="none"
        className="h-auto w-full overflow-visible"
      >
        <g className="t4l-auth-group">
          {/* Quiet architectural meridian grid */}
          <g className="t4l-auth-ring-slow" opacity="0.72">
            <circle
              cx="236"
              cy="188"
              r="148"
              stroke="#D8CCB8"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
            <circle
              cx="236"
              cy="188"
              r="102"
              stroke="#E6DDCC"
              strokeWidth="1"
            />
          </g>

          <line
            x1="48"
            y1="188"
            x2="432"
            y2="188"
            stroke="#E6DDCC"
            strokeWidth="0.8"
          />
          <line
            x1="236"
            y1="26"
            x2="236"
            y2="352"
            stroke="#E6DDCC"
            strokeWidth="0.8"
          />

          {/* Faint ghost blueprint guide under the active route */}
          <path
            d="M 68 298 C 142 294, 156 204, 226 188 C 296 172, 314 96, 398 84"
            stroke="#E6DDCC"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />

          {/* Secondary subtle Sage reference path */}
          <path
            d="M 88 326 C 174 306, 206 232, 272 212 C 334 192, 376 196, 424 156"
            pathLength="1000"
            stroke="#4F6B4A"
            strokeOpacity="0.4"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="t4l-auth-trail-sage"
          />

          {/* Active drawn visitor trail synchronized 1:1 with the traveling dot */}
          <path
            d="M 68 298 C 142 294, 156 204, 226 188 C 296 172, 314 96, 398 84"
            pathLength="1000"
            stroke="#26221C"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="t4l-auth-trail-primary"
          />

          {/* Waypoint ripple rings timed to exact dot arrival */}
          <circle
            cx="68"
            cy="298"
            r="6"
            fill="#B4532F"
            className="t4l-auth-ripple-1"
          />
          <circle
            cx="226"
            cy="188"
            r="6.5"
            fill="#B4532F"
            className="t4l-auth-ripple-2"
          />
          <circle
            cx="313.94"
            cy="127.78"
            r="6"
            fill="#B4532F"
            className="t4l-auth-ripple-3"
          />
          <circle
            cx="398"
            cy="84"
            r="9"
            fill="#B4532F"
            className="t4l-auth-ripple-4"
          />

          {/* Static stop markers illuminated once passed */}
          <circle
            cx="68"
            cy="298"
            r="4.5"
            fill="#FFFCF6"
            stroke="#26221C"
            strokeWidth="1.8"
            className="t4l-auth-stop-1"
          />
          <circle
            cx="226"
            cy="188"
            r="5"
            fill="#FFFCF6"
            stroke="#B4532F"
            strokeWidth="2"
            className="t4l-auth-stop-2"
          />
          <circle
            cx="313.94"
            cy="127.78"
            r="4.5"
            fill="#FFFCF6"
            stroke="#26221C"
            strokeWidth="1.7"
            className="t4l-auth-stop-3"
          />
          <circle
            cx="398"
            cy="84"
            r="6.5"
            fill="#B4532F"
            className="t4l-auth-stop-4"
          />

          {/* Exact arc-length synchronized glowing terracotta traveler dot */}
          <g className="t4l-auth-traveler">
            <circle cx="0" cy="0" r="10" fill="#B4532F" fillOpacity="0.18" />
            <circle cx="0" cy="0" r="5" fill="#B4532F" />
          </g>
        </g>
      </svg>
    </div>
  );
}


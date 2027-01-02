import Link from "next/link";
import Logo from "@/components/Logo";
import Panel from "@/components/ui/Panel";
import StyleguideClient from "@/components/StyleguideClient";

export const metadata = {
  title: "Styleguide — Trace4Light",
  description:
    "Design tokens, typography, logo lockup, and core UI components for Trace4Light.",
};

const COLOR_TOKENS = [
  { name: "Cream", hex: "#F7F2E8", role: "Page background", swatchClass: "bg-cream border border-stone/40" },
  { name: "Paper", hex: "#FFFCF6", role: "Panels, button text", swatchClass: "bg-paper border border-stone/40" },
  { name: "Sand", hex: "#E6DDCC", role: "Decorative dividers only", swatchClass: "bg-sand" },
  { name: "Ink", hex: "#26221C", role: "Primary text", swatchClass: "bg-ink" },
  { name: "Stone", hex: "#6E665A", role: "Secondary text, input borders", swatchClass: "bg-stone" },
  { name: "Terracotta", hex: "#B4532F", role: "Logo, large accents, button fill", swatchClass: "bg-terracotta" },
  { name: "Deep terracotta", hex: "#A84C2A", role: "Links and small text on cream", swatchClass: "bg-deep-terracotta" },
  { name: "Sage", hex: "#4F6B4A", role: "Live status", swatchClass: "bg-sage" },
];

const TYPE_SCALE = [
  { size: "44px", font: "Newsreader", sample: "Quiet visitor trails", className: "font-heading text-[44px] leading-[1.1]" },
  { size: "28px", font: "Newsreader", sample: "Your Vercel projects", className: "font-heading text-[28px] leading-[1.2]" },
  { size: "20px", font: "Newsreader", sample: "Panel and drawer headings", className: "font-heading text-[20px] leading-[1.25]" },
  { size: "16px", font: "Instrument Sans", sample: "Body copy, controls, and comfortable reading width.", className: "font-sans text-[16px] leading-[1.55]" },
  { size: "14px", font: "Instrument Sans", sample: "Labels, metadata, and secondary timestamps", className: "font-sans text-[14px] leading-[1.4] text-stone" },
];

const SPACING_TOKENS = [4, 8, 12, 16, 24, 32, 48, 80];

export default function StyleguidePage() {
  return (
    <main className="t4l-page-shell mx-auto flex min-h-dvh w-full max-w-[960px] flex-col gap-[clamp(32px,5vw,48px)]">
      <header className="flex flex-wrap items-center justify-between gap-[16px] border-b border-sand pb-[24px]">
        <Logo href="/" size="md" />
        <nav aria-label="Breadcrumb" className="flex items-center gap-[8px] text-[14px]">
          <Link
            href="/"
            className="t4l-hover-tint inline-flex min-h-[44px] items-center rounded-control px-[10px] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            Home
          </Link>
          <span className="text-stone" aria-hidden="true">/</span>
          <span className="px-[4px] font-medium text-ink">Styleguide</span>
        </nav>
      </header>

      <section className="flex flex-col gap-[12px]">
        <h1 className="font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink">
          Design system &amp; UI components
        </h1>
        <p className="max-w-[64ch] text-[16px] leading-[1.6] text-stone">
          Warm, quiet, light theme tokens, typography, brand lockup, and
          interactive primitives built to{" "}
          <code className="rounded-[4px] bg-paper px-[6px] py-[2px] text-[14px] text-ink">
            docs/design.md
          </code>
          .
        </p>
      </section>

      <div className="flex flex-col gap-[32px]">
        <Panel
          title="Brand mark & wordmark"
          subtitle="Terracotta tile mark from public/brand/trace4light-tile-terracotta.svg paired with Newsreader on light backgrounds."
        >
          <div className="flex flex-wrap items-center gap-[24px] sm:gap-[32px]">
            <div className="flex flex-col gap-[8px]">
              <span className="text-[14px] text-stone">Small</span>
              <Logo href="" size="sm" />
            </div>
            <div className="flex flex-col gap-[8px]">
              <span className="text-[14px] text-stone">Medium</span>
              <Logo href="" size="md" />
            </div>
            <div className="flex flex-col gap-[8px]">
              <span className="text-[14px] text-stone">Large</span>
              <Logo href="" size="lg" />
            </div>
          </div>
        </Panel>

        <Panel
          title="Color tokens"
          subtitle="Light theme only. Stone (#6E665A) borders inputs; Sand (#E6DDCC) is reserved for decorative dividers."
        >
          <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 lg:grid-cols-4">
            {COLOR_TOKENS.map((token) => (
              <div key={token.name} className="flex min-w-0 items-start gap-[12px]">
                <div
                  className={`h-[44px] w-[44px] shrink-0 rounded-control ${token.swatchClass}`}
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[14px] font-medium text-ink">
                    {token.name}
                  </span>
                  <span className="text-[14px] text-stone">{token.hex}</span>
                  <span className="text-[14px] text-stone">{token.role}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Typography & spacing"
          subtitle="Newsreader for headings, Instrument Sans for everything else. Sizes: 14, 16, 20, 28, 44px."
        >
          <div className="flex flex-col gap-[24px]">
            <div className="flex flex-col gap-[16px]">
              {TYPE_SCALE.map((item) => (
                <div
                  key={item.size}
                  className="flex min-w-0 flex-col gap-[4px] border-b border-sand pb-[16px] last:border-b-0 last:pb-0"
                >
                  <span className="text-[14px] text-stone">
                    {item.size} · {item.font}
                  </span>
                  <p className={`break-words ${item.className}`}>{item.sample}</p>
                </div>
              ))}
            </div>

            <hr className="border-sand" />

            <div className="flex flex-col gap-[12px]">
              <span className="text-[14px] font-medium text-ink">
                Spacing scale (px) &amp; corner radii
              </span>
              <div className="flex flex-wrap items-end gap-[16px]">
                {SPACING_TOKENS.map((px) => (
                  <div key={px} className="flex flex-col items-center gap-[4px]">
                    <div
                      className="rounded-[4px] bg-terracotta/80"
                      style={{ width: `${px}px`, height: "16px" }}
                      aria-hidden="true"
                    />
                    <span className="text-[14px] text-stone">{px}</span>
                  </div>
                ))}
              </div>
              <p className="text-[14px] text-stone">
                Radii: 8px on controls, 14px on panels. Shadows appear only on
                floating elements such as the side drawer.
              </p>
            </div>
          </div>
        </Panel>

        <StyleguideClient />
      </div>
    </main>
  );
}

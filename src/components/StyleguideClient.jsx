"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import SideDrawer from "@/components/ui/SideDrawer";

const SAMPLE_TRAIL_STOPS = [
  { path: "/", title: "Landing", duration: "18s", dotSize: 10 },
  { path: "/docs/install", title: "Install guide", duration: "2m 14s", dotSize: 20 },
  { path: "/pricing", title: "Plans", duration: "42s", dotSize: 14 },
  { path: "/signup", title: "Create account", duration: "1m 05s", dotSize: 16 },
];

export default function StyleguideClient() {
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [siteDomain, setSiteDomain] = useState("docs.example.vercel.app");
  const [validatedInput, setValidatedInput] = useState("invalid domain");
  const [drawerOpen, setDrawerOpen] = useState(false);

  function triggerLoadingDemo() {
    setIsLoadingDemo(true);
    setTimeout(() => {
      setIsLoadingDemo(false);
    }, 1500);
  }

  const domainError =
    validatedInput.trim().length === 0
      ? "Enter a project domain to continue."
      : /\s/.test(validatedInput)
        ? "Domains cannot contain spaces."
        : "";

  return (
    <div className="flex flex-col gap-[32px]">
      {/* Buttons */}
      <Panel
        title="Buttons"
        subtitle="Hover darkens, active press scales to 98%, and loading keeps the button's exact width."
      >
        <div className="flex flex-col gap-[24px]">
          <div className="flex flex-wrap items-center gap-[12px]">
            <Button variant="primary">Primary action</Button>
            <Button variant="secondary">Secondary action</Button>
            <Button variant="ghost">Ghost link action</Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>

          <hr className="border-sand" />

          <div className="flex flex-wrap items-center justify-between gap-[16px]">
            <div className="flex flex-col gap-[4px]">
              <p className="text-[16px] font-medium text-ink">
                Width-preserving loading state
              </p>
              <p className="text-[14px] text-stone">
                Click to simulate a 1.5s save without shifting nearby layout.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-[12px]">
              <Button
                variant="primary"
                loading={isLoadingDemo}
                onClick={triggerLoadingDemo}
              >
                Save site settings
              </Button>
              <Button
                variant="secondary"
                loading={isLoadingDemo}
                onClick={triggerLoadingDemo}
              >
                Verify script
              </Button>
            </div>
          </div>
        </div>
      </Panel>

      {/* Inputs */}
      <Panel
        title="Inputs"
        subtitle="Stone (#6E665A) input borders, 8px control radius, 44px touch target, and accessible error states."
      >
        <div className="grid grid-cols-1 gap-[24px] md:grid-cols-2">
          <Input
            label="Vercel project domain"
            placeholder="my-app.vercel.app"
            value={siteDomain}
            onChange={(event) => setSiteDomain(event.target.value)}
            hint="Used to verify incoming events from public/t4l.js."
          />

          <Input
            label="Interactive validation example"
            placeholder="app.example.com"
            value={validatedInput}
            onChange={(event) => setValidatedInput(event.target.value)}
            error={domainError}
            hint={
              domainError
                ? undefined
                : "Valid domain format."
            }
          />

          <Input
            label="Read-only project key"
            value="t4l_sample_key_preview"
            disabled
            hint="Disabled fields preserve contrast and spacing."
          />
        </div>
      </Panel>

      {/* Panel + Sample Trail */}
      <Panel
        title="Panel & visitor trail"
        subtitle="Paper (#FFFCF6) surface with 14px corners, Sand (#E6DDCC) decorative dividers, and no shadow."
        action={
          <span className="inline-flex items-center gap-[8px] rounded-control bg-cream px-[12px] py-[6px] text-[14px] font-medium text-sage">
            <span
              className="h-[8px] w-[8px] rounded-full bg-sage"
              aria-hidden="true"
            />
            Sample data
          </span>
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-[12px] text-[14px] text-stone">
            <span>Session stops: 4 pages · Active tab time: 4m 19s</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDrawerOpen(true)}
            >
              Inspect in side drawer
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-[16px]">
          <p className="text-[14px] text-stone">
            Sample visitor trail — dot diameter reflects active time spent on
            each visible page.
          </p>

          <ol
            aria-label="Sample visitor page trail"
            className="flex flex-col gap-[16px] sm:flex-row sm:items-center sm:gap-[8px]"
          >
            {SAMPLE_TRAIL_STOPS.map((stop, index) => (
              <li
                key={stop.path}
                className="flex flex-1 items-center gap-[12px] sm:flex-col sm:items-start sm:gap-[8px]"
              >
                <div className="flex items-center sm:w-full">
                  <span
                    className="inline-block shrink-0 rounded-full bg-terracotta"
                    style={{
                      width: `${stop.dotSize}px`,
                      height: `${stop.dotSize}px`,
                    }}
                    aria-hidden="true"
                  />
                  {index < SAMPLE_TRAIL_STOPS.length - 1 ? (
                    <span
                      className="hidden h-[2px] flex-1 bg-sand sm:mx-[8px] sm:block"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
                <div className="flex flex-col">
                  <span className="text-[14px] font-medium text-ink">
                    {stop.path}
                  </span>
                  <span className="text-[14px] text-stone">
                    {stop.title} · {stop.duration}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Panel>

      {/* Side Drawer trigger */}
      <Panel
        title="Side drawer"
        subtitle="Floating panel with shadow, 200ms transition, Esc-to-close, and focus return."
      >
        <div className="flex flex-wrap items-center justify-between gap-[16px]">
          <p className="max-w-[52ch] text-[16px] text-stone">
            Opens from the right edge to inspect a single visitor&apos;s trail.
            Press <kbd className="rounded-[4px] border border-stone/50 px-[6px] py-[2px] text-[14px] text-ink">Esc</kbd> or click the backdrop to dismiss and return focus to the button.
          </p>
          <Button variant="primary" onClick={() => setDrawerOpen(true)}>
            Open side drawer
          </Button>
        </div>
      </Panel>

      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Visitor trail"
        description="Sample data — anonymous visitor #a9f3c2"
      >
        <div className="flex flex-col gap-[24px]">
          <div className="flex items-center justify-between rounded-control bg-cream px-[12px] py-[10px]">
            <span className="inline-flex items-center gap-[8px] text-[14px] font-medium text-sage">
              <span
                className="h-[8px] w-[8px] rounded-full bg-sage"
                aria-hidden="true"
              />
              Sample active session
            </span>
            <span className="text-[14px] text-stone">Ends after 30m idle</span>
          </div>

          <div className="flex flex-col gap-[16px]">
            <h3 className="font-heading text-[20px] font-normal text-ink">
              Page sequence
            </h3>

            <ol className="flex flex-col gap-[16px]">
              {SAMPLE_TRAIL_STOPS.map((stop, index) => (
                <li
                  key={stop.path}
                  className="flex items-start gap-[12px] border-b border-sand pb-[12px] last:border-b-0 last:pb-0"
                >
                  <div className="flex w-[24px] shrink-0 justify-center pt-[4px]">
                    <span
                      className="inline-block rounded-full bg-terracotta"
                      style={{
                        width: `${stop.dotSize}px`,
                        height: `${stop.dotSize}px`,
                      }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-[2px]">
                    <div className="flex items-baseline justify-between gap-[8px]">
                      <span className="text-[16px] font-medium text-ink">
                        {index + 1}. {stop.path}
                      </span>
                      <span className="text-[14px] text-stone">
                        {stop.duration}
                      </span>
                    </div>
                    <span className="text-[14px] text-stone">
                      {stop.title} (visible tab time)
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <hr className="border-sand" />

          <div className="flex flex-wrap justify-end gap-[12px]">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Close drawer
            </Button>
          </div>
        </div>
      </SideDrawer>
    </div>
  );
}

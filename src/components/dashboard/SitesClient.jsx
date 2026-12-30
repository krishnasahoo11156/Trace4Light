"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import {
  buildSampleSnippet,
  formatRelativeToSampleNow,
  formatUtcDateTime,
  getSitesData,
} from "@/data/sampleDashboardData";
import { resolveDevPreviewState } from "@/lib/viewState";

const HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

function validateSiteForm(rawName, rawDomain, existingSites) {
  const name = rawName.trim();
  const domainInput = rawDomain.trim();

  let nameError = "";
  let domainError = "";
  let normalizedDomain = "";

  if (!name) {
    nameError = "Enter a site name.";
  }

  if (!domainInput) {
    domainError = "Enter a domain.";
  } else if (/\s/.test(domainInput)) {
    domainError = "Domain cannot contain spaces.";
  } else if (/^https?:\/\//i.test(domainInput)) {
    try {
      const parsed = new URL(domainInput);
      normalizedDomain = parsed.hostname.toLowerCase();
      if (!normalizedDomain || !HOSTNAME_REGEX.test(normalizedDomain)) {
        domainError = "Enter a valid hostname (for example, app.vercel.app).";
      }
    } catch {
      domainError = "Enter a valid URL or domain (for example, app.vercel.app).";
    }
  } else if (/[/?#\\]/.test(domainInput)) {
    domainError = "Domain cannot include a path or query.";
  } else {
    normalizedDomain = domainInput.toLowerCase();
    if (!HOSTNAME_REGEX.test(normalizedDomain)) {
      domainError = "Enter a valid domain (for example, app.vercel.app).";
    }
  }

  if (
    !domainError &&
    existingSites.some(
      (site) => site.domain.toLowerCase() === normalizedDomain
    )
  ) {
    domainError = "This domain is already in your sites list.";
  }

  return {
    name,
    normalizedDomain,
    nameError,
    domainError,
    valid: !nameError && !domainError,
  };
}

/**
 * Sites client view with site status cards, snippet copy feedback,
 * accessible Add site dialog, and dev ?state= preview states.
 */
export default function SitesClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const previewState = resolveDevPreviewState(searchParams);

  const [sites, setSites] = useState(() => getSitesData());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [siteName, setSiteName] = useState("");
  const [siteDomain, setSiteDomain] = useState("");
  const [nameError, setNameError] = useState("");
  const [domainError, setDomainError] = useState("");
  const [addedBanner, setAddedBanner] = useState("");

  const [copiedSiteId, setCopiedSiteId] = useState(null);
  const [copyErrorBySite, setCopyErrorBySite] = useState({});

  const nameInputRef = useRef(null);
  const copyTimersRef = useRef({});

  useEffect(() => {
    const timers = copyTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => clearTimeout(timerId));
    };
  }, []);

  function clearPreviewState() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("state");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function openAddDialog() {
    setSiteName("");
    setSiteDomain("");
    setNameError("");
    setDomainError("");
    setDialogOpen(true);
  }

  function closeAddDialog() {
    setDialogOpen(false);
  }

  function handleAddSubmit(event) {
    event.preventDefault();
    const result = validateSiteForm(siteName, siteDomain, sites);

    setNameError(result.nameError);
    setDomainError(result.domainError);

    if (!result.valid) {
      return;
    }

    const nextIndex = sites.length + 1;
    const newId = `site_sample_${nextIndex}`;
    const newSite = {
      id: newId,
      name: result.name,
      domain: result.normalizedDomain,
      status: "waiting",
      createdAt: "2026-12-30T12:00:00Z",
      visitsToday: 0,
      liveVisitors: 0,
      lastEventAt: null,
      snippet: buildSampleSnippet(newId),
      isTemporary: true,
    };

    setSites((prev) => [newSite, ...prev]);
    setAddedBanner(
      `Added ${newSite.name} (${newSite.domain}) as Waiting. This preview addition lasts only until you refresh the page.`
    );
    setDialogOpen(false);
  }

  async function handleCopySnippet(site) {
    setCopyErrorBySite((prev) => {
      if (!prev[site.id]) {
        return prev;
      }
      const next = { ...prev };
      delete next[site.id];
      return next;
    });

    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== "function"
      ) {
        throw new Error("Clipboard API unavailable");
      }

      await navigator.clipboard.writeText(site.snippet);

      if (copyTimersRef.current[site.id]) {
        clearTimeout(copyTimersRef.current[site.id]);
      }

      setCopiedSiteId(site.id);
      copyTimersRef.current[site.id] = setTimeout(() => {
        setCopiedSiteId((current) => (current === site.id ? null : current));
      }, 2000);
    } catch {
      setCopyErrorBySite((prev) => ({
        ...prev,
        [site.id]:
          "Could not copy snippet automatically. Select and copy it manually.",
      }));
    }
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-end justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[6px]">
          <h1 className="font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink">
            Sites
          </h1>
          <p className="max-w-[60ch] text-[14px] leading-[1.5] text-stone">
            Sample Vercel projects and their installation snippets. Snippets
            shown here are placeholders and do not send live data yet.
          </p>
        </div>

        <Button variant="primary" onClick={openAddDialog}>
          Add site
        </Button>
      </div>

      {addedBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="t4l-fade-180 flex flex-wrap items-center justify-between gap-[12px] rounded-panel bg-paper px-[20px] py-[14px]"
        >
          <p className="text-[14px] leading-[1.5] text-ink">{addedBanner}</p>
          <span className="text-[14px] font-medium text-stone">
            Temporary preview
          </span>
        </div>
      ) : null}

      {previewState !== "ready" ? (
        <DataStateNotice
          state={previewState}
          title={
            previewState === "empty"
              ? "No sites added yet"
              : previewState === "error"
                ? "Could not load sites"
                : "Loading sites"
          }
          message={
            previewState === "empty"
              ? "Add your first Vercel site to generate a tracking snippet."
              : previewState === "error"
                ? "A temporary issue prevented loading your sample sites."
                : undefined
          }
          actionLabel="Return to sample data"
          onAction={clearPreviewState}
        />
      ) : (
        <div className="flex flex-col gap-[20px]">
          {sites.map((site) => {
            const isConnected = site.status === "connected";
            const isCopied = copiedSiteId === site.id;
            const copyError = copyErrorBySite[site.id];

            return (
              <Panel
                key={site.id}
                className={site.isTemporary ? "t4l-fade-180" : ""}
                title={site.name}
                subtitle={site.domain}
                action={
                  <span
                    className={`inline-flex items-center gap-[8px] rounded-control bg-cream px-[12px] py-[6px] text-[14px] font-medium ${
                      isConnected ? "text-sage" : "text-stone"
                    }`}
                  >
                    <span
                      className={`h-[8px] w-[8px] rounded-full ${
                        isConnected ? "bg-sage" : "bg-stone"
                      }`}
                      aria-hidden="true"
                    />
                    {isConnected ? "Connected" : "Waiting"}
                  </span>
                }
              >
                <div className="flex flex-col gap-[16px]">
                  <div className="flex flex-wrap items-center justify-between gap-[12px] text-[14px]">
                    <span className="text-stone">
                      Last event:{" "}
                      <strong className="font-medium text-ink">
                        {site.lastEventAt
                          ? `${formatRelativeToSampleNow(site.lastEventAt)} (${formatUtcDateTime(site.lastEventAt)})`
                          : "No events yet"}
                      </strong>
                    </span>

                    {site.isTemporary ? (
                      <span className="text-deep-terracotta">
                        Added in memory only — lasts until refresh
                      </span>
                    ) : (
                      <span className="text-stone">
                        {site.visitsToday}{" "}
                        {site.visitsToday === 1 ? "visit" : "visits"} today
                      </span>
                    )}
                  </div>

                  <hr className="border-sand" />

                  <div className="flex flex-col gap-[10px]">
                    <div className="flex flex-wrap items-center justify-between gap-[8px]">
                      <span className="text-[14px] font-medium text-ink">
                        Tracking snippet
                      </span>
                      <span className="text-[14px] text-stone">
                        Sample only — not working yet
                      </span>
                    </div>

                    <div className="flex flex-col gap-[12px] rounded-control bg-cream p-[12px] sm:flex-row sm:items-center sm:justify-between">
                      <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px] leading-[1.5] text-ink">
                        <code>{site.snippet}</code>
                      </pre>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCopySnippet(site)}
                        aria-label={`Copy tracking snippet for ${site.name}`}
                        className="min-w-[88px] shrink-0 self-start sm:self-center"
                      >
                        {isCopied ? "Copied" : "Copy"}
                      </Button>
                    </div>

                    {copyError ? (
                      <p
                        role="alert"
                        className="text-[14px] text-deep-terracotta"
                      >
                        {copyError}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onClose={closeAddDialog}
        initialFocusRef={nameInputRef}
        title="Add site"
        description="Preview only — added sites are kept in memory until you refresh."
      >
        <form
          onSubmit={handleAddSubmit}
          noValidate
          className="flex flex-col gap-[20px]"
        >
          <Input
            ref={nameInputRef}
            label="Site name"
            placeholder="Portfolio"
            value={siteName}
            onChange={(event) => setSiteName(event.target.value)}
            error={nameError}
            required
          />

          <Input
            label="Domain"
            placeholder="my-app.vercel.app"
            value={siteDomain}
            onChange={(event) => setSiteDomain(event.target.value)}
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            inputMode="url"
            error={domainError}
            hint="Enter a hostname without paths or spaces, or paste an https:// URL."
            required
          />

          <hr className="border-sand" />

          <div className="flex flex-wrap items-center justify-end gap-[12px]">
            <Button variant="secondary" onClick={closeAddDialog}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add site
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

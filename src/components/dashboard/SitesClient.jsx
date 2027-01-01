"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import {
  buildAgentSetupPrompt,
  buildTrackingSnippet,
  formatRelativeTime,
  formatUtcDateTime,
} from "@/lib/analytics";
import { createClient } from "@/lib/supabase/client";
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
      domainError =
        "Enter a valid URL or domain (for example, app.vercel.app).";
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

function FixedWidthCopyLabel({ defaultText, copiedText, isCopied }) {
  return (
    <span className="inline-grid place-items-center">
      <span className="col-start-1 row-start-1 invisible" aria-hidden="true">
        {defaultText}
      </span>
      <span className="col-start-1 row-start-1">
        {isCopied ? copiedText : defaultText}
      </span>
    </span>
  );
}

/**
 * Sites client view reading and writing real sites in Supabase (create, rename,
 * and delete with confirmation), with compact collapsible setup cards.
 */
export default function SitesClient({
  initialSites = [],
  queryError = null,
  appOrigin = "",
}) {
  const baseId = useId();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const previewState = resolveDevPreviewState(searchParams);

  const [sites, setSites] = useState(initialSites);
  const [statusBanner, setStatusBanner] = useState("");
  const [expandedSiteIds, setExpandedSiteIds] = useState(() => new Set());
  const [openMenuSiteId, setOpenMenuSiteId] = useState(null);

  // Add site dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [siteName, setSiteName] = useState("");
  const [siteDomain, setSiteDomain] = useState("");
  const [nameError, setNameError] = useState("");
  const [domainError, setDomainError] = useState("");
  const [addSubmitError, setAddSubmitError] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // Rename site dialog state
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState("");
  const [renameLoading, setRenameLoading] = useState(false);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Copy feedback keyed by action (e.g. "snippet:<id>" or "prompt:<id>")
  const [copiedKey, setCopiedKey] = useState(null);
  const [copyErrorByKey, setCopyErrorByKey] = useState({});

  const addNameInputRef = useRef(null);
  const renameInputRef = useRef(null);
  const copyTimersRef = useRef({});
  const menuTriggerRefs = useRef({});
  const menuPanelRefs = useRef({});

  useEffect(() => {
    const timers = copyTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => clearTimeout(timerId));
    };
  }, []);

  useEffect(() => {
    if (!openMenuSiteId) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        const trigger = menuTriggerRefs.current[openMenuSiteId];
        setOpenMenuSiteId(null);
        trigger?.focus();
      }
    }

    function handlePointerDown(event) {
      const target = event.target;
      const menuEl = menuPanelRefs.current[openMenuSiteId];
      const triggerEl = menuTriggerRefs.current[openMenuSiteId];
      if (
        menuEl &&
        !menuEl.contains(target) &&
        triggerEl &&
        !triggerEl.contains(target)
      ) {
        setOpenMenuSiteId(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [openMenuSiteId]);

  function clearPreviewState() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("state");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function toggleSetup(siteId) {
    setExpandedSiteIds((prev) => {
      const next = new Set(prev);
      if (next.has(siteId)) {
        next.delete(siteId);
      } else {
        next.add(siteId);
      }
      return next;
    });
  }

  function openAddDialog() {
    setOpenMenuSiteId(null);
    setSiteName("");
    setSiteDomain("");
    setNameError("");
    setDomainError("");
    setAddSubmitError("");
    setAddOpen(true);
  }

  async function handleAddSubmit(event) {
    event.preventDefault();
    setAddSubmitError("");

    const result = validateSiteForm(siteName, siteDomain, sites);
    setNameError(result.nameError);
    setDomainError(result.domainError);

    if (!result.valid) {
      return;
    }

    setAddLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("sites")
        .insert({
          name: result.name,
          domain: result.normalizedDomain,
        })
        .select("id, name, domain, status, last_event_at, created_at")
        .single();

      if (error) {
        if (error.code === "23505") {
          setDomainError("This domain is already in your sites list.");
        } else {
          setAddSubmitError(error.message || "Could not add site.");
        }
        return;
      }

      setSites((prev) => [data, ...prev]);
      setExpandedSiteIds((prev) => {
        const next = new Set(prev);
        next.add(data.id);
        return next;
      });
      setStatusBanner(`Added ${data.name} (${data.domain}) as Waiting.`);
      setAddOpen(false);
      router.refresh();
    } catch {
      setAddSubmitError("Something went wrong saving your site. Try again.");
    } finally {
      setAddLoading(false);
    }
  }

  function openRenameDialog(site) {
    setOpenMenuSiteId(null);
    setRenameTarget(site);
    setRenameValue(site.name);
    setRenameError("");
  }

  async function handleRenameSubmit(event) {
    event.preventDefault();
    if (!renameTarget) {
      return;
    }

    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError("Enter a site name.");
      return;
    }

    setRenameError("");
    setRenameLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("sites")
        .update({ name: trimmed })
        .eq("id", renameTarget.id)
        .select("id, name")
        .single();

      if (error) {
        setRenameError(error.message || "Could not rename site.");
        return;
      }

      setSites((prev) =>
        prev.map((site) =>
          site.id === data.id ? { ...site, name: data.name } : site
        )
      );
      setStatusBanner(`Renamed site to ${data.name}.`);
      setRenameTarget(null);
      router.refresh();
    } catch {
      setRenameError("Something went wrong renaming the site.");
    } finally {
      setRenameLoading(false);
    }
  }

  function openDeleteDialog(site) {
    setOpenMenuSiteId(null);
    setDeleteTarget(site);
    setDeleteError("");
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleteError("");
    setDeleteLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("sites")
        .delete()
        .eq("id", deleteTarget.id);

      if (error) {
        setDeleteError(error.message || "Could not delete site.");
        return;
      }

      const deletedName = deleteTarget.name;
      setSites((prev) => prev.filter((site) => site.id !== deleteTarget.id));
      setExpandedSiteIds((prev) => {
        if (!prev.has(deleteTarget.id)) {
          return prev;
        }
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      setStatusBanner(`Deleted ${deletedName}.`);
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setDeleteError("Something went wrong deleting the site.");
    } finally {
      setDeleteLoading(false);
    }
  }

  async function handleCopyText(copyKey, text, fallbackMessage) {
    setCopyErrorByKey((prev) => {
      if (!prev[copyKey]) {
        return prev;
      }
      const next = { ...prev };
      delete next[copyKey];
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

      await navigator.clipboard.writeText(text);

      if (copyTimersRef.current[copyKey]) {
        clearTimeout(copyTimersRef.current[copyKey]);
      }

      setCopiedKey(copyKey);
      copyTimersRef.current[copyKey] = setTimeout(() => {
        setCopiedKey((current) => (current === copyKey ? null : current));
      }, 2000);
    } catch {
      setCopyErrorByKey((prev) => ({
        ...prev,
        [copyKey]: fallbackMessage,
      }));
    }
  }

  const effectiveState =
    previewState !== "ready"
      ? previewState
      : queryError
        ? "error"
        : sites.length === 0
          ? "empty"
          : "ready";

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-end justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[6px]">
          <h1 className="font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink">
            Sites
          </h1>
          <p className="max-w-[60ch] text-[14px] leading-[1.5] text-stone">
            Your Vercel sites and installation snippets.
          </p>
        </div>

        <Button variant="primary" onClick={openAddDialog}>
          Add site
        </Button>
      </div>

      {statusBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="t4l-fade-180 flex flex-wrap items-center justify-between gap-[12px] rounded-panel bg-paper px-[20px] py-[14px]"
        >
          <p className="text-[14px] leading-[1.5] text-ink">{statusBanner}</p>
          <button
            type="button"
            onClick={() => setStatusBanner("")}
            className="t4l-hover-tint min-h-[44px] cursor-pointer rounded-control px-[10px] text-[14px] font-medium text-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {effectiveState !== "ready" ? (
        <DataStateNotice
          state={effectiveState}
          title={
            effectiveState === "loading"
              ? "Loading sites"
              : effectiveState === "error"
                ? "Could not load sites"
                : "No sites added yet"
          }
          message={
            effectiveState === "error"
              ? queryError || "A temporary issue prevented loading your sites."
              : effectiveState === "empty"
                ? "Add your first Vercel site to get its tracking snippet."
                : undefined
          }
          actionLabel={
            previewState !== "ready"
              ? "Return to view"
              : effectiveState === "error"
                ? "Try again"
                : "Add site"
          }
          onAction={() => {
            if (previewState !== "ready") {
              clearPreviewState();
            } else if (effectiveState === "error") {
              router.refresh();
            } else {
              openAddDialog();
            }
          }}
        />
      ) : (
        <div className="flex flex-col gap-[16px]">
          {sites.map((site) => {
            const isConnected = site.status === "connected";
            const isExpanded = expandedSiteIds.has(site.id);
            const isMenuOpen = openMenuSiteId === site.id;
            const setupPanelId = `${baseId}-setup-${site.id}`;
            const menuId = `${baseId}-menu-${site.id}`;

            const snippet = buildTrackingSnippet(site.id, appOrigin);
            const agentPrompt = buildAgentSetupPrompt({
              siteId: site.id,
              domain: site.domain,
              origin: appOrigin,
            });
            const snippetCopyKey = `snippet:${site.id}`;
            const promptCopyKey = `prompt:${site.id}`;
            const isSnippetCopied = copiedKey === snippetCopyKey;
            const isPromptCopied = copiedKey === promptCopyKey;
            const snippetCopyError = copyErrorByKey[snippetCopyKey];
            const promptCopyError = copyErrorByKey[promptCopyKey];
            const copyError = promptCopyError || snippetCopyError;

            return (
              <Panel key={site.id} className="t4l-fade-180">
                <div className="flex flex-col gap-[16px]">
                  {/* Top summary row */}
                  <div className="relative flex items-start justify-between gap-[12px]">
                    <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                      <h2 className="font-heading text-[20px] font-normal leading-[1.25] text-ink">
                        {site.name}
                      </h2>
                      <p className="break-words text-[14px] leading-[1.45] text-stone">
                        <span>{site.domain}</span>
                        <span aria-hidden="true"> · </span>
                        <span
                          title={
                            site.last_event_at
                              ? formatUtcDateTime(site.last_event_at)
                              : "No events received yet"
                          }
                        >
                          Last event{" "}
                          {site.last_event_at
                            ? formatRelativeTime(site.last_event_at)
                            : "No events yet"}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-[4px]">
                      <span
                        className={`inline-flex items-center gap-[6px] rounded-control bg-cream px-[10px] py-[6px] text-[14px] font-medium ${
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

                      <button
                        ref={(el) => {
                          menuTriggerRefs.current[site.id] = el;
                        }}
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={isMenuOpen}
                        aria-controls={isMenuOpen ? menuId : undefined}
                        aria-label={`More actions for ${site.name}`}
                        onClick={() =>
                          setOpenMenuSiteId((prev) =>
                            prev === site.id ? null : site.id
                          )
                        }
                        className="t4l-hover-tint inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-control text-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
                      >
                        <span
                          aria-hidden="true"
                          className="text-[18px] leading-none tracking-[0.06em]"
                        >
                          ···
                        </span>
                      </button>
                    </div>

                    {isMenuOpen ? (
                      <div
                        ref={(el) => {
                          menuPanelRefs.current[site.id] = el;
                        }}
                        id={menuId}
                        role="menu"
                        aria-label={`Actions for ${site.name}`}
                        className="absolute top-[48px] right-0 z-30 w-[160px] rounded-panel bg-paper p-[6px] shadow-[var(--shadow-floating)]"
                      >
                        <div className="flex flex-col divide-y divide-sand">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openRenameDialog(site)}
                            className="t4l-hover-tint flex min-h-[44px] w-full cursor-pointer items-center rounded-control px-[12px] text-left text-[14px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openDeleteDialog(site)}
                            className="t4l-hover-tint flex min-h-[44px] w-full cursor-pointer items-center rounded-control px-[12px] text-left text-[14px] font-medium text-deep-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* Primary action row */}
                  <div className="flex flex-wrap items-center gap-[8px]">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        handleCopyText(
                          promptCopyKey,
                          agentPrompt,
                          "Could not copy prompt automatically. Expand setup and copy it manually."
                        )
                      }
                      aria-label={`Copy setup prompt for ${site.name}`}
                    >
                      <FixedWidthCopyLabel
                        defaultText="Copy prompt"
                        copiedText="Copied"
                        isCopied={isPromptCopied}
                      />
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        handleCopyText(
                          snippetCopyKey,
                          snippet,
                          "Could not copy script automatically. Expand setup and copy it manually."
                        )
                      }
                      aria-label={`Copy tracking script for ${site.name}`}
                    >
                      <FixedWidthCopyLabel
                        defaultText="Copy script"
                        copiedText="Copied"
                        isCopied={isSnippetCopied}
                      />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={isExpanded}
                      aria-controls={setupPanelId}
                      onClick={() => toggleSetup(site.id)}
                    >
                      <span>{isExpanded ? "Hide setup" : "View setup"}</span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 18 18"
                        fill="none"
                        aria-hidden="true"
                        className={`shrink-0 transition-transform duration-[220ms] ease-out ${
                          isExpanded ? "rotate-180" : "rotate-0"
                        }`}
                      >
                        <path
                          d="M4.5 6.75L9 11.25l4.5-4.5"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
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

                  {/* Collapsible setup section */}
                  <div
                    id={setupPanelId}
                    data-expanded={isExpanded ? "true" : "false"}
                    aria-hidden={!isExpanded}
                    className="t4l-collapse-220"
                  >
                    <div className="t4l-collapse-inner">
                      <div className="flex flex-col gap-[12px] border-t border-sand pt-[16px]">
                        <p className="text-[14px] leading-[1.45] text-stone">
                          Paste the script inside &lt;head&gt;, or give the
                          prompt to your coding agent.
                        </p>

                        <div className="rounded-control bg-cream p-[12px]">
                          <pre className="whitespace-pre-wrap break-all font-mono text-[13px] leading-[1.5] text-ink">
                            <code>{snippet}</code>
                          </pre>
                        </div>

                        <div className="rounded-control bg-cream p-[12px]">
                          <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-[1.5] text-ink">
                            <code>{agentPrompt}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {/* Add site dialog */}
      <Dialog
        open={addOpen}
        onClose={() => {
          if (!addLoading) {
            setAddOpen(false);
          }
        }}
        initialFocusRef={addNameInputRef}
        title="Add site"
        description="Add one of your Vercel websites to generate its tracking snippet."
      >
        <form
          onSubmit={handleAddSubmit}
          noValidate
          className="flex flex-col gap-[20px]"
        >
          <Input
            ref={addNameInputRef}
            label="Site name"
            placeholder="Portfolio"
            value={siteName}
            onChange={(event) => setSiteName(event.target.value)}
            error={nameError}
            disabled={addLoading}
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
            disabled={addLoading}
            required
          />

          {addSubmitError ? (
            <p role="alert" className="text-[14px] text-deep-terracotta">
              {addSubmitError}
            </p>
          ) : null}

          <hr className="border-sand" />

          <div className="flex flex-wrap items-center justify-end gap-[12px]">
            <Button
              variant="secondary"
              disabled={addLoading}
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={addLoading}>
              Add site
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Rename site dialog */}
      <Dialog
        open={Boolean(renameTarget)}
        onClose={() => {
          if (!renameLoading) {
            setRenameTarget(null);
          }
        }}
        initialFocusRef={renameInputRef}
        title="Rename site"
        description={renameTarget ? renameTarget.domain : undefined}
      >
        <form
          onSubmit={handleRenameSubmit}
          noValidate
          className="flex flex-col gap-[20px]"
        >
          <Input
            ref={renameInputRef}
            label="Site name"
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            error={renameError}
            disabled={renameLoading}
            required
          />

          <hr className="border-sand" />

          <div className="flex flex-wrap items-center justify-end gap-[12px]">
            <Button
              variant="secondary"
              disabled={renameLoading}
              onClick={() => setRenameTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={renameLoading}>
              Save name
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteLoading) {
            setDeleteTarget(null);
          }
        }}
        title={deleteTarget ? `Delete ${deleteTarget.name}?` : "Delete site"}
        description={deleteTarget ? deleteTarget.domain : undefined}
      >
        <div className="flex flex-col gap-[20px]">
          <p className="text-[16px] leading-[1.6] text-ink">
            Deleting this site permanently removes it along with any visitors,
            visits, and page views recorded for it.
          </p>

          {deleteError ? (
            <p role="alert" className="text-[14px] text-deep-terracotta">
              {deleteError}
            </p>
          ) : null}

          <hr className="border-sand" />

          <div className="flex flex-wrap items-center justify-end gap-[12px]">
            <Button
              variant="secondary"
              disabled={deleteLoading}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={deleteLoading}
              onClick={handleConfirmDelete}
            >
              Delete site
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

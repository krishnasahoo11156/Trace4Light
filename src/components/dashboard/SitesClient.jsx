"use client";

import { useEffect, useRef, useState } from "react";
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

/**
 * Sites client view reading and writing real sites in Supabase (create, rename,
 * and delete with confirmation), while enforcing DB rules via RLS + grants.
 */
export default function SitesClient({
  initialSites = [],
  queryError = null,
  appOrigin = "",
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const previewState = resolveDevPreviewState(searchParams);

  const [sites, setSites] = useState(initialSites);
  const [statusBanner, setStatusBanner] = useState("");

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
        <div className="flex flex-col gap-[20px]">
          {sites.map((site) => {
            const isConnected = site.status === "connected";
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

            return (
              <Panel
                key={site.id}
                className="t4l-fade-180"
                title={site.name}
                subtitle={site.domain}
                action={
                  <div className="flex flex-wrap items-center gap-[8px]">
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
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRenameDialog(site)}
                    >
                      Rename
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openDeleteDialog(site)}
                    >
                      Delete
                    </Button>
                  </div>
                }
              >
                <div className="flex flex-col gap-[16px]">
                  <div className="flex flex-wrap items-center justify-between gap-[12px] text-[14px]">
                    <span className="text-stone">
                      Last event:{" "}
                      <strong className="font-medium text-ink">
                        {site.last_event_at
                          ? `${formatRelativeTime(site.last_event_at)} (${formatUtcDateTime(site.last_event_at)})`
                          : "No events yet"}
                      </strong>
                    </span>
                  </div>

                  <hr className="border-sand" />

                  <div className="flex flex-col gap-[10px]">
                    <div className="flex flex-wrap items-center justify-between gap-[8px]">
                      <span className="text-[14px] font-medium text-ink">
                        Tracking snippet
                      </span>
                      <span className="text-[14px] text-stone">
                        Paste inside your site&apos;s &lt;head&gt;
                      </span>
                    </div>

                    <div className="flex flex-col gap-[12px] rounded-control bg-cream p-[12px] sm:flex-row sm:items-center sm:justify-between">
                      <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px] leading-[1.5] text-ink">
                        <code>{snippet}</code>
                      </pre>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          handleCopyText(
                            snippetCopyKey,
                            snippet,
                            "Could not copy snippet automatically. Select and copy it manually."
                          )
                        }
                        aria-label={`Copy tracking snippet for ${site.name}`}
                        className="min-w-[88px] shrink-0 self-start sm:self-center"
                      >
                        {isSnippetCopied ? "Copied" : "Copy"}
                      </Button>
                    </div>

                    {snippetCopyError ? (
                      <p
                        role="alert"
                        className="text-[14px] text-deep-terracotta"
                      >
                        {snippetCopyError}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-[10px]">
                    <div className="flex flex-wrap items-center justify-between gap-[8px]">
                      <span className="text-[14px] font-medium text-ink">
                        Setup prompt for your coding agent
                      </span>
                      <span className="text-[14px] text-stone">
                        Handles single/multi-page sites &amp; CSP safely
                      </span>
                    </div>

                    <div className="flex flex-col gap-[12px] rounded-control bg-cream p-[12px]">
                      <pre className="max-h-[180px] min-w-0 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px] leading-[1.5] text-ink">
                        <code>{agentPrompt}</code>
                      </pre>

                      <div className="flex flex-wrap items-center justify-end gap-[12px]">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            handleCopyText(
                              promptCopyKey,
                              agentPrompt,
                              "Could not copy prompt automatically. Select and copy it manually."
                            )
                          }
                          aria-label={`Copy setup prompt for ${site.name}`}
                          className="min-w-[116px]"
                        >
                          {isPromptCopied ? "Copied" : "Copy prompt"}
                        </Button>
                      </div>
                    </div>

                    {promptCopyError ? (
                      <p
                        role="alert"
                        className="text-[14px] text-deep-terracotta"
                      >
                        {promptCopyError}
                      </p>
                    ) : null}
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

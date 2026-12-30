/**
 * Quiet Paper (#FFFCF6) surface with 14px corners, no shadow,
 * and optional Sand (#E6DDCC) decorative dividers.
 */
export default function Panel({
  title,
  subtitle,
  action,
  footer,
  children,
  className = "",
}) {
  return (
    <section
      className={`min-w-0 rounded-panel bg-paper p-[clamp(16px,4vw,24px)] ${className}`}
    >
      {title || subtitle || action ? (
        <header className="flex flex-wrap items-start justify-between gap-[16px] border-b border-sand pb-[16px]">
          <div className="flex min-w-0 flex-col gap-[4px]">
            {title ? (
              <h2 className="font-heading text-[20px] font-normal leading-[1.25] text-ink">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="text-[14px] leading-[1.45] text-stone">
                {subtitle}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}

      <div className={title || subtitle || action ? "pt-[16px]" : ""}>
        {children}
      </div>

      {footer ? (
        <footer className="mt-[24px] border-t border-sand pt-[16px]">
          {footer}
        </footer>
      ) : null}
    </section>
  );
}

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

// A disclosure with regular buttons so Tab, touch and shortcuts work together.
export function ToolMenu({ label, trigger, children, className }: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open]);
  function dismiss() {
    button.current?.focus({ preventScroll: true });
    setOpen(false);
  }
  return (
    <div className={'tool-menu ' + className} ref={root}
      onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={event => {
        if (!open) {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => {
              const items = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') ?? []);
              (event.key === 'ArrowDown' ? items[0] : items[items.length - 1])?.focus();
            });
          }
          return;
        }
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          dismiss();
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          const items = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') ?? []);
          const index = items.indexOf(document.activeElement as HTMLElement);
          const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? items.length - 1 : index - 1;
          items[(next + items.length) % items.length]?.focus();
        }
      }}>
      <button type="button" className="tool-trigger" ref={button} aria-label={label} title={label}
        aria-expanded={open} aria-controls={open ? id : undefined} onClick={event => { event.currentTarget.focus({ preventScroll: true }); setOpen(!open); }}>
        {trigger}
      </button>
      {open && (
        <div ref={panel} id={id} className="tool-panel" role="group" aria-label={label}
          onClick={event => { if ((event.target as Element).closest('button, a')) dismiss(); }}>
          {children}
        </div>
      )}
    </div>
  );
}

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { fold } from './translations/language';
import './picker.css';

type Option = { value: string; label: string; group?: string; disabled?: boolean };
type PickerProps = {
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  disabled?: boolean;
  describedBy?: string;
  onEscape?: () => void;
};

const preferNative = matchMedia('(pointer: coarse), (forced-colors: active)');
function watchMode(update: () => void) {
  preferNative.addEventListener('change', update);
  return () => preferNative.removeEventListener('change', update);
}

export function Picker(props: PickerProps) {
  const native = useSyncExternalStore(watchMode, () => preferNative.matches);
  const { label, value, options, onChange, disabled, describedBy, onEscape } = props;
  const groups = new Map<string, Option[]>();
  for (const option of options) {
    const key = option.group ?? '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(option);
  }
  if (!native && 'showPopover' in HTMLElement.prototype)
    return <DesktopPicker {...props} groups={groups} />;
  return (
    <select
      aria-label={label}
      aria-describedby={describedBy}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented && onEscape &&
          CSS.supports('selector(:open)') && !event.currentTarget.matches(':open')) {
          event.preventDefault();
          onEscape();
        }
      }}
    >
      {Array.from(groups, ([group, items]) => {
        const rows = items.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>);
        return group ? <optgroup key={group} label={group}>{rows}</optgroup> : rows;
      })}
    </select>
  );
}

// Keep focus on the trigger. The popover stays in its original dialog or panel
// for accessibility, but renders above scroll containers and frosted surfaces.
function DesktopPicker({
  label, value, options, onChange, disabled, describedBy, onEscape, groups,
}: PickerProps & { groups: Map<string, Option[]> }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  const pointer = useRef(false);
  const typed = useRef({ prefix: '', time: 0 });
  const [active, setActive] = useState<string | null>(null);
  const entries = Array.from(groups.values()).flat().filter(o => !o.disabled);
  const selected = options.find(o => o.value === value);
  const initial = selected && !selected.disabled ? selected : entries[0];
  const open = active !== null && !disabled && entries.length > 0;
  const current = entries.find(o => o.value === active) ?? initial;
  const optionId = (option: Option) => id + '-' + encodeURIComponent(option.value);
  const close = () => {
    typed.current.prefix = '';
    pointer.current = false;
    setActive(null);
  };
  const choose = (option: Option) => {
    close();
    trigger.current?.focus({ preventScroll: true });
    onChange(option.value);
  };

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = trigger.current!;
    const popup = list.current!;
    popup.showPopover();
    const position = (event?: Event) => {
      if (event?.target === popup) return;
      const box = anchor.getBoundingClientRect();
      const inset = 8, gap = 6;
      if (!box.width || box.bottom <= 0 || box.top >= innerHeight) return close();
      if (event?.target instanceof Element && event.target.contains(anchor)) {
        const bounds = event.target.getBoundingClientRect();
        if (box.bottom <= bounds.top || box.top >= bounds.bottom) return close();
      }
      popup.style.setProperty('--trigger-width', box.width + 'px');
      const below = innerHeight - box.bottom - inset - gap;
      const above = box.top - inset - gap;
      const flip = below < Math.min(360, popup.scrollHeight + 2) && above > below;
      popup.style.maxHeight = Math.min(360, flip ? above : below) + 'px';
      popup.style.left = Math.max(inset, Math.min(box.left, innerWidth - popup.offsetWidth - inset)) + 'px';
      popup.style.top = (flip ? box.top - popup.offsetHeight - gap : box.bottom + gap) + 'px';
    };
    const dismiss = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!anchor.contains(target) && !popup.contains(target)) close();
    };
    position();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    document.addEventListener('pointerdown', dismiss, true);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      document.removeEventListener('pointerdown', dismiss, true);
      if (popup.matches(':popover-open')) popup.hidePopover();
    };
  }, [open]);

  useLayoutEffect(() => {
    if (open && !pointer.current)
      list.current?.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest' });
  }, [open, current?.value]);

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.nativeEvent.isComposing || event.defaultPrevented) return;
    const key = event.key;
    // The viewer also listens on window for orbit, layer and grading shortcuts.
    if (open || key === 'ArrowLeft' || key === 'ArrowRight') event.stopPropagation();
    if (event.metaKey || event.ctrlKey) return;
    pointer.current = false;
    if (key === 'Tab') return close();
    if (key === 'Escape' && !open && !onEscape) return;
    const index = entries.indexOf(current);
    if (key === 'Escape' || (event.altKey && key === 'ArrowUp')) {
      if (open) close();
      else onEscape?.();
    } else if (key === 'Enter' || key === ' ') {
      if (!event.repeat) {
        if (open) choose(current);
        else setActive(initial.value);
      }
    } else if (key === 'Home' || key === 'End') {
      setActive(entries[key === 'Home' ? 0 : entries.length - 1].value);
    } else if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(key)) {
      const step = (key.endsWith('Up') || key === 'ArrowLeft' ? -1 : 1) * (key.startsWith('Page') ? 8 : 1);
      const next = open ? Math.min(entries.length - 1, Math.max(0, index + step))
        : step < 0 && selected?.disabled ? entries.length - 1 : index;
      setActive(entries[next].value);
    } else if (key.length === 1 && !event.altKey) {
      const letter = fold(key);
      const prefix = event.timeStamp - typed.current.time < 650 ? typed.current.prefix : '';
      const query = prefix === letter ? letter : prefix + letter;
      typed.current = { prefix: query, time: event.timeStamp };
      const start = open && query.length === 1 ? index + 1 : 0;
      const match = [...entries.slice(start), ...entries.slice(0, start)].find(o => fold(o.label).startsWith(query));
      if (match) setActive(match.value);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <>
      <button
        type="button"
        role="combobox"
        className="picker-trigger"
        ref={trigger}
        disabled={disabled || !entries.length}
        aria-label={label}
        aria-describedby={describedBy}
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        aria-activedescendant={open ? optionId(current) : undefined}
        onKeyDown={handleKey}
        onBlur={close}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          if (open) close();
          else setActive(initial.value);
        }}
      >
        <span className="picker-caption">{selected?.label ?? initial?.label}</span>
      </button>
      {open && (
        <span
          ref={list}
          id={id}
          popover="manual"
          className="picker-list"
          role="listbox"
          aria-label={label}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => event.preventDefault()}
        >
          {Array.from(groups, ([group, items]) => {
            const rows = items.filter(o => !o.disabled).map((option) => (
              <span
                key={option.value}
                id={optionId(option)}
                role="option"
                aria-selected={option.value === value}
                data-active={option === current}
                className="picker-choice"
                onPointerMove={() => {
                  pointer.current = true;
                  setActive(option.value);
                }}
                onClick={() => choose(option)}
              >
                {option.label}
              </span>
            ));
            return group ? (
              <span role="group" aria-label={group} className="picker-group" key={group}>
                <span className="picker-heading" aria-hidden="true">{group}</span>
                {rows}
              </span>
            ) : rows;
          })}
        </span>
      )}
    </>
  );
}

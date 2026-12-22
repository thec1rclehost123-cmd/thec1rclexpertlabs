'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { CheckIcon, ChevronDownIcon } from '@c1rcle/icons';

import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export interface ThemedSelectOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean | undefined;
}

/**
 * Attribute put on every trigger. Stylesheets that styled a native `select` for a
 * screen target `:is(select, [data-themed-select])`, so each screen keeps its look.
 */
export const THEMED_SELECT_ATTRIBUTE = 'data-themed-select';

type TriggerAttributes = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'children' | 'role' | 'name'
>;

interface BaseProps<T extends string> extends TriggerAttributes {
  readonly id?: string | undefined;
  readonly className?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly options: readonly ThemedSelectOption<T>[];
  /** Name for a hidden input, so the value is submitted with an enclosing form. */
  readonly name?: string | undefined;
  /** Shown when no option matches the value. */
  readonly placeholder?: string | undefined;
  /** Class for the outer wrapper (layout: width, margins, grid placement). */
  readonly wrapperClassName?: string | undefined;
}

export interface ThemedSelectProps<T extends string> extends BaseProps<T> {
  readonly value?: T | undefined;
  readonly defaultValue?: T | undefined;
  readonly onChange?: ((value: T) => void) | undefined;
}

export interface ThemedMultiSelectProps<T extends string> extends BaseProps<T> {
  readonly value: readonly T[];
  readonly onChange: (value: T[]) => void;
}

const defaultTriggerClass =
  'rounded-xl border border-white/20 bg-black px-4 py-3 text-sm text-white hover:border-white/35 focus-visible:border-[var(--partner-v3-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-glow)] aria-expanded:border-[var(--partner-v3-accent)] aria-[invalid=true]:border-[var(--state-error)]';

const structuralTriggerClass =
  'flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60';

const PANEL_MAX_HEIGHT = 264;

function useListbox<T extends string>(options: readonly ThemedSelectOption<T>[], initial: number) {
  const generatedId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const [activeIndex, setActiveIndex] = useState(initial);
  const listboxId = `${generatedId}-listbox`;
  const optionId = (index: number) => `${listboxId}-${String(index)}`;

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setDropUp(below < PANEL_MAX_HEIGHT && rect.top > below);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const element = document.getElementById(`${listboxId}-${String(activeIndex)}`);
    if (element && typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex, listboxId]);

  const step = (from: number, direction: 1 | -1) => {
    for (let index = from + direction; index >= 0 && index < options.length; index += direction) {
      if (!options[index]?.disabled) return index;
    }
    return from;
  };

  const openAt = (index: number) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  /** Shared keys. Returns true when handled; Enter/Space/type-ahead are left to the caller. */
  const navigate = (event: KeyboardEvent<HTMLButtonElement>, selectedIndex: number): boolean => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (!open) openAt(selectedIndex);
        else setActiveIndex((index) => step(index, event.key === 'ArrowDown' ? 1 : -1));
        return true;
      case 'Home':
      case 'End':
        if (!open) return false;
        event.preventDefault();
        setActiveIndex(event.key === 'Home' ? step(-1, 1) : step(options.length, -1));
        return true;
      case 'Escape':
        if (open) {
          // Close only the list, not an enclosing dialog.
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
        return true;
      case 'Tab':
        setOpen(false);
        return true;
      default:
        return false;
    }
  };

  const typeAheadIndex = (key: string, from: number) => {
    if (key.length !== 1 || !/\S/.test(key)) return -1;
    const lower = key.toLowerCase();
    for (let offset = 1; offset <= options.length; offset += 1) {
      const index = (from + offset) % options.length;
      const option = options[index];
      if (option && !option.disabled && option.label.toLowerCase().startsWith(lower)) return index;
    }
    return -1;
  };

  return {
    rootRef,
    buttonRef,
    open,
    setOpen,
    dropUp,
    activeIndex,
    setActiveIndex,
    listboxId,
    optionId,
    openAt,
    close,
    navigate,
    typeAheadIndex,
  };
}

function Panel({
  id,
  labelledBy,
  dropUp,
  multiselectable,
  children,
}: {
  id: string;
  labelledBy: string;
  dropUp: boolean;
  multiselectable?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      role="listbox"
      aria-labelledby={labelledBy}
      aria-multiselectable={multiselectable}
      tabIndex={-1}
      className={`absolute inset-x-0 z-50 max-h-[264px] overflow-y-auto rounded-xl border border-[var(--partner-v3-border-strong)] bg-[var(--surface-elevated,#1c1c1f)] p-1 text-left text-sm font-normal normal-case tracking-normal text-[var(--partner-v3-ink,#f5f5f3)] shadow-[0_16px_40px_rgb(0_0_0/0.55)] ${
        dropUp ? 'bottom-full mb-2' : 'top-full mt-2'
      }`}
    >
      {children}
    </div>
  );
}

function OptionRow({
  id,
  label,
  selected,
  active,
  disabled,
  onHover,
  onPick,
}: {
  id: string;
  label: string;
  selected: boolean;
  active: boolean;
  disabled: boolean;
  onHover: () => void;
  onPick: () => void;
}) {
  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- keyboard selection is handled by the combobox button via aria-activedescendant
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      onMouseEnter={onHover}
      // Keep focus on the combobox button while clicking an option.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={(event) => {
        // Stop an enclosing <label> from re-activating the trigger.
        event.preventDefault();
        if (!disabled) onPick();
      }}
      className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${
        disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
      } ${active && !disabled ? 'bg-white/10' : ''} ${
        selected ? 'text-[var(--partner-v3-accent,#ff6842)]' : ''
      }`}
    >
      <span className="min-w-0">{label}</span>
      <CheckIcon
        aria-hidden="true"
        size={16}
        className={`shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

function TriggerContent({ text, muted, open }: { text: string; muted: boolean; open: boolean }) {
  return (
    <>
      <span className={`min-w-0 truncate ${muted ? 'opacity-60' : ''}`}>{text}</span>
      <ChevronDownIcon
        aria-hidden="true"
        size={16}
        className={`shrink-0 opacity-70 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
      />
    </>
  );
}

/**
 * Themed replacement for a native single `<select>`. Works controlled (`value` + `onChange`)
 * or uncontrolled (`defaultValue`), and with `name` it submits through an enclosing form.
 * Pass `className` to style the trigger yourself; without it, the default dark field look is used.
 */
export function ThemedSelect<T extends string>({
  options,
  value: controlledValue,
  defaultValue,
  onChange,
  name,
  placeholder = '',
  wrapperClassName,
  className,
  id,
  disabled,
  onClick: externalClick,
  onKeyDown: externalKeyDown,
  ...triggerProps
}: ThemedSelectProps<T>) {
  const [uncontrolledValue, setUncontrolledValue] = useState<T | undefined>(
    defaultValue ?? options[0]?.value,
  );
  const value = controlledValue ?? uncontrolledValue;
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const {
    rootRef,
    buttonRef,
    open,
    setOpen,
    dropUp,
    activeIndex,
    setActiveIndex,
    listboxId,
    optionId,
    openAt,
    close,
    navigate,
    typeAheadIndex,
  } = useListbox(options, selectedIndex);
  const selected = options.find((option) => option.value === value);
  const generatedId = useId();
  const buttonId = id ?? `${generatedId}-trigger`;

  const commit = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    if (controlledValue === undefined) setUncontrolledValue(option.value);
    if (option.value !== value) onChange?.(option.value);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    externalKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (navigate(event, selectedIndex)) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) {
        commit(activeIndex);
        close();
      } else openAt(selectedIndex);
      return;
    }
    const match = typeAheadIndex(event.key, open ? activeIndex : selectedIndex);
    if (match < 0) return;
    if (open) setActiveIndex(match);
    else commit(match);
  };

  return (
    <div ref={rootRef} className={['relative min-w-0', wrapperClassName].filter(Boolean).join(' ')}>
      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
      <button
        {...triggerProps}
        {...{ [THEMED_SELECT_ATTRIBUTE]: '' }}
        ref={buttonRef}
        id={buttonId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        disabled={disabled}
        onClick={(event) => {
          externalClick?.(event);
          if (event.defaultPrevented) return;
          if (open) setOpen(false);
          else openAt(selectedIndex);
        }}
        onKeyDown={onKeyDown}
        className={`${structuralTriggerClass} ${className ?? defaultTriggerClass}`}
      >
        <TriggerContent text={selected?.label ?? placeholder} muted={!selected} open={open} />
      </button>
      {open ? (
        <Panel id={listboxId} labelledBy={buttonId} dropUp={dropUp}>
          {options.map((option, index) => (
            <OptionRow
              key={option.value}
              id={optionId(index)}
              label={option.label}
              selected={option.value === value}
              active={index === activeIndex}
              disabled={option.disabled ?? false}
              onHover={() => {
                setActiveIndex(index);
              }}
              onPick={() => {
                commit(index);
                close();
              }}
            />
          ))}
        </Panel>
      ) : null}
    </div>
  );
}

/** Themed replacement for `<select multiple>`: the list stays open while options are toggled. */
export function ThemedMultiSelect<T extends string>({
  options,
  value,
  onChange,
  name,
  placeholder = 'None selected',
  wrapperClassName,
  className,
  id,
  disabled,
  onClick: externalClick,
  onKeyDown: externalKeyDown,
  ...triggerProps
}: ThemedMultiSelectProps<T>) {
  const {
    rootRef,
    buttonRef,
    open,
    setOpen,
    dropUp,
    activeIndex,
    setActiveIndex,
    listboxId,
    optionId,
    openAt,
    navigate,
    typeAheadIndex,
  } = useListbox(options, 0);
  const generatedId = useId();
  const buttonId = id ?? `${generatedId}-trigger`;
  const chosen = options.filter((option) => value.includes(option.value));

  const toggle = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(
      value.includes(option.value)
        ? value.filter((item) => item !== option.value)
        : options
            .filter((item) => item.value === option.value || value.includes(item.value))
            .map((item) => item.value),
    );
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    externalKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (navigate(event, 0)) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) toggle(activeIndex);
      else openAt(0);
      return;
    }
    const match = typeAheadIndex(event.key, activeIndex);
    if (match < 0) return;
    if (open) setActiveIndex(match);
    else openAt(match);
  };

  return (
    <div ref={rootRef} className={['relative min-w-0', wrapperClassName].filter(Boolean).join(' ')}>
      {name
        ? value.map((item) => <input key={item} type="hidden" name={name} value={item} />)
        : null}
      <button
        {...triggerProps}
        {...{ [THEMED_SELECT_ATTRIBUTE]: '' }}
        ref={buttonRef}
        id={buttonId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        disabled={disabled}
        onClick={(event) => {
          externalClick?.(event);
          if (event.defaultPrevented) return;
          if (open) setOpen(false);
          else openAt(0);
        }}
        onKeyDown={onKeyDown}
        className={`${structuralTriggerClass} ${className ?? defaultTriggerClass}`}
      >
        <TriggerContent
          text={chosen.length ? chosen.map((option) => option.label).join(', ') : placeholder}
          muted={chosen.length === 0}
          open={open}
        />
      </button>
      {open ? (
        <Panel id={listboxId} labelledBy={buttonId} dropUp={dropUp} multiselectable>
          {options.map((option, index) => (
            <OptionRow
              key={option.value}
              id={optionId(index)}
              label={option.label}
              selected={value.includes(option.value)}
              active={index === activeIndex}
              disabled={option.disabled ?? false}
              onHover={() => {
                setActiveIndex(index);
              }}
              onPick={() => {
                setActiveIndex(index);
                toggle(index);
              }}
            />
          ))}
        </Panel>
      ) : null}
    </div>
  );
}

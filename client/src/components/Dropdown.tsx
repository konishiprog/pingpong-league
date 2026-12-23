"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

export function useDropdownMenu() {
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        menuRef.current?.removeAttribute("open");
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  function closeMenu() {
    menuRef.current?.removeAttribute("open");
  }

  return { menuRef, closeMenu };
}

export function DropdownMenu({
  menuRef,
  label,
  children,
}: {
  menuRef: RefObject<HTMLDetailsElement | null>;
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <details ref={menuRef} className="dropdown">
      <summary>{label}</summary>
      <div className="dropdown-menu">{children}</div>
    </details>
  );
}

export function Dropdown({
  name,
  options,
  value,
  defaultValue,
  onChange,
}: {
  name?: string;
  options: { value: string; label: string }[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  const { menuRef, closeMenu } = useDropdownMenu();
  const [innerValue, setInnerValue] = useState(defaultValue ?? "");
  const currentValue = value ?? innerValue;
  const currentLabel = options.find((option) => option.value === currentValue)?.label;

  function selectOption(optionValue: string) {
    setInnerValue(optionValue);
    onChange?.(optionValue);
    closeMenu();
  }

  return (
    <>
      <DropdownMenu menuRef={menuRef} label={currentLabel}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={option.value === currentValue ? "dropdown-option selected" : "dropdown-option"}
            onClick={() => selectOption(option.value)}
          >
            {option.label}
          </button>
        ))}
      </DropdownMenu>
      {name && <input type="hidden" name={name} value={currentValue} />}
    </>
  );
}

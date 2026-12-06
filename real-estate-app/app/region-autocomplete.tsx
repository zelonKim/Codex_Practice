"use client";

import { useEffect, useId, useRef, useState } from "react";

type Region = { name: string; code: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function RegionAutocomplete({ value, onChange }: Props) {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<Region[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const requestId = useRef(0);
  const focused = useRef(false);

  useEffect(() => {
    const query = value.trim();
    const id = ++requestId.current;
    if (!query) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/regions?q=${encodeURIComponent(query)}`);
        const payload = (await response.json()) as { suggestions?: Region[] };
        if (id !== requestId.current) return;
        setSuggestions(response.ok ? payload.suggestions ?? [] : []);
        setActiveIndex(-1);
        setOpen(focused.current);
      } catch {
        if (id === requestId.current) {
          setSuggestions([]);
          setOpen(false);
        }
      }
    }, 160);
    return () => window.clearTimeout(timer);
  }, [value]);

  function choose(region: Region) {
    onChange(region.name);
    setSuggestions([]);
    setOpen(false);
  }

  return (
    <div className="region-autocomplete">
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => {
          focused.current = true;
          if (suggestions.length > 0) setOpen(true);
        }}
        onBlur={() => {
          focused.current = false;
          window.setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && suggestions.length) {
            event.preventDefault();
            setOpen(true);
            setActiveIndex((index) => (index + 1) % suggestions.length);
          } else if (event.key === "ArrowUp" && suggestions.length) {
            event.preventDefault();
            setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
          } else if (event.key === "Enter" && open && activeIndex >= 0) {
            event.preventDefault();
            choose(suggestions[activeIndex]);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        required
        aria-label="지역명"
        aria-autocomplete="list"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
      />
      {open && suggestions.length > 0 && (
        <ul className="region-suggestions" id={listId} role="listbox" aria-label="지역 후보">
          {suggestions.map((region, index) => (
            <li
              id={`${listId}-${index}`}
              key={region.code}
              role="option"
              aria-selected={index === activeIndex}
              className={index === activeIndex ? "is-active" : ""}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(region)}
            >
              {region.name}
              <small>{region.code}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

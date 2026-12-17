"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * A pill that slides behind the chosen tab instead of jumping to it.
 *
 * Put the pill element (with motion.module.css's `pill` class) inside the
 * tabs' container, give the container `position: relative`, and hand each tab
 * `itemRef(i)`. Once the pill is placed, the container gets
 * `data-pill="on"`, so CSS can make the chosen tab see-through to show it;
 * until then (before the page's JavaScript runs) the tab keeps its own fill.
 */
export function useGlidePill(active: number) {
  const pillRef = useRef<HTMLSpanElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const shown = useRef<number | null>(null);

  // LESSON: no React state here. The pill's position is written straight
  // onto the element, so moving it never re-renders the tabs. A layout
  // effect runs after React updates the page but before the browser paints,
  // so the pill is never seen in the wrong place.
  useLayoutEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const from = shown.current;
    // First placement doesn't slide; after that, the leading edge depends
    // on the direction.
    pill.dataset.dir = from === null || from === active ? "none" : active > from ? "right" : "left";
    shown.current = active;
    place(pill, items.current[active] ?? null);
  }, [active]);

  // Tabs change size when fonts load, when labels shorten on phones, or when
  // the numbers inside them change. Follow them without restarting a slide.
  useEffect(() => {
    const pill = pillRef.current;
    if (!pill?.parentElement) return;
    const observer = new ResizeObserver(() => {
      if (shown.current !== null) place(pill, items.current[shown.current] ?? null);
    });
    observer.observe(pill.parentElement);
    items.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const itemRef = (i: number) => (el: HTMLElement | null) => {
    items.current[i] = el;
  };

  return { pillRef, itemRef };
}

function place(pill: HTMLElement, item: HTMLElement | null) {
  const box = pill.parentElement;
  if (!box) return;
  if (!item) {
    // Nothing chosen (or the tab is gone): hide the pill, let tabs fill themselves.
    pill.style.visibility = "hidden";
    delete box.dataset.pill;
    return;
  }
  pill.style.visibility = "";
  pill.style.left = `${item.offsetLeft}px`;
  pill.style.right = `${box.clientWidth - item.offsetLeft - item.offsetWidth}px`;
  pill.style.top = `${item.offsetTop}px`;
  pill.style.height = `${item.offsetHeight}px`;
  pill.style.borderRadius = getComputedStyle(item).borderRadius;
  box.dataset.pill = "on";
}

import { useEffect, type RefObject } from "react";

const REVEAL_SELECTOR = "[data-reveal]";

function createCounter(element: HTMLElement) {
  const text = element.firstChild;
  if (!(text instanceof Text)) return;
  const label = text.data;
  const parts = /^([^\d]*)(\d+(?:[ .]\d{3})*)(?![\d.,])(.*)$/.exec(label);
  if (!parts) return;

  const prefix = parts[1] ?? "";
  const digits = parts[2] ?? "";
  const suffix = parts[3] ?? "";
  const separator = digits.includes(".") ? "." : digits.includes(" ") ? " " : "";
  const target = Number(separator ? digits.replaceAll(separator, "") : digits);
  if (!target) return;

  let start: number | undefined;
  let lastValue = label;
  return (now: number) => {
    // A new reading can replace the text while the counter is moving.
    if (!text.isConnected || text.data !== lastValue) return false;
    start ??= now;
    const progress = Math.min(1, (now - start) / 700);
    const value = String(Math.round(target * (1 - (1 - progress) ** 3)));
    const formatted = separator ? value.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : value;
    const nextValue = progress === 1 ? label : `${prefix}${formatted}${suffix}`;
    if (nextValue !== lastValue) text.data = nextValue;
    lastValue = nextValue;
    return progress < 1;
  };
}

/**
 * Tracks every `[data-reveal]` block against the viewport, both ways: a block
 * is `data-entered` while on screen and carries `data-side="above|below"` once
 * it has left, so it can come apart toward the side it left by and assemble
 * again on return. `[data-count]` figures count each time their block enters.
 * Without an observer or with reduced motion nothing is armed and everything
 * is simply visible.
 *
 * State lives in data attributes, never in classes: React rewrites `className`
 * on re-render and would silently drop it.
 */
export function useScrollReveal(
  root: RefObject<HTMLElement | null>,
  /** Told when a block starts assembling or coming apart (never for the first placement). */
  onMove?: RefObject<((kind: "assemble" | "apart") => void) | null>,
) {
  useEffect(() => {
    const container = root.current;
    if (
      !container ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const counters = new Map<HTMLElement, (now: number) => boolean>();
    let frame = 0;
    const tick = (now: number) => {
      for (const [element, update] of counters) {
        if (!update(now)) counters.delete(element);
      }
      frame = counters.size ? requestAnimationFrame(tick) : 0;
    };
    const blocks = new Set<HTMLElement>();

    // What the current observer batch did; one report per batch, assembling first.
    let moved: "assemble" | "apart" | null = null;
    const place = (block: HTMLElement, entered: boolean, top: number) => {
      const wasEntered = block.hasAttribute("data-entered");
      block.toggleAttribute("data-entered", entered);
      if (entered) {
        block.removeAttribute("data-side");
        if (wasEntered) return;
        moved = "assemble";
        for (const counter of block.querySelectorAll<HTMLElement>("[data-count]")) {
          if (counters.has(counter)) continue;
          const update = createCounter(counter);
          if (update) counters.set(counter, update);
        }
        if (counters.size && !frame) frame = requestAnimationFrame(tick);
      } else {
        block.setAttribute("data-side", top < 0 ? "above" : "below");
        if (wasEntered) moved ??= "apart";
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          place(entry.target as HTMLElement, entry.isIntersecting, entry.boundingClientRect.top);
        }
        if (moved) onMove?.current?.(moved);
        moved = null;
      },
      { rootMargin: "-58px 0px -6% 0px" },
    );

    const arm = (block: HTMLElement, box: DOMRect, bottom: number) => {
      blocks.add(block);
      // Set the starting state now so nothing on screen blinks before the observer reports.
      block.toggleAttribute("data-entered", box.bottom > 58 && box.top < bottom);
      if (!block.hasAttribute("data-entered")) {
        block.setAttribute("data-side", box.top < 0 ? "above" : "below");
      }
      block.setAttribute("data-armed", "");
      observer.observe(block);
    };
    const armAll = (elements: Iterable<HTMLElement>) => {
      const bottom = window.innerHeight * 0.94;
      const pending = [...new Set(elements)].filter((block) => !blocks.has(block) && container.contains(block));
      const measured = pending.map((block) => ({ block, box: block.getBoundingClientRect() }));
      measured.forEach(({ block, box }) => arm(block, box, bottom));
    };

    const revealBlocks = (node: Node) => {
      if (!(node instanceof HTMLElement)) return [];
      const descendants = Array.from(node.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
      return node.matches(REVEAL_SELECTOR) ? [node, ...descendants] : descendants;
    };

    armAll(container.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
    // Catalog and checkout panels may mount after Supabase or a lazy import resolves.
    const changes = new MutationObserver((records) => {
      const pending: HTMLElement[] = [];
      for (const record of records) {
        record.removedNodes.forEach((node) => {
          for (const block of revealBlocks(node)) {
            if (container.contains(block)) continue;
            observer.unobserve(block);
            blocks.delete(block);
          }
        });
        record.addedNodes.forEach((node) => pending.push(...revealBlocks(node)));
      }
      if (pending.length) armAll(pending);
    });
    changes.observe(container, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      changes.disconnect();
      if (frame) cancelAnimationFrame(frame);
      for (const block of blocks) {
        block.removeAttribute("data-armed");
        block.removeAttribute("data-entered");
        block.removeAttribute("data-side");
      }
    };
  }, [root, onMove]);
}

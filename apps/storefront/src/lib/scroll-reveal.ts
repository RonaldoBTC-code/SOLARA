import { useEffect, type RefObject } from "react";

const REVEAL_SELECTOR = "[data-reveal]";

/**
 * Tracks every `[data-reveal]` block against the viewport, both ways: a block
 * is `data-entered` while on screen and carries `data-side="above|below"` once
 * it has left, so it can come apart toward the side it left by and assemble
 * again on return.
 * Without an observer the observer mode is skipped; with reduced motion everything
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
    if (!container || !("IntersectionObserver" in window)) return;

    const compactOrTouch = window.matchMedia("(max-width: 1024px), (hover: none) and (pointer: coarse)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nativeTimeline = CSS.supports("animation-timeline: view()") &&
      CSS.supports("animation-range: entry 0% entry 100px");
    const updateMode = () => {
      container.setAttribute("data-reveal-mode", nativeTimeline && !compactOrTouch.matches ? "timeline" : "observer");
    };
    updateMode();
    compactOrTouch.addEventListener("change", updateMode);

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
        if (moved && !reducedMotion.matches) onMove?.current?.(moved);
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
      compactOrTouch.removeEventListener("change", updateMode);
      container.removeAttribute("data-reveal-mode");
      observer.disconnect();
      changes.disconnect();
      for (const block of blocks) {
        block.removeAttribute("data-armed");
        block.removeAttribute("data-entered");
        block.removeAttribute("data-side");
      }
    };
  }, [root, onMove]);
}

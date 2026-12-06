import { useEffect, useState } from "react";

/**
 * Reports which section crosses the middle of the viewport, so navigation can
 * mark where the visitor is. IntersectionObserver only: no scroll listener.
 */
export function useActiveSection(ids: readonly string[]): string {
  const [active, setActive] = useState("");

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    // Runs only when a section crosses the middle line, never per frame.
    const locate = () => {
      const middle = window.innerHeight / 2;
      const current = sections.find((section) => {
        const box = section.getBoundingClientRect();
        return box.top <= middle && box.bottom > middle;
      });
      // Between two sections the last one stays current.
      if (current) setActive(current.id);
    };
    const observer = new IntersectionObserver(locate, { rootMargin: "-45% 0px -54% 0px" });
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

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
    const observer = new IntersectionObserver((entries) => {
      const current = entries.find(({ isIntersecting }) => isIntersecting);
      if (current) setActive(current.target.id);
    }, { rootMargin: "-45% 0px -54% 0px" });
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

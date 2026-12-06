import { useEffect, type RefObject } from "react";

/**
 * Drives the footer sun: sets `--rise` (0–1) on the footer as it scrolls in.
 * It only listens to scroll while the footer is near the viewport and measures
 * at most once per frame; CSS turns `--rise` into scale and opacity.
 */
export function useFooterRays(
  footer: RefObject<HTMLElement | null>,
  brand: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const footerElement = footer.current;
    const brandElement = brand.current;
    if (
      !footerElement ||
      !brandElement ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let frame = 0;
    let listening = false;

    const measure = () => {
      frame = 0;
      const footerRect = footerElement.getBoundingClientRect();
      const brandTop = brandElement.getBoundingClientRect().top;
      const span = Math.max(1, footerRect.bottom - brandTop);
      const rise = Math.min(1, Math.max(0, (window.innerHeight - brandTop) / span));
      footerElement.style.setProperty("--rise", rise.toFixed(3));
    };
    const requestMeasure = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const stop = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", requestMeasure);
      window.removeEventListener("resize", requestMeasure);
      cancelAnimationFrame(frame);
      frame = 0;
      footerElement.classList.remove("is-near");
      footerElement.style.setProperty("--rise", "0");
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const near = entries.some((entry) => entry.isIntersecting);
        if (near && !listening) {
          listening = true;
          window.addEventListener("scroll", requestMeasure, { passive: true });
          window.addEventListener("resize", requestMeasure);
          footerElement.classList.add("is-near");
          requestMeasure();
        } else if (!near) {
          stop();
        }
      },
      { rootMargin: "80px 0px" },
    );
    observer.observe(footerElement);

    return () => {
      observer.disconnect();
      stop();
    };
  }, [footer, brand]);
}

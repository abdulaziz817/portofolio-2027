
"use client";

// CREATED BY ALGHIFF

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const [mounted, setMounted] = useState(false);
  const [isTouch, setIsTouch] = useState(true);

  useEffect(() => {
    setMounted(true);

    const media = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    setIsTouch(!media.matches);

    const updateDevice = (event: MediaQueryListEvent) => {
      setIsTouch(!event.matches);
    };

    media.addEventListener("change", updateDevice);

    return () => {
      media.removeEventListener("change", updateDevice);
    };
  }, []);

  useEffect(() => {
    if (!mounted || isTouch) return;

    const dot = dotRef.current;
    const ring = ringRef.current;

    if (!dot || !ring) return;

    let mouseX = -100;
    let mouseY = -100;

    let ringX = -100;
    let ringY = -100;

    let animationFrame = 0;
    let visible = false;

    const onMove = (event: MouseEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;

      if (!visible) {
        visible = true;
        dot.style.opacity = "1";
        ring.style.opacity = "1";
      }
    };

    const onLeave = () => {
      visible = false;
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    };

    const onEnter = () => {
      visible = true;
      dot.style.opacity = "1";
      ring.style.opacity = "1";
    };

    const onHover = (event: Event) => {
      const target = event.target;

      if (!(target instanceof Element)) return;

      const input = target.closest(
        "input, textarea, select, [contenteditable='true']"
      );

      const interactive = target.closest(
        [
          "a",
          "button",
          "[role='button']",
          ".tech-item",
          ".project-card",
          "[data-hover]",
          ".nexa-widget a",
          ".nexa-widget button",
        ].join(",")
      );

      const active = Boolean(interactive) && !input;

      dot.style.width = active ? "14px" : "8px";
      dot.style.height = active ? "14px" : "8px";

      ring.style.width = active ? "46px" : "32px";
      ring.style.height = active ? "46px" : "32px";
      ring.style.opacity = active ? "0.55" : "1";
    };

    const animate = () => {
      dot.style.left = `${mouseX}px`;
      dot.style.top = `${mouseY}px`;

      ringX += (mouseX - ringX) * 0.13;
      ringY += (mouseY - ringY) * 0.13;

      ring.style.left = `${ringX}px`;
      ring.style.top = `${ringY}px`;

      animationFrame = requestAnimationFrame(animate);
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseover", onHover);
    document.addEventListener("mouseout", onHover);

    document.documentElement.addEventListener(
      "mouseleave",
      onLeave
    );

    document.documentElement.addEventListener(
      "mouseenter",
      onEnter
    );

    animationFrame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrame);

      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onHover);
      document.removeEventListener("mouseout", onHover);

      document.documentElement.removeEventListener(
        "mouseleave",
        onLeave
      );

      document.documentElement.removeEventListener(
        "mouseenter",
        onEnter
      );
    };
  }, [mounted, isTouch]);

  if (!mounted || isTouch) return null;

  return createPortal(
    <>
      {/* CURSOR DOT */}
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 8,
          height: 8,
          borderRadius: "50%",
          backgroundColor: "#fff",
          mixBlendMode: "difference",
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
          zIndex: 2147483647,
          opacity: 0,
          transition:
            "width 0.2s ease, height 0.2s ease, opacity 0.2s ease",
          willChange: "left, top",
        }}
      />

      {/* CURSOR RING */}
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 32,
          height: 32,
          borderRadius: "50%",
          border: "1px solid #fff",
          mixBlendMode: "difference",
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
          zIndex: 2147483646,
          opacity: 0,
          transition:
            "width 0.3s ease, height 0.3s ease, opacity 0.2s ease",
          willChange: "left, top",
        }}
      />
    </>,
    document.body
  );
}

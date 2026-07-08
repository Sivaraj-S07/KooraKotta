import React, { useEffect, useRef, useState } from "react";

export function Loader({ label = "Loading..." }) {
  return <div className="loader">{label}</div>;
}

/**
 * Scroll-reveal wrapper: fades/slides its children into view the first time
 * they enter the viewport, then leaves them alone. Purely presentational —
 * falls back to always-visible if IntersectionObserver isn't available.
 */
export function Reveal({ children, className = "", delay = 0, as: Tag = "div", ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal${visible ? " reveal-visible" : ""}${className ? ` ${className}` : ""}`}
      style={{ transitionDelay: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * A single tasteful banana-leaf silhouette used as a decorative accent along the
 * edges of key sections. Purely ornamental (aria-hidden), never affects layout flow.
 */
export function LeafDecor({ className = "", flip = false }) {
  return (
    <svg
      className={`leaf-decor${flip ? " leaf-decor-flip" : ""} ${className}`}
      viewBox="0 0 200 420"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M100 10C40 70 10 170 24 260c10 66 42 118 76 150 34-32 66-84 76-150 14-90-16-190-76-250Z"
        fill="var(--leaf)"
        opacity="0.26"
      />
      <path
        d="M100 40V390"
        stroke="var(--gold)"
        strokeWidth="2"
        opacity="0.4"
        fill="none"
      />
      {[70, 130, 190, 250, 310].map((y) => (
        <path
          key={y}
          d={`M100 ${y} Q60 ${y + 20} 40 ${y + 55}`}
          stroke="var(--gold)"
          strokeWidth="1.5"
          opacity="0.28"
          fill="none"
        />
      ))}
      {[70, 130, 190, 250, 310].map((y) => (
        <path
          key={`r${y}`}
          d={`M100 ${y} Q140 ${y + 20} 160 ${y + 55}`}
          stroke="var(--gold)"
          strokeWidth="1.5"
          opacity="0.28"
          fill="none"
        />
      ))}
    </svg>
  );
}


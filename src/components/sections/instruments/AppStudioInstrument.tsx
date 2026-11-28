"use client";

import { useEffect, useRef } from "react";
import originalData from "../original_instruments.json";

const studioMarkup = {
  __html: originalData.bays.slice(
    originalData.bays.indexOf('<section class="g" id="app-studio">'),
    originalData.bays.indexOf('</section>', originalData.bays.indexOf('id="design-system"')) + 10
  ),
};

export default function AppStudioInstrument() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const studio = containerRef.current?.querySelector("#studio");
    const script = document.createElement("script");
    script.src = `/assets/js/studio.js?v=${Date.now()}`;
    script.type = "module";
    script.async = false;
    document.body.appendChild(script);
    return () => {
      studio?.dispatchEvent(new Event("flml:studio_dispose"));
      script.remove();
    };
  }, []);

  return (
    <>
      <div ref={containerRef} className="w-full text-left font-sans" dangerouslySetInnerHTML={studioMarkup} />
    </>
  );
}

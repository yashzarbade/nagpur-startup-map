"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Layers, MapPin } from "lucide-react";

export interface StartupMapProps {
  cityName?: string;
  citySlug?: string;
  center?: [number, number];
  zoom?: number;
  areas?: Array<{ name: string; lng: number; lat: number; zoom: number }>;
  companiesList?: any[];
}

function MapLoadingPlaceholder({ cityName = "Central India" }: { cityName?: string }) {
  return (
    <div className="relative w-full h-[480px] sm:h-[620px] rounded-2xl overflow-hidden border shadow-sm bg-muted/30 flex flex-col items-center justify-center text-center p-6">
      <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
        <Layers className="h-6 w-6 text-muted-foreground animate-spin" />
      </div>
      <p className="text-sm font-semibold text-foreground">Loading {cityName} Map...</p>
      <p className="text-xs text-muted-foreground mt-1">
        Preparing interactive Mapbox visualization
      </p>
    </div>
  );
}

// Dynamically import the heavy Mapbox GL component only on the client
const LazyMapboxMap = dynamic<StartupMapProps>(
  () => import("@/components/maps/StartupMap"),
  {
    ssr: false,
    loading: () => <MapLoadingPlaceholder />,
  }
);

/**
 * Viewport-aware wrapper so Mapbox GL JS is never fetched or initialized
 * until the map container approaches the viewport — keeping directory rendering
 * and initial page load fast with zero layout shift.
 */
export function StartupMap(props: StartupMapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = React.useState(false);

  React.useEffect(() => {
    if (shouldMount) return;
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldMount]);

  if (shouldMount) {
    return <LazyMapboxMap {...props} />;
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[480px] sm:h-[620px] rounded-2xl overflow-hidden border shadow-sm bg-muted/20 flex flex-col items-center justify-center text-center p-6"
    >
      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
        <MapPin className="h-6 w-6" />
      </div>
      <p className="text-sm font-semibold text-foreground">
        Interactive {props.cityName || "Ecosystem"} Map
      </p>
      <p className="text-xs text-muted-foreground mt-1 mb-4 max-w-sm">
        Scroll into view or click below to load interactive map markers ({props.companiesList?.length ?? 0} companies).
      </p>
      <button
        type="button"
        onClick={() => setShouldMount(true)}
        className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
      >
        Load Interactive Map
      </button>
    </div>
  );
}

export default StartupMap;

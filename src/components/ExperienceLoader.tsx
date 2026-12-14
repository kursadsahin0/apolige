"use client";

import dynamic from "next/dynamic";

/** WebGL yalnızca tarayıcıda çalışır: sahne SSR dışında, ayrı bir parça olarak yüklenir. */
export const ExperienceLoader = dynamic(() => import("./Experience"), { ssr: false });

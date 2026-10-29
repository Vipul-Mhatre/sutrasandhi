"use client";

import dynamic from "next/dynamic";

export const DynamicLineageGraph = dynamic(() => import("./LineageGraph"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] border border-[#E4E2DC] rounded-lg bg-[#FAF9F6] flex items-center justify-center text-xs font-mono text-[#5C5C66]">
      Loading Lineage Graph...
    </div>
  ),
});

export const DynamicPipelineGraph = dynamic(() => import("./PipelineGraph"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[460px] border border-[#E4E2DC] rounded-lg bg-[#FAF9F6] flex items-center justify-center text-xs font-mono text-[#5C5C66]">
      Loading Pipeline Graph...
    </div>
  ),
});


"use client";
import dynamic from "next/dynamic";
import type { ViewerLabels } from "./ModelViewer";

const Viewer = dynamic(() => import("./ModelViewer"), { ssr: false, loading: () => <div className="aspect-[16/10] animate-pulse border hairline bg-surface" /> });

/** Client wrapper so server pages can show the 3D viewer (three.js is only downloaded when it is used). */
export default function ModelViewerLazy(props: { src: string; labels: ViewerLabels; className?: string }) {
  return <Viewer {...props} />;
}

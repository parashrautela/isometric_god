import IsometricCanvas from '@/components/IsometricCanvas';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Isometric Canvas — Phase 1 Projection & Rendering',
  description: 'Isometric projection engine, pure vector SVG rendering, and HSL lighting model.',
};

export default function CanvasPage() {
  return (
    <div className="w-screen h-screen overflow-hidden">
      <IsometricCanvas initialScale={1.6} showGrid={true} />
    </div>
  );
}

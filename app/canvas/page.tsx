import IsometricCanvas from '@/components/IsometricCanvas';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Isometric God',
  description: 'AI-native isometric illustration canvas — place, style, and export editable isometric scenes.',
};

export default function CanvasPage() {
  return (
    <div className="w-screen h-screen overflow-hidden">
      <IsometricCanvas initialScale={1.6} showGrid={true} />
    </div>
  );
}

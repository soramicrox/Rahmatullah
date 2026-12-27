import {
  Box,
  Clock,
  Dices,
  Palette,
  QrCode,
  ScanBarcode,
  Shapes,
  Type,
  type LucideIcon,
} from 'lucide-react';

export type ExperimentId =
  | 'qrcode'
  | 'barcode'
  | 'color'
  | 'typography'
  | 'clock'
  | 'cube3d'
  | 'visuals'
  | 'toytools';

export interface ExperimentMeta {
  id: ExperimentId;
  number: string;
  title: string;
  shortTitle: string;
  category: string;
  description: string;
  icon: LucideIcon;
}

export const EXPERIMENTS: readonly ExperimentMeta[] = [
  {
    id: 'qrcode',
    number: '01',
    title: 'QR Code Generator',
    shortTitle: 'QR Code',
    category: 'Utility Generator',
    description: 'Create scannable QR codes with custom colors, size, and PNG/SVG export.',
    icon: QrCode,
  },
  {
    id: 'barcode',
    number: '02',
    title: 'Barcode Generator',
    shortTitle: 'Barcode',
    category: 'Utility Generator',
    description: 'Generate CODE128, EAN-13, and UPC-A barcodes with live validation.',
    icon: ScanBarcode,
  },
  {
    id: 'color',
    number: '03',
    title: 'Color Playground',
    shortTitle: 'Color',
    category: 'Surface & Contrast',
    description: 'Pick a surface color, test contrast, and copy its hex or RGB code.',
    icon: Palette,
  },
  {
    id: 'typography',
    number: '04',
    title: 'Typography Lab',
    shortTitle: 'Typography',
    category: 'Type Specimen',
    description: 'Adjust typeface, size, and weight to test hierarchy in real time.',
    icon: Type,
  },
  {
    id: 'clock',
    number: '05',
    title: 'Time & Clock Experiment',
    shortTitle: 'Time & Clock',
    category: 'Chronometry',
    description: 'Live digital timepiece with ticking seconds and format switching.',
    icon: Clock,
  },
  {
    id: 'cube3d',
    number: '06',
    title: '3D Interactive Lab',
    shortTitle: '3D Cube',
    category: 'CSS Spatial',
    description: 'Drag the cube with your mouse or finger to rotate it in 3D space.',
    icon: Box,
  },
  {
    id: 'visuals',
    number: '07',
    title: 'Interactive Visuals',
    shortTitle: 'Visuals',
    category: 'Pointer Kinetics',
    description: 'Move your cursor or touch inside the frame to guide the shapes.',
    icon: Shapes,
  },
  {
    id: 'toytools',
    number: '08',
    title: 'Toy Tools',
    shortTitle: 'Toy Tools',
    category: 'Micro Utility',
    description: 'Playful random idea & project name generator for quick sparks.',
    icon: Dices,
  },
] as const;

export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
}

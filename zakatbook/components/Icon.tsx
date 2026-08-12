/**
 * Inline stroke-style icons. Following the design system's guidance to use
 * Lucide-style icons rendered as SVG so they inherit currentColor and stay
 * light on the wire.
 */

import type { SVGProps } from "react";

type Props = Omit<SVGProps<SVGSVGElement>, "strokeWidth"> & {
  size?: number;
  strokeWidth?: number;
};

function svgProps({ size = 16, strokeWidth = 1.8, ...rest }: Props) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...rest,
  };
}

export function CalendarIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 10h18M8 2v4M16 2v4" />
    </svg>
  );
}

export function DownloadIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export function ShareIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  );
}

export function CheckIcon(p: Props) {
  return (
    <svg {...svgProps({ ...p, strokeWidth: 2.4 })}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function MessageIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export function SendIcon(p: Props) {
  return (
    <svg {...svgProps({ ...p, strokeWidth: 2 })}>
      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
    </svg>
  );
}

export function XIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function PlusIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function TrashIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export function ChevronRightIcon(p: Props) {
  return (
    <svg {...svgProps(p)}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

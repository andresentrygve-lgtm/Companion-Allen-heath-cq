import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/** QR-kode som SVG. Alltid mørk på lys bakgrunn – det skanner best, også i mørk modus. */
export function QrCode({ value, label, className }: { value: string; label: string; className?: string }) {
  const { n, path } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { n, path: d };
  }, [value]);
  const m = 3; // stille sone rundt koden
  return (
    <svg viewBox={`${-m} ${-m} ${n + 2 * m} ${n + 2 * m}`} className={className} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-m} y={-m} width={n + 2 * m} height={n + 2 * m} fill="#fff" rx={2} />
      <path d={path} fill="#1c140f" />
    </svg>
  );
}

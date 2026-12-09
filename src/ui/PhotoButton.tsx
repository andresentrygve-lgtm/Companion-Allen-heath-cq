import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { savePhoto, usePhotoUrl } from '@/lib/image';
import { cx } from './index';

/** Stor bildeflate: trykk for å ta bilde eller velge fra biblioteket. */
export function PhotoButton({
  photoId,
  onChange,
  label = 'Legg til bilde',
  className,
}: {
  photoId?: string;
  onChange: (id: string) => void;
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const url = usePhotoUrl(photoId);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        onClick={() => ref.current?.click()}
        aria-label={label}
        className={cx('glass relative grid aspect-square w-full place-items-center overflow-hidden rounded-[24px] text-ink-2', className)}
      >
        {url ? (
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-[0.9375rem]">
            <Camera className="size-8 text-accent" strokeWidth={1.8} />
            {busy ? 'Lagrer …' : label}
          </span>
        )}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setBusy(true);
          try {
            onChange(await savePhoto(f));
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}

export function Thumb({ photoId, className }: { photoId?: string; className?: string }) {
  const url = usePhotoUrl(photoId);
  if (!url) return null;
  return <img src={url} alt="" className={cx('object-cover', className)} />;
}

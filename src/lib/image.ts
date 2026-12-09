import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { create } from '@/db/repo';
import type { Photo } from '@/db/types';

/** Skalerer ned til maks 1600 px og lagrer som JPEG – et mobilbilde blir ca. 200–400 kB. */
export async function compressImage(file: File, maxSize = 1600, quality = 0.82): Promise<{ data: ArrayBuffer; type: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Kunne ikke lagre bildet'))), 'image/jpeg', quality));
    return { data: await blob.arrayBuffer(), type: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function savePhoto(file: File): Promise<string> {
  const { data, type } = await compressImage(file);
  const p = await create<Photo>(db.photos, { data, type });
  return p.id;
}

/** Objekt-URL for et lagret bilde (frigjøres automatisk). */
export function usePhotoUrl(id: string | undefined): string | undefined {
  const photo = useLiveQuery(() => (id ? db.photos.get(id) : undefined), [id]);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!photo || photo.deletedAt) return setUrl(undefined);
    const u = URL.createObjectURL(new Blob([photo.data], { type: photo.type }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);
  return url;
}

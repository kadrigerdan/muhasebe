'use client';

import { useEffect, useState, useTransition } from 'react';
import { adisyonKalemFiyatAction } from '@/actions/adisyonActions';

export default function FiyatInput({
  kalemId,
  mevcutFiyat,
  onGuncellendi,
  onHata,
  onDegisti,       // 🔽 YENİ
}) {
  const mevcut = Number(mevcutFiyat ?? 0);
  const [deger, setDeger] = useState(String(mevcut));
  const [pending, start] = useTransition();

  useEffect(() => {
    setDeger(String(mevcut));
  }, [mevcut]);

  function handleChange(e) {
    const val = e.target.value;
    setDeger(val);
    const sayi = Number(String(val).replace(',', '.'));
    onDegisti?.(kalemId, Number.isFinite(sayi) && sayi >= 0 ? sayi : null);
  }

  function kaydet() {
    if (pending) return;

    const fiyat = Number(String(deger).replace(',', '.'));
    if (!Number.isFinite(fiyat) || fiyat < 0) {
      onHata?.('Geçerli bir fiyat girin.');
      setDeger(String(mevcut));
      onDegisti?.(kalemId, null);
      return;
    }
    if (Math.abs(fiyat - mevcut) < 0.001) {
      onDegisti?.(kalemId, null);
      return;
    }

    start(async () => {
      const res = await adisyonKalemFiyatAction(kalemId, fiyat);
      if (res?.error) {
        onHata?.(res.error);
        setDeger(String(mevcut));
        onDegisti?.(kalemId, null);
      } else {
        onDegisti?.(kalemId, null);
        onGuncellendi?.();
      }
    });
  }

  return (
    <input
      type="number"
      min="0"
      step="0.01"
      value={deger}
      onChange={handleChange}
      onFocus={(e) => e.target.select()} // 🔽 odaklanınca tümünü seç
      onBlur={kaydet}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          kaydet();
        }
        if (e.key === 'Escape') {
          setDeger(String(mevcut));
          onDegisti?.(kalemId, null);
          e.currentTarget.blur();
        }
      }}
      disabled={pending}
      title="Birim fiyat. Değiştirip Enter'a basın."
      className="w-14 sm:w-20 md:w-24 border rounded px-1 py-0.5 sm:px-1.5 sm:py-1 text-[10px] sm:text-xs text-center bg-white disabled:opacity-50"
    />
  );
}
'use client';

import { useState, useTransition } from 'react';
import { adisyonKalemFiyatAction } from '@/actions/adisyonActions';

export default function FiyatInput({ kalemId, mevcutFiyat, onGuncellendi, onHata }) {
  const [deger, setDeger] = useState(String(mevcutFiyat ?? ''));
  const [pending, start] = useTransition();

  function kaydet() {
    const fiyat = Number(deger);
    if (!Number.isFinite(fiyat) || fiyat < 0) {
      onHata?.('Geçerli bir fiyat girin.');
      setDeger(String(mevcutFiyat ?? ''));
      return;
    }
    if (Math.abs(fiyat - Number(mevcutFiyat)) < 0.001) return; // değişmedi

    start(async () => {
      const res = await adisyonKalemFiyatAction(kalemId, fiyat);
      if (res?.error) {
        onHata?.(res.error);
        setDeger(String(mevcutFiyat ?? ''));
      } else {
        onGuncellendi?.();
      }
    });
  }

  return (
    <input
      type="number"
      min="0"
      step="10"
      value={deger}
      onChange={(e) => setDeger(e.target.value)}
      onBlur={kaydet}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); kaydet(); }
        if (e.key === 'Escape') {
          setDeger(String(mevcutFiyat ?? ''));
          e.currentTarget.blur();
        }
      }}
      disabled={pending}
      title="Birim fiyat (₺/kg veya ₺/adet). Değiştirip Enter'a basın."
      className="w-20 border rounded px-1 py-0.5 text-xs text-right bg-white disabled:opacity-50"
    />
  );
}
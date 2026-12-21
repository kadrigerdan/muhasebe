'use client';

import { useEffect, useState, useTransition } from 'react';
import {
  adisyonKalemAdetAction,
  adisyonKalemGramAction,
} from '@/actions/adisyonActions';

export default function MiktarInput({ kalemId, kalem, onGuncellendi, onHata, onDegisti }) {
  const gramajli = kalem.gram != null && Number(kalem.gram) > 0;
  const mevcutDeger = gramajli ? Number(kalem.gram) : Number(kalem.adet ?? 1);

  const [deger, setDeger] = useState(String(mevcutDeger));
  const [pending, start] = useTransition();

  useEffect(() => {
    setDeger(String(mevcutDeger));
  }, [mevcutDeger]);

  function handleChange(e) {
    const val = e.target.value;
    setDeger(val);
    // 🔽 Yazarken üst bileşene "şu an bu değer" bilgisini ver
    // Sayı geçerliyse sayı olarak, değilse null
    const sayi = Number(String(val).replace(',', '.'));
    onDegisti?.(kalemId, Number.isFinite(sayi) && sayi > 0 ? sayi : null);
  }

  function kaydet() {
    if (pending) return;

    const sayi = Number(String(deger).replace(',', '.'));
    if (!Number.isFinite(sayi) || sayi <= 0) {
      onHata?.('Geçerli bir miktar girin.');
      setDeger(String(mevcutDeger));
      onDegisti?.(kalemId, null);   // 🔽 taslağı temizle
      return;
    }
    if (Math.abs(sayi - mevcutDeger) < 0.001) {
      onDegisti?.(kalemId, null);   // değişmedi, taslak gerekmez
      return;
    }

    start(async () => {
      const res = gramajli
        ? await adisyonKalemGramAction(kalemId, sayi)
        : await adisyonKalemAdetAction(kalemId, sayi);

      if (res?.error) {
        onHata?.(res.error);
        setDeger(String(mevcutDeger));
        onDegisti?.(kalemId, null);
      } else {
        onDegisti?.(kalemId, null);   // kaydedildi, taslak temizlendi
        onGuncellendi?.();
      }
    });
  }

  return (
    <div className="flex flex-col items-center text-center gap-0 sm:gap-0.5">
      <input
        type="number"
        min={gramajli ? '10' : '1'}
        step={gramajli ? '10' : '1'}
        value={deger}
        onChange={handleChange}
        onFocus={(e) => e.target.select()}          // 🔽 odaklanınca tümünü seç
        onBlur={kaydet}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            kaydet();
          }
          if (e.key === 'Escape') {
            setDeger(String(mevcutDeger));
            onDegisti?.(kalemId, null);
            e.currentTarget.blur();
          }
        }}
        disabled={pending}
        title={gramajli ? 'Gram cinsinden (1000 = 1 kg)' : 'Adet'}
        className="w-12 sm:w-16 md:w-20 border rounded px-1 py-0.5 sm:px-1.5 sm:py-1 text-[10px] sm:text-xs text-center bg-white disabled:opacity-50"
      />
      <span className="text-[10px] text-gray-500">
        {gramajli ? 'gram' : 'adet'}
      </span>
    </div>
  );
}
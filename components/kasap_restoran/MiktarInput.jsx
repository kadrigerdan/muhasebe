'use client';

import { useEffect, useState, useTransition } from 'react';
import { adisyonKalemAdetAction, adisyonKalemGramAction, } from '@/actions/adisyonActions';

export default function MiktarInput({ kalemId, kalem, onGuncellendi, onHata }) {
  const gramajli = kalem.gram != null && Number(kalem.gram) > 0;
  const mevcutDeger = gramajli ? Number(kalem.gram) : Number(kalem.adet ?? 1);

  const [deger, setDeger] = useState(String(mevcutDeger));
  const [pending, start] = useTransition();

  // Dışarıdan (router.refresh sonrası) kalem güncellenirse input'u senkronla
  useEffect(() => {
    setDeger(String(mevcutDeger));
  }, [mevcutDeger]);

  function kaydet() {
    const sayi = Number(String(deger).replace(',', '.'));
    if (!Number.isFinite(sayi) || sayi <= 0) {
      onHata?.('Geçerli bir miktar girin.');
      setDeger(String(mevcutDeger));
      return;
    }
    if (Math.abs(sayi - mevcutDeger) < 0.001) return;   // değişmedi

    start(async () => {
      const res = gramajli
        ? await adisyonKalemGramAction(kalemId, sayi)
        : await adisyonKalemAdetAction(kalemId, sayi);

      if (res?.error) {
        onHata?.(res.error);
        setDeger(String(mevcutDeger));
      } else {
        onGuncellendi?.();
      }
    });
  }

  return (
    <div className="flex flex-col items-center gap-0.5">
      <input
        type="number"
        min={gramajli ? '10' : '1'}
        step={gramajli ? '10' : '1'}
        value={deger}
        onChange={(e) => setDeger(e.target.value)}
        onBlur={kaydet}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            kaydet();
          }
          if (e.key === 'Escape') {
            setDeger(String(mevcutDeger));
            e.currentTarget.blur();
          }
        }}
        disabled={pending}
        title={
          gramajli
            ? 'Gram cinsinden (500 = yarım kilo, 1000 = 1 kilo)'
            : 'Adet'
        }
        className="w-20 border rounded p-1.5 text-xs text-center bg-white disabled:opacity-50"
      />
      <span className="text-[10px] text-gray-500">
        {gramajli ? 'gram' : 'adet'}
      </span>
    </div>
  );
}
'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  adisyonKalemSilAction,
  adisyonKapatAction,
  mutfagaGonderAction,
  adisyonIptalAction,
  adisyonIndirimAction,
} from '@/actions/adisyonActions';
import { paraFormat } from '@/lib/format';
import FiyatInput from '@/components/FiyatInput';
import MiktarInput from '@/components/kasap_restoran/MiktarInput';

export default function SiparisListesi({ adisyon, kasaHesaplari }) {
  const router = useRouter();
  const [silPending, startSil] = useTransition();
  const [odemeAcik, setOdemeAcik] = useState(false);
  const [kasaId, setKasaId] = useState(kasaHesaplari[0]?.id ?? '');
  const [odemeYontemi, setOdemeYontemi] = useState('nakit');
  const [kapatPending, startKapat] = useTransition();
  const [hata, setHata] = useState(null);
  const [iptalPending, startIptal] = useTransition();
  const [gonderPending, startGonder] = useTransition();
  const [basari, setBasari] = useState(null);
  const [iptalAcik, setIptalAcik] = useState(false);
  const [sebep, setSebep] = useState('musteri_iptal');
  const [indirimPending, startIndirim] = useTransition();
  // 🔽 YENİ: yazarken girilen taslak değerler
  const [miktarTaslak, setMiktarTaslak] = useState({});   // { [kalemId]: 250 }
  const [fiyatTaslak, setFiyatTaslak] = useState({});     // { [kalemId]: 1500 }

  const [indirimInput, setIndirimInput] = useState(
    String(Number(adisyon.indirim ?? 0) || '')
  );

  const araToplam = adisyon.kalemler.reduce(
    (s, k) => s + canliTutar(k).tutar,
    0
  );
  const uygulananIndirim = Number(adisyon.indirim ?? 0);

  // 🔽 YENİ: input'a yazılan indirimi parse et
  const yazilanIndirim = Number(String(indirimInput).replace(',', '.'));
  const gecerliIndirim = Number.isFinite(yazilanIndirim) && yazilanIndirim >= 0
    ? yazilanIndirim
    : uygulananIndirim;

  // 🔽 GÜNCELLENDİ: canlı net toplam
  const netToplam = Math.max(0, Number((araToplam - gecerliIndirim).toFixed(2)));

  // 🔽 YENİ: taslak göstergesi için
  const indirimTaslakVar = Math.abs(gecerliIndirim - uygulananIndirim) > 0.01;
  function otomatikKasaSec(yontem) {
    const tipMap = {
      nakit: 'nakit',
      kredi_karti: 'pos',
      pos: 'pos',
      iban: 'banka',
    };
    const hedefTip = tipMap[yontem];
    const uygun = kasaHesaplari.find((k) => k.tip === hedefTip);
    if (uygun) setKasaId(uygun.id);
  }

  function kalemSil(kalemId) {
    startSil(async () => {
      const res = await adisyonKalemSilAction(kalemId, adisyon.id);
      if (res?.error) setHata(res.error);
      else router.refresh();
    });
  }

  function indirimKaydet() {
    const yeni = Number(indirimInput) || 0;
    if (Math.abs(yeni - uygulananIndirim) < 0.01) return;

    setHata(null);
    startIndirim(async () => {
      const res = await adisyonIndirimAction(adisyon.id, yeni);
      if (res?.error) {
        setHata(res.error);
        setIndirimInput(String(uygulananIndirim));
      } else {
        router.refresh();
      }
    });
  }


  function odemeAl() {
    setHata(null);
    startKapat(async () => {
      const formData = new FormData();
      formData.set('adisyon_id', adisyon.id);
      formData.set('kasa_id', kasaId);
      formData.set('odeme_yontemi', odemeYontemi);

      const res = await adisyonKapatAction(null, formData);
      if (res?.error) {
        setHata(res.error);
        setOdemeAcik(false);
      } else {
        router.push('/kasap_restoran');
        router.refresh();
      }
    });
  }

  function masaİptal() {
    setIptalAcik(true);
  }

  function iptalOnayla() {
    setHata(null);
    startIptal(async () => {
      const res = await adisyonIptalAction(adisyon.id, sebep);
      if (res?.error) {
        setHata(res.error);
        setIptalAcik(false);
      } else {
        if (res.fire_adet > 0) {
          alert(`İptal edildi. ${res.fire_adet} kalem fire kaydedildi.`);
        }
        router.push('/kasap_restoran');
        router.refresh();
      }
    });
  }

  function mutfagaGonder() {
    setHata(null);
    setBasari(null);
    startGonder(async () => {
      const res = await mutfagaGonderAction(adisyon.id);
      if (res?.error) setHata(res.error);
      else {
        setBasari(`✓ ${res.gonderilen} ürün mutfağa gönderildi`);
        router.refresh();
      }
    });
  }

  function miktarDegisti(kalemId, yeni) {
    setMiktarTaslak((prev) => {
      const n = { ...prev };
      if (yeni === null || yeni === undefined) delete n[kalemId];
      else n[kalemId] = yeni;
      return n;
    });
  }

  function fiyatDegisti(kalemId, yeni) {
    setFiyatTaslak((prev) => {
      const n = { ...prev };
      if (yeni === null || yeni === undefined) delete n[kalemId];
      else n[kalemId] = yeni;
      return n;
    });
  }

  const bekleyenKalemler = adisyon.kalemler.filter(
    (k) => k.mutfak_durum === 'secildi'
  );
  const bekleyenKalemSayi = bekleyenKalemler.length;
  const bekleyenAdet = bekleyenKalemler.reduce(
    (s, k) => s + Number(k.adet),
    0
  );

  // k: kalem nesnesi
  function canliTutar(k) {
    const gramajli = k.gram != null && Number(k.gram) > 0;

    // Miktar: taslakta varsa o, yoksa kalemdeki
    const miktarTaslakVar = miktarTaslak[k.id] !== undefined;
    const miktar = miktarTaslakVar ? miktarTaslak[k.id] : Number(gramajli ? k.gram : k.adet);

    // Fiyat: taslakta varsa o, yoksa kalemdeki
    const fiyatTaslakVar = fiyatTaslak[k.id] !== undefined;
    const fiyat = fiyatTaslakVar ? fiyatTaslak[k.id] : Number(k.birim_fiyat);

    // Tutar hesabı
    const tutar = gramajli
      ? (miktar / 1000) * fiyat
      : miktar * fiyat;

    return {
      tutar: Number(tutar.toFixed(2)),
      miktar,
      fiyat,
      taslakVar: miktarTaslakVar || fiyatTaslakVar,
    };
  }

  useEffect(() => {
    // adisyon toplamı değişince (kalem ekle/sil, refresh) taslaklar sıfırlansın
    setMiktarTaslak({});
    setFiyatTaslak({});
  }, [adisyon.id, adisyon.toplam]);

  return (
    <div className="space-y-3 mx-2 font-bold">
      {/* Masa İptal Butonu */}
      <div className="flex justify-center">
        <button
          onClick={masaİptal}
          disabled={iptalPending}
          className="text-red-600 hover:bg-red-50 px-3 py-1 rounded text-sm font-medium disabled:opacity-50"
        >
          {iptalPending ? 'İptal ediliyor...' : '🗑️ Masayı İptal Et'}
        </button>
      </div>

      {iptalAcik && (
        <div className="border-2 border-red-400 rounded-lg p-3 bg-red-50 space-y-2">
          <div className="text-sm font-medium text-red-800">
            ⚠️ Masa iptal edilecek. Neden?
          </div>
          <select
            value={sebep}
            onChange={(e) => setSebep(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm"
          >
            <option value="musteri_iptal">Müşteri vazgeçti</option>
            <option value="musteri_bekledi">Müşteri çok bekledi</option>
            <option value="siparis_hatasi">Sipariş yanlış girildi</option>
            <option value="malzeme_bitti">Malzeme bitti</option>
            <option value="diger">Diğer</option>
          </select>
          <div className="flex gap-2">
            <button
              onClick={iptalOnayla}
              disabled={iptalPending}
              className="flex-1 bg-red-600 text-white py-2 rounded font-medium hover:bg-red-700 disabled:opacity-50 text-sm"
            >
              {iptalPending ? 'İptal ediliyor...' : '🗑️ İptal Et'}
            </button>
            <button
              onClick={() => setIptalAcik(false)}
              disabled={iptalPending}
              className="flex-1 bg-gray-300 py-2 rounded hover:bg-gray-400 text-sm"
            >
              Vazgeç
            </button>
          </div>
        </div>
      )}

      <h3 className="font-semibold">Siparişler</h3>

      {hata && (
        <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{hata}</div>
      )}

      <div className="border rounded-lg bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm ">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-1 text-[10px] sm:text-xs text-center">Ürün</th>
                <th className="p-1 text-[10px] sm:text-xs text-center">Birim Fiyat</th>
                <th className="p-1 text-[10px] sm:text-xs text-center">Miktar</th>
                <th className="p-1 text-[10px] sm:text-xs text-center">Tutar</th>
                <th className="w-8 sm:w-12"></th>
              </tr>
            </thead>
            <tbody>
              {adisyon.kalemler.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-2 text-center text-gray-500">
                    Henüz sipariş yok.
                  </td>
                </tr>
              )}

              {adisyon.kalemler.map((k) => {
                const gramajli = k.gram != null && Number(k.gram) > 0;

                return (
                  <tr key={String(k.id)} className="border-t">
                    <td className="p-1 sm:p-2">
                      {k.urun_adi}
                      {canliTutar(k).taslakVar && (
                        <span className="ml-1 text-xs text-blue-600">✎ kaydedilmedi</span>
                      )}
                      {k.mutfak_durum === 'secildi' && (
                        <span className="ml-1 text-xs text-orange-600">🔔 bekliyor</span>
                      )}
                      {k.mutfak_durum === 'bekliyor' && (
                        <span className="ml-1 text-xs text-blue-600">🍳 mutfakta</span>
                      )}
                      {k.mutfak_durum === 'hazir' && (
                        <span className="ml-1 text-xs text-green-600">✓ hazır</span>
                      )}
                      {k.mutfak_durum === 'servis' && (
                        <span className="ml-1 text-xs text-gray-500">✓ servis edildi</span>
                      )}
                    </td>




                    {/* Birim Fiyat — FiyatInput */}
                    <td className="p-0.5 sm:p-1 text-center">
                      <FiyatInput
                        kalemId={k.id}
                        mevcutFiyat={k.birim_fiyat}
                        onGuncellendi={() => router.refresh()}
                        onHata={(msg) => setHata(msg)}
                        onDegisti={fiyatDegisti}           // 🔽 YENİ
                      />
                      <div className="text-[10px] text-center text-gray-500 mt-0.5">
                        {gramajli ? '₺/kg' : '₺/adet'}
                      </div>
                    </td>



                    {/* Miktar — kg veya adet (yazılabilir input) */}
                    <td className="p-0.5 sm:p-1 text-center">
                      <MiktarInput
                        kalemId={k.id}
                        kalem={k}
                        onGuncellendi={() => router.refresh()}
                        onHata={(msg) => setHata(msg)}
                        onDegisti={miktarDegisti}          // 🔽 YENİ
                      />
                    </td>





                    {/* Tutar */}
                    <td className="p-0.5 sm:p-1 text-center">
                      {(() => {
                        const { tutar, taslakVar } = canliTutar(k);
                        return (
                          <span className={taslakVar ? 'text-blue-600 font-bold' : ''}>
                            {paraFormat(tutar)} ₺
                          </span>
                        );
                      })()}
                    </td>

                    <td className="p-1 sm:p-2 text-center">
                      <button
                        onClick={() => kalemSil(k.id)}
                        disabled={silPending}
                        className="text-red-600 hover:underline text-[10px] sm:text-xs disabled:opacity-50"
                      >
                        Sil
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-gray-50 border-t-2">

              {/* Ara Toplam */}
              <tr>
                <td colSpan={3} className="p-1 sm:p-2 text-right text-[15px] sm:text-sm text-gray-600">
                  Ara Toplam:
                </td>
                <td className="p-1 text-center font-medium">
                  {paraFormat(araToplam)} ₺
                </td>
                <td></td>
              </tr>

              {/* İndirim */}
              <tr>
                <td colSpan={3} className="p-1 sm:p-2 text-right text-[11px] sm:text-sm text-gray-600">
                  İndirim:
                  {indirimTaslakVar && (
                    <span className="ml-2 text-xs text-blue-600">✎ kaydedilmedi</span>
                  )}
                </td>

                <td className="p-1 sm:p-2 text-right">
                  <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0"
                      disabled={indirimPending || adisyon.kalemler.length === 0}
                      value={indirimInput}
                      onChange={(e) => setIndirimInput(e.target.value)}
                      onFocus={(e) => e.target.select()}
                      onBlur={indirimKaydet}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          indirimKaydet();
                        }
                        if (e.key === 'Escape') {
                          setIndirimInput(String(uygulananIndirim));
                        }
                      }}
                      className={`w-16 sm:w-20 md:w-24 border rounded p-0.5 sm:p-1 text-xs sm:text-sm text-center bg-amber-50/40 ...`}
                      title="İndirim tutarı (₺). Değiştirince Enter'a basın veya dışarı tıklayın."
                    />
                    <span className="text-sm md:text-md text-gray-500 px-0.5">₺</span>
                  </div>
                </td>
                <td></td>
              </tr>

              {/* Net Toplam */}
              <tr className="border-t">
                <td colSpan={3} className="p-1 sm:p-3 text-right font-bold text-sm sm:text-base">
                  TOPLAM:
                </td>
                <td className="p-1 sm:p-3 text-right font-bold text-base sm:text-lg text-green-700">
                  {paraFormat(netToplam)} ₺
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {basari && (
        <div className="bg-green-100 text-green-700 p-2 rounded text-sm">
          {basari}
        </div>
      )}

      {bekleyenKalemSayi > 0 && (
        <div className="border-2 border-orange-400 rounded-lg p-2 bg-orange-50 space-y-2">
          <div className="text-sm text-orange-700 font-medium">
            🔔 {bekleyenKalemSayi} kalem ({bekleyenAdet} adet) mutfağa gönderilmeyi bekliyor
          </div>
          <button
            onClick={mutfagaGonder}
            disabled={gonderPending}
            className="w-full bg-orange-600 text-white py-3 rounded-lg font-bold hover:bg-orange-700 disabled:opacity-50"
          >
            {gonderPending
              ? 'Gönderiliyor...'
              : `🍳 Mutfağa Gönder (${bekleyenAdet} adet)`}
          </button>
        </div>
      )}

      {adisyon.kalemler.length > 0 && !odemeAcik && (
        <button
          onClick={() => setOdemeAcik(true)}
          className="w-full bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700"
        >
          💰 Ödeme Al ({paraFormat(netToplam)} ₺)
        </button>
      )}

      {odemeAcik && (
        <div className="border-2 border-green-500 rounded-lg p-2 bg-green-50 space-y-3">
          <h4 className="font-bold text-green-800">Ödeme Bilgileri</h4>

          <div>
            <label className="block text-sm font-medium mb-1">Ödeme Yöntemi</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { v: 'nakit', l: '💵 Nakit' },
                { v: 'kredi_karti', l: '💳 Kredi Kartı' },
                { v: 'pos', l: '📟 POS' },
                { v: 'iban', l: '🏦 IBAN' },
              ].map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => {
                    setOdemeYontemi(o.v);
                    otomatikKasaSec(o.v);
                  }}
                  className={`border-2 rounded-lg py-2 font-medium transition ${odemeYontemi === o.v
                    ? 'bg-green-600 text-white border-green-700'
                    : 'bg-white border-gray-300 hover:border-green-400'
                    }`}
                >
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Kasa</label>
            <select
              value={kasaId}
              onChange={(e) => setKasaId(e.target.value)}
              className="w-full border rounded px-3 py-2"
            >
              <option value="">-- Kasa Seç --</option>
              {kasaHesaplari.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.ad} ({k.tip}) — {paraFormat(k.bakiye)} ₺
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              onClick={odemeAl}
              disabled={kapatPending || !kasaId}
              className="flex-1 bg-green-600 text-white py-3 rounded font-bold hover:bg-green-700 disabled:opacity-50"
            >
              {kapatPending ? 'Kaydediliyor...' : '✓ Ödemeyi Tamamla'}
            </button>
            <button
              onClick={() => setOdemeAcik(false)}
              disabled={kapatPending}
              className="bg-gray-300 px-4 py-3 rounded hover:bg-gray-400"
            >
              İptal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
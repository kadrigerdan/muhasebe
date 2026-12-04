// Türk Lirası formatı: 1.234.567,89
export function paraFormat(deger) {
    const sayi = Number(deger);
    if (Number.isNaN(sayi)) return '0,00';
    return sayi.toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

// Sayı formatı (adet, miktar için — ondalıksız)
export function sayiFormat(deger) {
    const sayi = Number(deger);
    if (Number.isNaN(sayi)) return '0';
    return sayi.toLocaleString('tr-TR');
}

/* Ham değeri(number veya string) "1.234,56" biçiminde döner.
 * Boş / geçersizse "" döner.
 */
export function paraGoster(deger) {
    if (deger === '' || deger == null) return '';
    const sayi = Number(deger);
    if (!Number.isFinite(sayi)) return '';
    return sayi.toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

/**
 * Kullanıcının yazdığı metni sayıya çevirir.
 * "1.234,56" / "1234,56" / "1234.56" / "1 234,56" → 1234.56
 * Geçersizse "" döner.
 */
export function paraCoz(metin) {
    if (metin == null) return '';
    let s = String(metin).trim().replace(/\s/g, '');
    if (!s) return '';

    // Hem nokta hem virgül varsa: nokta binlik, virgül ondalık
    if (s.includes(',') && s.includes('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
    } else if (s.includes(',')) {
        // Sadece virgül: ondalık
        s = s.replace(',', '.');
    }
    // Sadece nokta: ondalık kabul et (1234.56)
    // Sadece rakam: aynen

    const n = Number(s);
    return Number.isFinite(n) ? n : '';
}

/**
 * Input'a yazılacak metni temizler: sadece rakam, nokta, virgül.
 */
export function paraInputTemizle(metin) {
    if (metin == null) return '';
    return String(metin).replace(/[^\d.,]/g, '');
}

{/* <div>
    <label className="block text-sm font-medium mb-1">Tutar *</label>
    <ParaInput
        name="tutar"
        defaultValue={kalan}
        placeholder="0,00"
        className="w-full border rounded px-3 py-2"
    />
    <div className="text-xs text-gray-500 mt-1">
        Kalan: {paraFormat(kalan)} ₺
    </div>
</div> */}


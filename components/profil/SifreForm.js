'use client';

import { useActionState, useEffect, useState } from 'react';
import { sifreDegistirAction } from '@/actions/profilActions';

function SifreInput({ name, label, autoComplete, value, onChange, show, onToggle }) {
  return (
    <div>
      <label className="block font-medium mb-1">{label} *</label>
      <div className="flex gap-1">
        <input
          type={show ? 'text' : 'password'}
          name={name}
          required
          minLength={6}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          className="w-full border rounded px-3 py-2"
        />
        <button
          type="button"
          onClick={onToggle}
          className="shrink-0 border rounded px-2 text-xs bg-gray-50 hover:bg-gray-100"
          tabIndex={-1}
        >
          {show ? 'Gizle' : 'Göster'}
        </button>
      </div>
    </div>
  );
}

export default function SifreForm() {
  const [state, formAction, pending] = useActionState(sifreDegistirAction, null);
  const [basari, setBasari] = useState(false);

  const [mevcut, setMevcut] = useState('');
  const [yeni, setYeni] = useState('');
  const [tekrar, setTekrar] = useState('');

  const [gosterMevcut, setGosterMevcut] = useState(false);
  const [gosterYeni, setGosterYeni] = useState(false);
  const [gosterTekrar, setGosterTekrar] = useState(false);

  const eslesmiyor = yeni && tekrar && yeni !== tekrar;

  useEffect(() => {
    if (!state?.ok) return;
    setBasari(true);
    setMevcut('');
    setYeni('');
    setTekrar('');
    const t = setTimeout(() => setBasari(false), 4000);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="bg-red-100 text-red-700 p-3 rounded text-sm">
          {state.error}
        </div>
      )}
      {basari && (
        <div className="bg-green-100 text-green-700 p-3 rounded text-sm">
          ✓ Şifreniz güncellendi
        </div>
      )}

      <SifreInput
        name="mevcut_sifre"
        label="Mevcut Şifre"
        autoComplete="current-password"
        value={mevcut}
        onChange={(e) => setMevcut(e.target.value)}
        show={gosterMevcut}
        onToggle={() => setGosterMevcut((v) => !v)}
      />

      <SifreInput
        name="yeni_sifre"
        label="Yeni Şifre"
        autoComplete="new-password"
        value={yeni}
        onChange={(e) => setYeni(e.target.value)}
        show={gosterYeni}
        onToggle={() => setGosterYeni((v) => !v)}
      />
      <div className="text-xs text-gray-500 -mt-2">En az 6 karakter</div>

      <SifreInput
        name="yeni_sifre_tekrar"
        label="Yeni Şifre (Tekrar)"
        autoComplete="new-password"
        value={tekrar}
        onChange={(e) => setTekrar(e.target.value)}
        show={gosterTekrar}
        onToggle={() => setGosterTekrar((v) => !v)}
      />
      {eslesmiyor && (
        <div className="text-xs text-red-600 -mt-2">⚠️ Yeni şifreler eşleşmiyor</div>
      )}

      <button
        type="submit"
        disabled={pending || eslesmiyor}
        className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 disabled:opacity-50 font-bold"
      >
        {pending ? 'Kaydediliyor...' : '🔒 Şifreyi Değiştir'}
      </button>
    </form>
  );
}
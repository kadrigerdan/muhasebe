'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  kullaniciEkleAction, kullaniciGuncelleAction,
} from '@/actions/kullaniciActions';

const ROL_ETIKET = {
  admin: 'Admin (tam yetki)',
  kasiyer: 'Kasiyer',
  garson: 'Garson',
  depo: 'Depo',
  muhasebe: 'Muhasebe',
};

export default function KullaniciForm({ initial, roller = [], onSuccess }) {
  const router = useRouter();
  const action = initial ? kullaniciGuncelleAction.bind(null, initial.id) : kullaniciEkleAction;
  const [state, formAction, pending] = useActionState(action, null);

  const [sifreGoster, setSifreGoster] = useState(false);

  useEffect(() => {
    if (state?.ok) {
      if (onSuccess) onSuccess();
      else router.push('/kullanicilar');
    }
  }, [state, onSuccess, router]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{state.error}</div>
      )}

      <div>
        <label className="block font-medium mb-1">Ad Soyad *</label>
        <input
          type="text" name="ad_soyad" required maxLength={120}
          defaultValue={initial?.ad_soyad ?? ''}
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block font-medium mb-1">E-posta *</label>
        <input
          type="email" name="email" required maxLength={180}
          defaultValue={initial?.email ?? ''}
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block font-medium mb-1">
          {initial ? 'Yeni Şifre (boş bırakılırsa değişmez)' : 'Şifre *'}
        </label>
        <div className="flex gap-1">
          <input
            type={sifreGoster ? 'text' : 'password'}
            name="sifre"
            required={!initial}
            minLength={initial ? undefined : 6}
            autoComplete="new-password"
            placeholder={initial ? '••••••••' : 'En az 6 karakter'}
            className="w-full border rounded px-3 py-2"
          />
          <button
            type="button"
            onClick={() => setSifreGoster((v) => !v)}
            className="shrink-0 border rounded px-2 text-xs bg-gray-50 hover:bg-gray-100"
            tabIndex={-1}
          >
            {sifreGoster ? 'Gizle' : 'Göster'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1">Rol *</label>
          <select
            name="rol" required
            defaultValue={initial?.rol ?? 'kasiyer'}
            className="w-full border rounded px-3 py-2"
          >
            {roller.map((r) => (
              <option key={r} value={r}>{ROL_ETIKET[r] ?? r}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <label className="flex items-center gap-2">
            <input
              type="checkbox" name="durum" value="1"
              defaultChecked={initial ? initial.durum === 1 : true}
            />
            <span className="text-sm">Aktif</span>
          </label>
        </div>
      </div>

      {initial?.created_at && (
        <div className="text-xs text-gray-500">
          Oluşturma: {new Date(initial.created_at).toLocaleString('tr-TR')}
        </div>
      )}

      <button
        type="submit" disabled={pending}
        className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
      >
        {pending ? 'Kaydediliyor...' : initial ? 'Güncelle' : 'Kaydet'}
      </button>
    </form>
  );
}
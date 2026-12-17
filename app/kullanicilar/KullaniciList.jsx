import Link from 'next/link';
import KullaniciSilButton from './KullaniciSilButton';

const ROL_RENK = {
  admin: 'bg-purple-100 text-purple-700',
  kasiyer: 'bg-blue-100 text-blue-700',
  garson: 'bg-emerald-100 text-emerald-700',
  depo: 'bg-amber-100 text-amber-700',
  muhasebe: 'bg-gray-100 text-gray-700',
};

export default function KullaniciList({ kullanicilar }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse border text-sm">
        <thead className="bg-gray-100 text-center">
          <tr>
            <th className="border py-2">#</th>
            <th className="border py-2 text-left">Ad Soyad</th>
            <th className="border py-2 text-left">E-posta</th>
            <th className="border py-2">Rol</th>
            <th className="border py-2">Durum</th>
            <th className="border py-2">Kayıt</th>
            <th className="border py-2">İşlem</th>
          </tr>
        </thead>
        <tbody>
          {kullanicilar.length === 0 && (
            <tr>
              <td colSpan={7} className="border p-4 text-center text-gray-500">
                Kullanıcı yok.
              </td>
            </tr>
          )}

          {kullanicilar.map((k) => (
            <tr key={String(k.id)} className={k.durum === 0 ? 'bg-gray-50 opacity-75' : ''}>
              <td className="border p-2 text-center">
                <Link href={`/kullanicilar/${k.id}`} className="text-blue-600 hover:underline">
                  {k.id}
                </Link>
              </td>
              <td className="border p-2 font-medium">{k.ad_soyad}</td>
              <td className="border p-2 text-xs text-gray-700">{k.email}</td>
              <td className="border p-2 text-center">
                <span className={`text-xs px-2 py-0.5 rounded ${ROL_RENK[k.rol] ?? 'bg-gray-100 text-gray-700'}`}>
                  {k.rol}
                </span>
              </td>
              <td className="border p-2 text-center">
                {k.durum === 1 ? (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Aktif</span>
                ) : (
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">Pasif</span>
                )}
              </td>
              <td className="border p-2 text-xs text-gray-500 text-center">
                {k.created_at ? new Date(k.created_at).toLocaleDateString('tr-TR') : '—'}
              </td>
              <td className="border p-2 space-x-2 text-center">
                <Link href={`/kullanicilar/${k.id}`} className="text-blue-600 hover:underline">
                  Düzenle
                </Link>
                <KullaniciSilButton id={Number(k.id)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
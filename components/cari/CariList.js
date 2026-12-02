
import Link from 'next/link';
import { paraFormat } from '@/lib/format';

export default function CariList({ cariler, rol }) {
  const admin = rol === 'admin';

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse border text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="border p-2 text-center hidden sm:table-cell">ID</th>
            <th className="border p-2 text-left">Ünvan</th>
            <th className="border p-2 text-center hidden sm:table-cell">Tip</th>
            <th className="border p-2 text-left">Telefon</th>
            <th className="border p-2 text-left">Adres</th>
            <th className="border p-2 text-right">Borç</th>
            <th className="border p-2 text-right">Alacak</th>
            <th className="border p-2 text-center hidden sm:table-cell">Net Bakiye</th>
            <th className="border p-2 text-left">İşlem</th>
          </tr>
        </thead>

        <tbody>
          {cariler.length === 0 && (
            <tr>
              <td colSpan={9} className="border p-4 text-center text-gray-500">
                Cari yok.
              </td>
            </tr>
          )}

          {cariler.map((c) => {
            const bakiye = Number(c.bakiye);

            return (
              <tr key={String(c.id)}>
                <td className="hidden sm:table-cell border p-2 text-center text-gray-500">
                  {c.id}
                </td>

                <td className="border p-2">{c.unvan}</td>

                <td className="border p-2 text-center hidden sm:table-cell">
                  {c.tip === 'tedarikci' && 'Tedarikçi'}
                  {c.tip === 'musteri' && 'Müşteri'}
                  {c.tip === 'her_ikisi' && 'Her İkisi'}
                </td>

                <td className="border p-2">{c.telefon ?? '-'}</td>
                <td className="border p-2">{c.adres ?? '-'}</td>

                <td className="border p-2 text-right">
                  {paraFormat(c.toplam_borc)} ₺
                </td>

                <td className="border p-2 text-right">
                  {paraFormat(c.toplam_alacak)} ₺
                </td>

                <td className={`border p-2 hidden sm:table-cell text-center font-medium ${bakiye >= 0 ? 'text-green-700' : 'text-red-700'
                  }`}>
                  {paraFormat(bakiye)} ₺
                </td>

                <td className="border p-2">
                  <div className="flex flex-wrap gap-2">

                    {admin && (
                      <Link
                        href={`/cariler/${c.id}`}
                        className="text-blue-600 hover:underline"
                      >
                        Düzenle
                      </Link>
                    )}

                    <Link
                      href={`/cariler/${c.id}/ekstre`}
                      className="text-purple-600 hover:underline"
                    >
                      Ekstre
                    </Link>

                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export const personelIzinliSayfalar = [
  '/cariler',
  '/kasap_restoran',
  '/mutfak',
];

export function sayfaYetkisiVarMi(rol, pathname) {
  if (rol === 'admin') return true;

  if (rol === 'personel') {
    return personelIzinliSayfalar.some(
      (sayfa) =>
        pathname === sayfa ||
        pathname.startsWith(sayfa + '/')
    );
  }

  return false;
}
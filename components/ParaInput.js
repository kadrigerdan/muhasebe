'use client';

import { useState } from 'react';
import { paraGoster, paraCoz, paraInputTemizle } from '@/lib/format';

export default function ParaInput({
  name,
  defaultValue = '',
  placeholder = '0,00',
  disabled = false,
  className = '',
  autoFocus = false,
}) {
  const [raw, setRaw] = useState(
    defaultValue !== '' && defaultValue != null ? String(defaultValue) : ''
  );
  const [focused, setFocused] = useState(false);

  const gosterilecek = focused ? raw : paraGoster(raw);
  const temiz = paraCoz(raw);
  const hiddenValue = temiz === '' ? '' : String(temiz);

  return (
    <>
      <input
        type="text"
        inputMode="decimal"
        value={gosterilecek}
        onChange={(e) => setRaw(paraInputTemizle(e.target.value))}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          const n = paraCoz(raw);
          setRaw(n === '' ? '' : String(n));
        }}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        autoFocus={autoFocus}
        className={className}
      />
      <input type="hidden" name={name} value={hiddenValue} />
    </>
  );
}
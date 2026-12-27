# PhoneInput

- **id:** `common-phone-input`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/common/location/PhoneInput.tsx`
- **status:** stable
- **since:** 2026-12

Phone number with its country in front: flag button, searchable country list with calling codes, one field that keeps the whole international number. National numbers get the country code on leaving the field; a number typed with + moves the flag. `country` sets where an empty field starts, for example from the server's GeoIP.

## Variants

### Default

```tsx
<PhoneInput label="Phone" value={phone} onChange={setPhone} country="TR" />
```

### With hint & error

```tsx
<PhoneInput label="Mobile" country="DE" hint="For delivery questions only." />
<PhoneInput label="Mobile" value="+90 532" error="This number is too short." required />
<PhoneInput label="Mobile" value="+44 7400 123456" disabled />
```

### Country names in another language

```tsx
<PhoneInput label="Telefon" country="TR" locale="tr"
  messages={{ country: 'Ülke', search: 'Ara…', noResults: 'Sonuç yok.' }} />
```

## Full source

```tsx
const [phone, setPhone] = useState('');

<PhoneInput label="Phone" value={phone} onChange={setPhone} country={visitorCountry} />
```

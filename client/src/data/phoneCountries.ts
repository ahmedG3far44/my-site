export interface PhoneCountryOption {
  iso: string;
  name: string;
  dialCode: string;
  placeholder: string;
  exampleHint: string;
}

export const PHONE_COUNTRIES: PhoneCountryOption[] = [
  {
    iso: 'EG',
    name: 'Egypt',
    dialCode: '+20',
    placeholder: '10 1234 5678',
    exampleHint: 'Write without leading 0, e.g. 10 1234 5678',
  },
  {
    iso: 'SA',
    name: 'Saudi Arabia',
    dialCode: '+966',
    placeholder: '50 123 4567',
    exampleHint: 'Write without leading 0, e.g. 50 123 4567',
  },
  {
    iso: 'AE',
    name: 'United Arab Emirates',
    dialCode: '+971',
    placeholder: '50 123 4567',
    exampleHint: 'Write without leading 0, e.g. 50 123 4567',
  },
  {
    iso: 'QA',
    name: 'Qatar',
    dialCode: '+974',
    placeholder: '5512 3456',
    exampleHint: '8 digits, e.g. 5512 3456',
  },
  {
    iso: 'KW',
    name: 'Kuwait',
    dialCode: '+965',
    placeholder: '5012 3456',
    exampleHint: '8 digits, e.g. 5012 3456',
  },
  {
    iso: 'BH',
    name: 'Bahrain',
    dialCode: '+973',
    placeholder: '3612 3456',
    exampleHint: '8 digits, e.g. 3612 3456',
  },
  {
    iso: 'OM',
    name: 'Oman',
    dialCode: '+968',
    placeholder: '9123 4567',
    exampleHint: '8 digits, e.g. 9123 4567',
  },
  {
    iso: 'JO',
    name: 'Jordan',
    dialCode: '+962',
    placeholder: '79 123 4567',
    exampleHint: 'Write without leading 0, e.g. 79 123 4567',
  },
  {
    iso: 'LB',
    name: 'Lebanon',
    dialCode: '+961',
    placeholder: '71 123 456',
    exampleHint: 'e.g. 71 123 456',
  },
  {
    iso: 'MA',
    name: 'Morocco',
    dialCode: '+212',
    placeholder: '6 12 34 56 78',
    exampleHint: 'Write without leading 0, e.g. 6 12 34 56 78',
  },
  {
    iso: 'TN',
    name: 'Tunisia',
    dialCode: '+216',
    placeholder: '20 123 456',
    exampleHint: '8 digits, e.g. 20 123 456',
  },
  {
    iso: 'IQ',
    name: 'Iraq',
    dialCode: '+964',
    placeholder: '770 123 4567',
    exampleHint: 'Write without leading 0, e.g. 770 123 4567',
  },
  {
    iso: 'US',
    name: 'United States',
    dialCode: '+1',
    placeholder: '555 123 4567',
    exampleHint: '10 digits, e.g. 555 123 4567',
  },
  {
    iso: 'CA',
    name: 'Canada',
    dialCode: '+1',
    placeholder: '416 555 0199',
    exampleHint: '10 digits, e.g. 416 555 0199',
  },
  {
    iso: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    placeholder: '7700 900123',
    exampleHint: 'Write without leading 0, e.g. 7700 900123',
  },
  {
    iso: 'DE',
    name: 'Germany',
    dialCode: '+49',
    placeholder: '151 2345 6789',
    exampleHint: 'Write without leading 0, e.g. 151 2345 6789',
  },
  {
    iso: 'FR',
    name: 'France',
    dialCode: '+33',
    placeholder: '6 12 34 56 78',
    exampleHint: 'Write without leading 0, e.g. 6 12 34 56 78',
  },
  {
    iso: 'NL',
    name: 'Netherlands',
    dialCode: '+31',
    placeholder: '6 1234 5678',
    exampleHint: 'Write without leading 0, e.g. 6 1234 5678',
  },
  {
    iso: 'ES',
    name: 'Spain',
    dialCode: '+34',
    placeholder: '612 34 56 78',
    exampleHint: '9 digits, e.g. 612 34 56 78',
  },
  {
    iso: 'IT',
    name: 'Italy',
    dialCode: '+39',
    placeholder: '312 345 6789',
    exampleHint: '10 digits, e.g. 312 345 6789',
  },
  {
    iso: 'TR',
    name: 'Turkey',
    dialCode: '+90',
    placeholder: '532 123 4567',
    exampleHint: '10 digits, e.g. 532 123 4567',
  },
  {
    iso: 'IN',
    name: 'India',
    dialCode: '+91',
    placeholder: '98765 43210',
    exampleHint: '10 digits, e.g. 98765 43210',
  },
  {
    iso: 'PK',
    name: 'Pakistan',
    dialCode: '+92',
    placeholder: '300 1234567',
    exampleHint: 'Write without leading 0, e.g. 300 1234567',
  },
  {
    iso: 'AU',
    name: 'Australia',
    dialCode: '+61',
    placeholder: '412 345 678',
    exampleHint: 'Write without leading 0, e.g. 412 345 678',
  },
  {
    iso: 'SG',
    name: 'Singapore',
    dialCode: '+65',
    placeholder: '8123 4567',
    exampleHint: '8 digits, e.g. 8123 4567',
  },
];

export function getPhoneCountryByIso(iso: string): PhoneCountryOption {
  const upper = (iso || '').trim().toUpperCase();
  return (
    PHONE_COUNTRIES.find((c) => c.iso === upper) ||
    PHONE_COUNTRIES[0]
  );
}

export function getCountryFlagUrl(iso: string): string {
  return `https://flagcdn.com/w40/${iso.toLowerCase()}.png`;
}

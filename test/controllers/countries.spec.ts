import { ICountry } from 'mmo-shared-reference-data';
import { filterCountriesByIsoCodeAlpha2 } from '../../src/controllers/countries';

describe('filterCountriesByIsoCodeAlpha2', () => {
  const countries: ICountry[] = [
    { officialCountryName: 'SPAIN', isoCodeAlpha2: 'ES', isoCodeAlpha3: 'ESP', isoNumericCode: '124' },
    { officialCountryName: 'UNITED KINGDOM', isoCodeAlpha2: 'GB', isoCodeAlpha3: 'GBR', isoNumericCode: '126' },
    { officialCountryName: 'FRANCE', isoCodeAlpha2: 'FR', isoCodeAlpha3: 'FRA', isoNumericCode: '250' },
    { officialCountryName: 'UNKNOWN ISO COUNTRY', isoCodeAlpha3: 'UNK', isoNumericCode: '999' } as unknown as ICountry,
  ];

  it('returns all countries when filter codes are empty', () => {
    expect(filterCountriesByIsoCodeAlpha2(countries, [])).toEqual(countries);
  });

  it('filters countries by ISO alpha-2 code case-insensitively', () => {
    expect(filterCountriesByIsoCodeAlpha2(countries, ['gb', 'fr'])).toEqual([
      countries[1],
      countries[2],
    ]);
  });

  it('returns an empty array when no country matches filter codes', () => {
    expect(filterCountriesByIsoCodeAlpha2(countries, ['ZZ'])).toEqual([]);
  });

  it('excludes countries missing isoCodeAlpha2 when filtering', () => {
    expect(filterCountriesByIsoCodeAlpha2(countries, ['UNK', 'GB'])).toEqual([countries[1]]);
  });
});

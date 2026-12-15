import Joi from 'joi';
import { ICountry } from 'mmo-shared-reference-data';

const ISO_CODE_ALPHA2_PATTERN = /^[A-Za-z]{2}$/;

const splitIsoCodeAlpha2Segments = (value: string): string[] =>
  value
    .split(',')
    .map((code) => code.trim());

const splitIsoCodeAlpha2 = (value: string): string[] =>
  splitIsoCodeAlpha2Segments(value)
    .filter((code) => code.length > 0);

const isValidIsoCodeAlpha2Value = (value: string): boolean => {
  if (value === '') {
    return true;
  }

  const codes = splitIsoCodeAlpha2Segments(value);
  const hasEmptyCodeSegment = codes.some((code) => code.length === 0);

  if (hasEmptyCodeSegment) {
    return false;
  }

  return codes.every((code) => ISO_CODE_ALPHA2_PATTERN.test(code));
};

const isoCodeAlpha2ValueSchema = Joi.string()
  .allow('')
  .custom((value: string, helpers: Joi.CustomHelpers<string>) => {
    if (!isValidIsoCodeAlpha2Value(value)) {
      return helpers.error('string.pattern.base');
    }

    return value;
  }, 'ISO alpha-2 code validation');

export const countriesQueryValidationSchema = Joi.object({
  isoCodeAlpha2: Joi.alternatives().try(
    isoCodeAlpha2ValueSchema,
    Joi.array().items(isoCodeAlpha2ValueSchema)
  ).optional()
});

export const getSanitisedValidationDetails = (
  error: Error & { details?: Array<{ type?: string; path?: Array<string | number> }> }
) =>
  (error.details ?? []).map((detail) => ({
    type: detail.type ?? 'unknown',
    path: Array.isArray(detail.path) ? detail.path.join('.') : 'unknown'
  }));


export const normaliseIsoCodeAlpha2Query = (value?: string | string[]): string[] => {
  if (!value) {
    return [];
  }

  const rawValues = Array.isArray(value) ? value : [value];
  const uniqueCodes = new Set<string>();

  rawValues
    .flatMap(splitIsoCodeAlpha2)
    .forEach((code) => uniqueCodes.add(code.toUpperCase()));

  return Array.from(uniqueCodes);
};

export const filterCountriesByIsoCodeAlpha2 = (countries: ICountry[], codes: string[]): ICountry[] => {
  if (!codes.length) {
    return countries;
  }

  const codeSet = new Set(codes.map((code) => code.toUpperCase()));

  return countries.filter((country) => {
    const countryIsoCodeAlpha2 = country.isoCodeAlpha2?.trim().toUpperCase();
    return Boolean(countryIsoCodeAlpha2 && codeSet.has(countryIsoCodeAlpha2));
  });
};

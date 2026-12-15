import * as Hapi from '@hapi/hapi';
import { ICountry } from 'mmo-shared-reference-data';
import logger from '../../src/logger';
import * as cache from '../../src/data/cache';
import { countriesRoutes } from '../../src/handler/countries';

describe('countriesRoutes', () => {
  const server = Hapi.server();

  beforeAll(async () => {
    countriesRoutes(server);
    await server.initialize();
    await server.start();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await server.stop();
  });

  it('returns all countries when isoCodeAlpha2 is empty', async () => {
    const countries = [
      { officialCountryName: 'SPAIN', isoCodeAlpha2: 'ES', isoCodeAlpha3: 'ESP', isoNumericCode: '124' },
      { officialCountryName: 'UNITED KINGDOM', isoCodeAlpha2: 'GB', isoCodeAlpha3: 'GBR', isoNumericCode: '126' },
      { officialCountryName: 'UNKNOWN ISO COUNTRY', isoCodeAlpha3: 'UNK', isoNumericCode: '999' },
    ] as ICountry[];

    jest.spyOn(cache, 'getCountries').mockReturnValue(countries);

    const response = await server.inject({
      method: 'GET',
      url: '/v1/countries?isoCodeAlpha2='
    });

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.payload)).toEqual(countries);
  });

  it('logs sanitised validation metadata without raw query values', async () => {
    const invalidValue = 'GB,,FR';
    const logErrorMock = jest.spyOn(logger, 'error');

    const response = await server.inject({
      method: 'GET',
      url: `/v1/countries?isoCodeAlpha2=${encodeURIComponent(invalidValue)}`
    });

    expect(response.statusCode).toBe(400);

    const failActionCall = logErrorMock.mock.calls.find((args) =>
      args.some((arg) => arg === '[COUNTRIES][GET][FAIL-ACTION][ERROR]')
    );

    expect(failActionCall).toBeDefined();
    expect(JSON.stringify(failActionCall)).not.toContain(invalidValue);
  });
});

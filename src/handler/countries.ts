import * as Hapi from '@hapi/hapi';
import {
  countriesQueryValidationSchema,
  filterCountriesByIsoCodeAlpha2,
  getSanitisedValidationDetails,
  normaliseIsoCodeAlpha2Query,
} from '../controllers/countries';
import { ICountriesQuery } from './types';
import { getCountries } from '../data/cache';
import logger from '../logger';
import errorExtractor from '../utils/errorExtractor';

export const countriesRoutes = (server: Hapi.Server) => {
  server.route([
    {
      method: 'GET',
      path: '/v1/countries',
      options: {
        security: true,
        validate: {
          query: countriesQueryValidationSchema,
          options: {
            allowUnknown: true
          },
          failAction: (
            _req: Hapi.Request,
            h: Hapi.ResponseToolkit,
            error: Error & { details?: Array<{ type?: string; path?: Array<string | number> }> }
          ) => {
            logger.error(
              { validationErrors: getSanitisedValidationDetails(error) },
              '[COUNTRIES][GET][FAIL-ACTION][ERROR]'
            );
            return h
              .response(errorExtractor(error))
              .code(400)
              .takeover();
          }
        }
      },
      handler: (request: Hapi.Request, h: Hapi.ResponseToolkit) => {
        try {
          const query = request.query as ICountriesQuery;
          const isoCodeAlpha2Codes = normaliseIsoCodeAlpha2Query(query.isoCodeAlpha2);
          const countries = getCountries();
          const filteredCountries = filterCountriesByIsoCodeAlpha2(countries, isoCodeAlpha2Codes);

          return h.response(filteredCountries).code(200);
        } catch (e) {
          logger.error({ err: e }, `[COUNTRIES][GET][ERROR] ${e}`);
          return h.response().code(500);
        }
      },
    },
  ]);
};


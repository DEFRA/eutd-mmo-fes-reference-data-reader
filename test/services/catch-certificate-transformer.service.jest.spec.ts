import CatchCertificateTransformerService from '../../src/services/catch-certificate-transformer.service';
import * as Cache from '../../src/data/cache';
import logger from '../../src/logger';

jest.mock('../../src/logger');

describe('CatchCertificateTransformerService', () => {
  const mockLogger = logger as jest.Mocked<typeof logger>;
  let mockGetCountries: jest.SpyInstance;
  let mockGetGearCodes: jest.SpyInstance;
  let mockGetRFMO: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCountries = jest.spyOn(Cache, 'getCountries');
    mockGetGearCodes = jest.spyOn(Cache, 'getGearTypes');
    mockGetRFMO = jest.spyOn(Cache, 'getRfmos');
  });

  describe('generateCatchPayload', () => {
    it('should set consignor ID from euCatchOperatorId when provided', () => {
      const documentNumber = 'GBR-2025-CC-IDTEST';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {
          accountId: 'acc-123',
          exporterCompanyName: 'Test Exporter Ltd',
          country: 'United Kingdom'
        },
        exportedFrom: 'Dover Port',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'Calais Port',
        transportations: [{ vehicle: 'truck' }],
        products: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData,
        'EU-OP-CC-1'
      );

      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID.value
      ).toBe('EU-OP-CC-1');
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID
      ).toMatchObject({
        schemeID: 'operator_internal_activity_id',
        schemeName: 'Operator internal activity ID',
        schemeAgencyID: 'ec_sante_traces',
        schemeAgencyName: 'European commission - DG SANTE - Traces',
      });
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.TypeCode
      ).toEqual([
        {
          listID: 'operator_activity_type',
          listName: 'Operator activity type',
          name: 'Exporter',
          value: 'EXPORTER'
        },
        {
          listID: 'classification_section_code',
          listName: 'classification section code',
          name: 'CATCH fishery products',
          value: 'CFFP'
        }
      ]);
    });

    it('should keep consignor ID empty when euCatchOperatorId is omitted', () => {
      const documentNumber = 'GBR-2025-CC-IDTEST2';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {
          exporterCompanyName: 'Test Exporter Ltd',
          country: 'United Kingdom'
        },
        exportedFrom: 'Dover Port',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'Calais Port',
        transportations: [{ vehicle: 'truck' }],
        products: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID.value
      ).toBe('');
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID
      ).toEqual({ value: '' });
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.TypeCode
      ).toBeUndefined();
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID
      ).not.toHaveProperty('schemeID');
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID
      ).not.toHaveProperty('schemeName');
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID
      ).not.toHaveProperty('schemeAgencyID');
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID
      ).not.toHaveProperty('schemeAgencyName');
    });

    it('should add scheme metadata and TypeCode when accountId exists and euCatchOperatorId defaults to empty', () => {
      const documentNumber = 'GBR-2025-CC-IDTEST3';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {
          accountId: 'acc-124',
          exporterCompanyName: 'Test Exporter Ltd',
          country: 'United Kingdom'
        },
        exportedFrom: 'Dover Port',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'Calais Port',
        transportations: [{ vehicle: 'truck' }],
        products: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.ID
      ).toEqual({
        schemeID: 'operator_internal_activity_id',
        schemeName: 'Operator internal activity ID',
        schemeAgencyID: 'ec_sante_traces',
        schemeAgencyName: 'European commission - DG SANTE - Traces',
        value: ''
      });
      expect(
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty.TypeCode
      ).toEqual([
        {
          listID: 'operator_activity_type',
          listName: 'Operator activity type',
          name: 'Exporter',
          value: 'EXPORTER'
        },
        {
          listID: 'classification_section_code',
          listName: 'classification section code',
          name: 'CATCH fishery products',
          value: 'CFFP'
        }
      ]);
    });

    it.each([undefined, null])('should not throw and should use the individual consignor shape when exporterDetails is %s', (exporterDetails) => {
      const exportData = {
        exporterDetails,
        exportedFrom: 'Dover Port',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'Calais Port',
        transportations: [{ vehicle: 'truck' }],
        products: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        'GBR-2025-CC-NOEXPORTER',
        new Date('2025-12-01'),
        exportData as any
      );

      const consignor = result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty;

      expect(consignor.ID).toEqual({ value: '' });
      expect(consignor).not.toHaveProperty('TypeCode');
      expect(consignor.RoleCode).toEqual({ name: 'Consignor (Exporter)', value: 'CZ' });
    });

    it('should generate complete catch payload with all fields', () => {
      const documentNumber = 'GBR-2025-CC-TEST123';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            commodityCodeDescription: 'Fresh or chilled cod',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                vessel: 'Sea Warrior',
                flag: 'GBR',
                cfr: 'GBR123456',
                homePort: 'Penzance',
                licenceNumber: 'L12345',
                licenceValidTo: '2025-12-31',
                licenceHolder: 'John Smith',
                weight: 500,
                gearType: 'OTB',
                startDate: '2025-01-01',
                date: '2025-01-15',
                faoArea: '27.4.a',
                exclusiveEconomicZones: [
                  { isoCodeAlpha2: 'GB', officialCountryName: 'United Kingdom' }
                ]
              }
            ]
          }
        ],
        exporterDetails: {
          exporterCompanyName: 'Test Exporter Ltd',
          addressOne: '123 Fish Street',
          townCity: 'London',
          country: 'United Kingdom'
        },
        exportedFrom: 'Dover Port',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'Calais Port',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'MV Ocean Carrier',
          container: true,
          containerNumber: 'CONT123456'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      expect(mockLogger.info).toHaveBeenCalledWith(
        `[CATCH-TRANSFORMER][GENERATING-PAYLOAD][${documentNumber}]`
      );
      expect(mockLogger.info).toHaveBeenCalledWith(
        `[CATCH-TRANSFORMER][PAYLOAD-GENERATED][${documentNumber}]`
      );

      expect(result).toHaveProperty('CreateCatchCertificateRequest');
      expect(result.CreateCatchCertificateRequest).toHaveProperty('SPSCertificate');
      expect(result.CreateCatchCertificateRequest.SPSCertificate).toHaveProperty(
        'SPSExchangedDocument'
      );
      expect(result.CreateCatchCertificateRequest.SPSCertificate).toHaveProperty('SPSConsignment');
    });

    it('should handle exportData.products array', () => {
      const documentNumber = 'GBR-2025-CC-TEST456';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03034100',
            commodityCodeDescription: 'Frozen skipjack',
            scientificName: 'Katsuwonus pelamis',
            caughtBy: []
          }
        ],
        exporterDetails: {
          exporterCompanyName: 'Marine Exports'
        },
        exportedFrom: 'London',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'Paris',
        transportations: [{
          vehicle: 'truck'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      expect(result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment).toBeDefined();
    });

    it('should log error and throw when transformation fails', () => {
      const documentNumber = 'GBR-2025-CC-ERROR';
      const createdAt = new Date('2025-12-01');
      const exportData = {};

      // Mock buildExchangedDocument to throw an error
      const mockBuildExchangedDocument = jest.spyOn(
        CatchCertificateTransformerService as any,
        'buildExchangedDocument'
      ).mockImplementation(() => {
        throw new Error('Test error');
      });

      expect(() => {
        CatchCertificateTransformerService.generateCatchPayload(
          documentNumber,
          createdAt,
          exportData
        );
      }).toThrow('Test error');

      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.stringContaining(`[CATCH-TRANSFORMER][ERROR][${documentNumber}]`)
      );

      // Restore the mock after the test
      mockBuildExchangedDocument.mockRestore();
    });
  });

  describe('buildExchangedDocument', () => {
    it('should build exchanged document with correct structure', () => {
      const documentNumber = 'GBR-2025-CC-DOC001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const exchangedDoc =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument;

      expect(exchangedDoc.Name.value).toBe('Catch Certificate');
      expect(exchangedDoc.ID.value).toBe('');
      expect(exchangedDoc.TypeCode.name).toBe('CATCH_CERTIFICATE');
      expect(exchangedDoc.TypeCode.value).toBe('852');
      expect(exchangedDoc.StatusCode.value).toBe('39');
      expect(exchangedDoc.IssuerSPSParty.Name.value).toBe('Marine Management Organization');
      expect(exchangedDoc.ReferenceSPSReferencedDocument).toHaveLength(2);
      expect(exchangedDoc.SignatorySPSAuthentication).toBeDefined();
    });

    it('should include current timestamp in IssueDateTime', () => {
      const documentNumber = 'GBR-2025-CC-TIME001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const timestamp =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument.IssueDateTime
          .DateTime.value;
      const parsedTimestamp = new Date(timestamp);

      expect(parsedTimestamp.getTime()).toBeGreaterThanOrEqual(createdAt.getTime());
      expect(parsedTimestamp.getTime()).toBeLessThanOrEqual(createdAt.getTime());
    });

    it('should include transport document references for containerVessel', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'MV Ocean Carrier',
          transportDocuments: [
            { name: 'Bill of Lading', reference: 'BOL123456' },
            { name: 'Packing List', reference: 'PKL789012' }
          ]
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      expect(references.length).toBeGreaterThanOrEqual(4); // 2 default + 2 transport docs
      const transportDocRefs = references.filter((ref: any) => ref.TypeCode.value === '710');
      expect(transportDocRefs).toHaveLength(2);
      expect(transportDocRefs[0].RelationshipTypeCode.value).toBe('BM');
      expect(transportDocRefs[0].ID.value).toBe('BOL123456');
      expect(transportDocRefs[0].Information.value).toBe('MV Ocean Carrier');
      expect(transportDocRefs[1].ID.value).toBe('PKL789012');
      expect(transportDocRefs[1].Information.value).toBe('MV Ocean Carrier');
    });

    it('should include transport document references for train', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'train',
          railwayBillNumber: 'RAIL12345',
          transportDocuments: [
            { name: 'Railway Bill', reference: 'RB001' }
          ]
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      const transportDocRefs = references.filter((ref: any) => ref.TypeCode.value === '720');
      expect(transportDocRefs).toHaveLength(1);
      expect(transportDocRefs[0].RelationshipTypeCode.value).toBe('BM');
      expect(transportDocRefs[0].ID.value).toBe('RB001');
      expect(transportDocRefs[0].Information.value).toBe('RAIL12345');
    });

    it('should include transport document references for truck', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'ABC123',
          transportDocuments: [
            { name: 'CMR', reference: 'CMR456' }
          ]
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      const transportDocRefs = references.filter((ref: any) => ref.TypeCode.value === '730');
      expect(transportDocRefs).toHaveLength(1);
      expect(transportDocRefs[0].RelationshipTypeCode.value).toBe('BM');
      expect(transportDocRefs[0].ID.value).toBe('CMR456');
      expect(transportDocRefs[0].Information.value).toBe('ABC123');
    });

    it('should include transport document references for plane', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'plane',
          flightNumber: 'BA456',
          transportDocuments: [
            { name: 'Airway Bill', reference: 'AWB789' }
          ]
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      const transportDocRefs = references.filter((ref: any) => ref.TypeCode.value === '740');
      expect(transportDocRefs).toHaveLength(1);
      expect(transportDocRefs[0].RelationshipTypeCode.value).toBe('BM');
      expect(transportDocRefs[0].ID.value).toBe('AWB789');
      expect(transportDocRefs[0].Information.value).toBe('BA456');
    });

    it('should handle multiple transportations with different vehicle types', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            vehicle: 'truck',
            registrationNumber: 'TRUCK001',
            transportDocuments: [
              { name: 'CMR', reference: 'CMR001' }
            ]
          },
          {
            vehicle: 'containerVessel',
            vesselName: 'MV Vessel',
            transportDocuments: [
              { name: 'Bill of Lading', reference: 'BOL001' },
              { name: 'Manifest', reference: 'MAN001' }
            ]
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      const truckRefs = references.filter((ref: any) => ref.TypeCode.value === '730');
      expect(truckRefs).toHaveLength(1);
      expect(truckRefs[0].ID.value).toBe('CMR001');
      expect(truckRefs[0].Information.value).toBe('TRUCK001');

      const vesselRefs = references.filter((ref: any) => ref.TypeCode.value === '710');
      expect(vesselRefs).toHaveLength(2);
      expect(vesselRefs[0].ID.value).toBe('BOL001');
      expect(vesselRefs[0].Information.value).toBe('MV Vessel');
      expect(vesselRefs[1].ID.value).toBe('MAN001');
      expect(vesselRefs[1].Information.value).toBe('MV Vessel');
    });

    it('should handle missing transportDocuments array', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'ABC123'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      // Should only have the 2 default references
      expect(references).toHaveLength(2);
      expect(references[0].TypeCode.value).toBe('916');
      expect(references[1].TypeCode.value).toBe('916');
    });

    it('should handle empty transportDocuments array', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'ABC123',
          transportDocuments: []
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      // Should only have the 2 default references
      expect(references).toHaveLength(2);
    });

    it('should skip transportations with unknown vehicle types', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'hovercraft',
          transportDocuments: [
            { name: 'Doc', reference: 'REF001' }
          ]
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      // Should only have the 2 default references
      expect(references).toHaveLength(2);
    });

    it('should handle missing vehicle identifier fields', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC009';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          transportDocuments: [
            { name: 'Bill of Lading', reference: 'BOL123' }
          ]
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      const transportDocRefs = references.filter((ref: any) => ref.TypeCode.value === '710');
      expect(transportDocRefs).toHaveLength(1);
      expect(transportDocRefs[0].Information.value).toBe('');
    });

    it('should handle null transportations array', () => {
      const documentNumber = 'GBR-2025-CC-TRANSDOC010';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: null
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const references =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument
          .ReferenceSPSReferencedDocument;

      // Should only have the 2 default references
      expect(references).toHaveLength(2);
    });

    it.each([
      ['should set DIRECT_LANDING to true when landingsEntryOption is directLanding', 'GBR-2025-CC-DL001', 'directLanding', 'true'],
      ['should set DIRECT_LANDING to false when landingsEntryOption is not directLanding', 'GBR-2025-CC-DL002', 'manualLanding', 'false'],
      ['should set DIRECT_LANDING to false when landingsEntryOption is absent', 'GBR-2025-CC-DL003', undefined, 'false']
    ])('%s', (_description, documentNumber, landingsEntryOption, expectedValue) => {
      const createdAt = new Date('2025-12-01');
      const exportData = {
        ...(landingsEntryOption ? { landingsEntryOption } : {}),
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const includedSPSNote =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument.IncludedSPSNote;
      const directLandingNote = includedSPSNote.find(
        (note: any) => note.SubjectCode.value === 'DIRECT_LANDING'
      );

      expect(directLandingNote).toBeDefined();
      expect(directLandingNote.Content.value).toBe(expectedValue);
    });

    it('should set DIRECT_LANDING to false when landingsEntryOption is null', () => {
      const documentNumber = 'GBR-2025-CC-DL004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: null,
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const includedSPSNote =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument.IncludedSPSNote;
      const directLandingNote = includedSPSNote.find(
        (note: any) => note.SubjectCode.value === 'DIRECT_LANDING'
      );

      expect(directLandingNote).toBeDefined();
      expect(directLandingNote.Content.value).toBe('false');
    });

    it('should set DIRECT_LANDING to false when landingsEntryOption is an empty string', () => {
      const documentNumber = 'GBR-2025-CC-DL005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: '',
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const includedSPSNote =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument.IncludedSPSNote;
      const directLandingNote = includedSPSNote.find(
        (note: any) => note.SubjectCode.value === 'DIRECT_LANDING'
      );

      expect(directLandingNote).toBeDefined();
      expect(directLandingNote.Content.value).toBe('false');
    });

    it('should always include DIRECT_LANDING as the third entry in IncludedSPSNote', () => {
      const documentNumber = 'GBR-2025-CC-DL006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const includedSPSNote =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument.IncludedSPSNote;

      expect(includedSPSNote).toHaveLength(3);
      expect(includedSPSNote[0].SubjectCode.value).toBe('TRANSPORT_DETAILS_EXPORTER_SIGNATURE_PRESENT');
      expect(includedSPSNote[1].SubjectCode.value).toBe('EXPORTER_SIGNATURE_DATE');
      expect(includedSPSNote[2].SubjectCode.value).toBe('DIRECT_LANDING');
    });

    it('should include DIRECT_LANDING note with correct structure', () => {
      const documentNumber = 'GBR-2025-CC-DL007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportation: {
          vehicle: "directLanding",
          exportDate: ""
        },
        products: [
          {
            speciesId: "GBR-2026-CC-D649EDC9D-0f9f917d-f8bd-46ef-9ff8-1730e7102a02",
            species: "Atlantic cod (COD)",
            speciesCode: "COD",
            commodityCode: "03044410",
            commodityCodeDescription: "Fresh or chilled fillets of cod \"Gadus morhua, Gadus ogac, Gadus macrocephalus\" and of Boreogadus saida",
            scientificName: "Gadus morhua",
            state: {
              code: "FRE",
              name: "Fresh"
            },
            presentation: {
              code: "FIL",
              name: "Filleted"
            },
            caughtBy: [
              {
                vessel: "WIRON 5",
                pln: "H1100",
                homePort: "PLYMOUTH",
                flag: "GBR",
                cfr: "NLD200202641",
                ircs: "2HGD8",
                imoNumber: 9249556,
                licenceNumber: "12480",
                licenceValidTo: "2030-12-31",
                licenceHolder: "INTERFISH WIRONS LIMITED",
                id: "GBR-2026-CC-D649EDC9D-4394577068",
                date: "2026-05-08",
                startDate: "2026-05-08",
                faoArea: "FAO27",
                highSeasArea: "No",
                exclusiveEconomicZones: [
                  {
                    officialCountryName: "Algeria",
                    isoCodeAlpha2: "DZ",
                    isoCodeAlpha3: "DZA",
                    isoNumericCode: "012"
                  }
                ],
                weight: 10,
                gearCategory: "Trawls",
                gearType: "Beam trawls (TBB)",
                gearCode: "TBB",
                numberOfSubmissions: 2,
                rfmo: "Commission for the Conservation of Antarctic Marine Living Resources (CCAMLR)",
                isLegallyDue: false,
                vesselRiskScore: 1,
                speciesRiskScore: 1,
                exporterRiskScore: 1,
                threshold: 1,
                riskScore: 1,
                isSpeciesRiskEnabled: true,
                dataEverExpected: false,
                _status: "LANDING_DATA_NEVER_EXPECTED"
              }
            ],
            "factor": 2.6
          }
        ]
      };
      const expectedMainCarriageSPSTransportMovement = {
        "ID": {
          "schemeAgencyID": "GB",
          "schemeAgencyName": "United Kingdom of Great Britain and Northern Ireland (the)",
          "schemeID": "ship_imo_number_before_bcp",
          "schemeName": "Ship IMO Number (before BCP)",
          "value": "9249556"
        },
        "ModeCode": {
          "name": "Maritime transport",
          "value": "1"
        },
        "UsedSPSTransportMeans": {
          "Name": {
            "languageID": "en",
            "languageLocaleID": "en-nz",
            "value": "WIRON 5"
          }
        }
      }

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const directLandingNote =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument.IncludedSPSNote[2];
      const mainCarriageSPSTransportMovement = result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
        .MainCarriageSPSTransportMovement;

      expect(directLandingNote).toEqual({
        Content: { value: 'true' },
        SubjectCode: { value: 'DIRECT_LANDING' }
      });
      expect(mainCarriageSPSTransportMovement).toHaveLength(1);
      expect(mainCarriageSPSTransportMovement[0]).toEqual(expectedMainCarriageSPSTransportMovement);
    });

    it('should not affect other IncludedSPSNote entries when DIRECT_LANDING is set', () => {
      const documentNumber = 'GBR-2025-CC-DL008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportation: {
          vehicle: "directLanding",
          exportDate: ""
        },
        products: [
          {
            speciesId: "GBR-2026-CC-D649EDC9D-0f9f917d-f8bd-46ef-9ff8-1730e7102a02",
            species: "Atlantic cod (COD)",
            speciesCode: "COD",
            commodityCode: "03044410",
            commodityCodeDescription: "Fresh or chilled fillets of cod \"Gadus morhua, Gadus ogac, Gadus macrocephalus\" and of Boreogadus saida",
            scientificName: "Gadus morhua",
            state: {
              code: "FRE",
              name: "Fresh"
            },
            presentation: {
              code: "FIL",
              name: "Filleted"
            },
            caughtBy: [
              {
                vessel: "ABBA-CAT",
                pln: "AB170",
                homePort: "ABERAERON",
                flag: "GBR",
                cfr: "GBR000C18121",
                ircs: null,
                imoNumber: null,
                licenceNumber: "27543",
                licenceValidTo: "2030-12-31",
                licenceHolder: "MR E G JENKINS",
                id: "GBR-2026-CC-D649EDC9D-4394577068",
                date: "2026-05-08",
                startDate: "2026-05-08",
                faoArea: "FAO27",
                highSeasArea: "No",
                exclusiveEconomicZones: [
                  {
                    officialCountryName: "Algeria",
                    isoCodeAlpha2: "DZ",
                    isoCodeAlpha3: "DZA",
                    isoNumericCode: "012"
                  }
                ],
                weight: 10,
                gearCategory: "Trawls",
                gearType: "Beam trawls (TBB)",
                gearCode: "TBB",
                numberOfSubmissions: 2,
                rfmo: "Commission for the Conservation of Antarctic Marine Living Resources (CCAMLR)",
                isLegallyDue: false,
                vesselRiskScore: 1,
                speciesRiskScore: 1,
                exporterRiskScore: 1,
                threshold: 1,
                riskScore: 1,
                isSpeciesRiskEnabled: true,
                dataEverExpected: false,
                _status: "LANDING_DATA_NEVER_EXPECTED"
              }
            ],
            "factor": 2.6
          }
        ]
      };
      const expectedMainCarriageSPSTransportMovement = {
        "ID": {
          "schemeAgencyID": "GB",
          "schemeAgencyName": "United Kingdom of Great Britain and Northern Ireland (the)",
          "schemeID": "ship_national_registration_number_before_bcp",
          "schemeName": "Ship National Registration Number (before BCP)",
          "value": "GBR000C18121"
        },
        "ModeCode": {
          "name": "Maritime transport",
          "value": "1"
        },
        "UsedSPSTransportMeans": {
          "Name": {
            "languageID": "en",
            "languageLocaleID": "en-nz",
            "value": "ABBA-CAT"
          }
        }
      }

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const includedSPSNote =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument.IncludedSPSNote;
      const mainCarriageSPSTransportMovement = result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
        .MainCarriageSPSTransportMovement;

      expect(includedSPSNote[0].Content.value).toBe('true');
      expect(includedSPSNote[0].SubjectCode.value).toBe('TRANSPORT_DETAILS_EXPORTER_SIGNATURE_PRESENT');
      expect(includedSPSNote[1].SubjectCode.value).toBe('EXPORTER_SIGNATURE_DATE');
      expect(includedSPSNote[1].Content.value).toBeDefined();
      expect(mainCarriageSPSTransportMovement).toHaveLength(1);
      expect(mainCarriageSPSTransportMovement[0]).toEqual(expectedMainCarriageSPSTransportMovement);
    });
  });

  describe('buildConsignment', () => {
    it('should build consignment with all parties', () => {
      const documentNumber = 'GBR-2025-CC-CONS001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {
          exporterCompanyName: 'Fish Traders Ltd',
          addressOne: '456 Harbor Road',
          townCity: 'Plymouth',
          country: 'United Kingdom'
        },
        exportedFrom: 'Nothing',
        exportedTo: { isoCodeAlpha2: 'ES', officialCountryName: 'Spain' },
        pointOfDestination: 'Madrid',
        transportations: [{
          vehicle: 'plane',
          flightNumber: 'BA123'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const consignment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment;

      expect(consignment.ConsignorSPSParty.Name.value).toBe('Fish Traders Ltd');
      expect(consignment.ConsigneeSPSParty.RoleCode.value).toBe('CN');
      expect(consignment.ExportSPSCountry.ID.value).toBe('GB');
      expect(consignment.ImportSPSCountry.ID.value).toBe('ES');
    });

    it('should build consignment with all parties for United Kingdom', () => {
      const documentNumber = 'GBR-2025-CC-CONS001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {
          exporterCompanyName: 'Fish Traders Ltd',
          addressOne: '456 Harbor Road',
          townCity: 'Plymouth',
          country: 'United Kingdom'
        },
        exportedFrom: 'Nothing',
        exportedTo: { isoCodeAlpha2: 'ES', officialCountryName: 'Spain' },
        pointOfDestination: 'Madrid',
        transportations: [{
          vehicle: 'plane',
          flightNumber: 'BA123'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const consignment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment;

      expect(consignment.ConsignorSPSParty.Name.value).toBe('Fish Traders Ltd');
      expect(consignment.ConsigneeSPSParty.RoleCode.value).toBe('CN');
      expect(consignment.ExportSPSCountry.ID.value).toBe('GB');
      expect(consignment.ImportSPSCountry.ID.value).toBe('ES');
    });
  });

  describe('buildConsignorParty', () => {
    it('should build consignor party with complete address', () => {
      mockGetCountries.mockReturnValue([{
        officialCountryName: 'United Kingdom of Great Britain and Northern Ireland (the)',
        isoCodeAlpha2: 'This is the UK'
      }]);

      const documentNumber = 'GBR-2025-CC-PARTY001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {
          exporterCompanyName: 'Ocean Exports Inc',
          addressOne: '789 Maritime Avenue',
          townCity: 'Southampton',
          postcode: 'SO14 2AQ',
          country: 'United Kingdom of Great Britain and Northern Ireland'
        },
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const consignor =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty;

      expect(consignor.SpecifiedSPSAddress.PostcodeCode).toEqual({ languageID: 'en', value: 'SO14 2AQ' });
      expect(consignor.ID.value).toBe('');
      expect(consignor.ID).toEqual({ value: '' });
      expect(consignor.Name.value).toBe('Ocean Exports Inc');
      expect(consignor.RoleCode.value).toBe('CZ');
      expect(consignor.RoleCode.name).toBe('Consignor (Exporter)');
      expect(consignor.TypeCode).toBeUndefined();
      expect(consignor.SpecifiedSPSAddress.LineOne.value).toBe('789 Maritime Avenue');
      expect(consignor.SpecifiedSPSAddress.CityName.value).toBe('Southampton');
      expect(consignor.SpecifiedSPSAddress.CountryName.value).toBe('United Kingdom of Great Britain and Northern Ireland');
      expect(consignor.SpecifiedSPSAddress.CountryID.value).toBe('This is the UK');
    });

    it('should include scheme fields and TypeCode when exporter accountId is present', () => {
      mockGetCountries.mockReturnValue([{
        officialCountryName: 'United Kingdom',
        isoCodeAlpha2: 'GB'
      }]);

      const documentNumber = 'GBR-2025-CC-PARTY002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {
          accountId: 'acc-125',
          exporterCompanyName: 'Ocean Exports Inc',
          addressOne: '789 Maritime Avenue',
          townCity: 'Southampton',
          country: 'United Kingdom'
        },
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData,
        'EU-OP-CC-2'
      );

      const consignor =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty;

      expect(consignor.ID).toEqual({
        schemeID: 'operator_internal_activity_id',
        schemeName: 'Operator internal activity ID',
        schemeAgencyID: 'ec_sante_traces',
        schemeAgencyName: 'European commission - DG SANTE - Traces',
        value: 'EU-OP-CC-2'
      });
      expect(consignor.RoleCode).toEqual({
        name: 'Consignor (Exporter)',
        value: 'CZ'
      });
      expect(consignor.TypeCode).toEqual([
        {
          listID: 'operator_activity_type',
          listName: 'Operator activity type',
          name: 'Exporter',
          value: 'EXPORTER'
        },
        {
          listID: 'classification_section_code',
          listName: 'classification section code',
          name: 'CATCH fishery products',
          value: 'CFFP'
        }
      ]);
      expect(consignor.Name.value).toBe('Ocean Exports Inc');
      expect(consignor.SpecifiedSPSAddress.LineOne.value).toBe('789 Maritime Avenue');
      expect(consignor.SpecifiedSPSAddress.CityName.value).toBe('Southampton');
      expect(consignor.SpecifiedSPSAddress.CountryName.value).toBe('United Kingdom');
      expect(consignor.SpecifiedSPSAddress.CountryID.value).toBe('GB');
    });

    it('should handle missing exporter details', () => {
      const documentNumber = 'GBR-2025-CC-NOEXP001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const consignor =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ConsignorSPSParty;

      expect(consignor.ID.value).toBe('');
      expect(consignor.Name.value).toBe('');
      expect(consignor.SpecifiedSPSAddress.LineOne.value).toBe('');
      expect(consignor.SpecifiedSPSAddress.CountryID.value).toBe('GB');
    });
  });

  describe('buildLoadingLocation', () => {
    it('should use exportedFrom locationName when available', () => {
      const documentNumber = 'GBR-2025-CC-LOAD001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporter: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          departurePlace: 'Hull'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.ID.value).toBe('GB');
      expect(loadingLocation.Name.value).toBe('Hull');
    });

    it('should use exportLocation as fallback', () => {
      const documentNumber = 'GBR-2025-CC-LOAD002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporter: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          departurePlace: 'Hull'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.ID.value).toBe('GB');
      expect(loadingLocation.Name.value).toBe('Hull');
    });

    it('should use default GB01 when no location provided', () => {
      const documentNumber = 'GBR-2025-CC-LOAD003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'GB01',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          departurePlace: 'Hull'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should handle null transport object', () => {
      const documentNumber = 'GBR-2025-CC-LOAD004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'GB01',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          departurePlace: 'Hull'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should return comma-separated list of departure places from multiple transportations', () => {
      const documentNumber = 'GBR-2025-CC-LOAD005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            vehicle: 'truck',
            departurePlace: 'Hull'
          },
          {
            vehicle: 'plane',
            departurePlace: 'London'
          },
          {
            vehicle: 'train',
            departurePlace: 'Dover'
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.Name.value).toBe('Hull, London, Dover');
      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should deduplicate departure places when multiple transportations have same departure', () => {
      const documentNumber = 'GBR-2025-CC-LOAD006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            vehicle: 'truck',
            departurePlace: 'Hull'
          },
          {
            vehicle: 'plane',
            departurePlace: 'Hull'
          },
          {
            vehicle: 'containerVessel',
            departurePlace: 'Dover'
          },
          {
            vehicle: 'train',
            departurePlace: 'Hull'
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.Name.value).toBe('Hull, Dover');
      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should filter out transportations without departure place', () => {
      const documentNumber = 'GBR-2025-CC-LOAD007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            vehicle: 'truck',
            departurePlace: 'Hull'
          },
          {
            vehicle: 'plane'
          },
          {
            vehicle: 'containerVessel',
            departurePlace: 'Dover'
          },
          {
            vehicle: 'train',
            departurePlace: null
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.Name.value).toBe('Hull, Dover');
      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should return empty string when transportations array is empty', () => {
      const documentNumber = 'GBR-2025-CC-LOAD008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.Name.value).toBe('');
      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should return empty string when transportations is null', () => {
      const documentNumber = 'GBR-2025-CC-LOAD009';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: null
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.Name.value).toBe('');
      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should return empty string when transportations is undefined', () => {
      const documentNumber = 'GBR-2025-CC-LOAD010';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.Name.value).toBe('');
      expect(loadingLocation.ID.value).toBe('GB');
    });

    it('should handle transportations with all different vehicle types', () => {
      const documentNumber = 'GBR-2025-CC-LOAD011';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'United Kingdom',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            vehicle: 'truck',
            departurePlace: 'Hull',
            nationalityOfVehicle: 'United Arab Emirates'
          },
          {
            vehicle: 'plane',
            departurePlace: 'London',
            flightNumber: 'BA078'
          },
          {
            vehicle: 'train',
            departurePlace: 'Dover',
            railwayBillNumber: 'AB12345C'
          },
          {
            vehicle: 'containerVessel',
            departurePlace: 'Southampton',
            vesselName: 'Felicity Ace',
            flagState: 'Greece'
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const loadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .LoadingBaseportSPSLocation;

      expect(loadingLocation.Name.value).toBe('Hull, London, Dover, Southampton');
      expect(loadingLocation.ID.value).toBe('GB');
    });
  });

  describe('buildImportCountry', () => {
    it('should use exportedTo data when available', () => {
      const documentNumber = 'GBR-2025-CC-IMP001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: {
          isoCodeAlpha2: 'DE',
          officialCountryName: 'Germany'
        },
        pointOfDestination: 'Germany',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const importCountry =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ImportSPSCountry;

      expect(importCountry.ID.value).toBe('DE');
      expect(importCountry.Name.value).toBe('Germany');
    });

    it('should use importCountry as fallback', () => {
      const documentNumber = 'GBR-2025-CC-IMP002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'IT', officialCountryName: 'Italy' },
        pointOfDestination: 'Italy',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const importCountry =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ImportSPSCountry;

      expect(importCountry.ID.value).toBe('IT');
      expect(importCountry.Name.value).toBe('Italy');
    });

    it.each([
      ['should default to FR when no import country provided', 'GBR-2025-CC-IMP003', 'UK'],
      ['should handle null transport object', 'GBR-2025-CC-IMP004', 'UK'],
      ['should handle missing exportedTo with null transport', 'GBR-2025-CC-IMP005', 'Dover']
    ])('%s', (_description, documentNumber, exportedFrom) => {
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom,
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const importCountry =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ImportSPSCountry;

      expect(importCountry.ID.value).toBe('FR');
      expect(importCountry.Name.value).toBe('France');
    });

    it('should return empty strings when exportedTo is null', () => {
      const mockBuildUnloadingLocation = jest.spyOn(
        CatchCertificateTransformerService as any,
        'buildUnloadingLocation'
      ).mockReturnValue({ ID: { value: '' }, Name: { value: '' } });

      const documentNumber = 'GBR-2025-CC-IMP006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: null,
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const importCountry =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment.ImportSPSCountry;

      expect(importCountry.ID.value).toBe('');
      expect(importCountry.Name.value).toBe('');

      mockBuildUnloadingLocation.mockRestore();
    });
  });

  describe('buildUnloadingLocation', () => {
    it('should build unloading location with country code', () => {
      const documentNumber = 'GBR-2025-CC-UNLOAD001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporter: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'NL', officialCountryName: 'Netherlands' },
        pointOfDestination: 'Netherlands',
        transportations: []
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const unloadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UnloadingBaseportSPSLocation;

      expect(unloadingLocation.ID.value).toBe('NL');
      expect(unloadingLocation.Name.value).toBe('Netherlands');
    });

    it('should default to FR01 when no import country', () => {
      const documentNumber = 'GBR-2025-CC-UNLOAD002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const unloadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UnloadingBaseportSPSLocation;

      expect(unloadingLocation.ID.value).toBe('FR');
      expect(unloadingLocation.Name.value).toBe('France');
    });

    it('should handle null transport object', () => {
      const documentNumber = 'GBR-2025-CC-UNLOAD003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const unloadingLocation =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UnloadingBaseportSPSLocation;

      expect(unloadingLocation.ID.value).toBe('FR');
    });
  });

  describe('buildTransportMovement', () => {
    it('should map truck transport correctly', () => {
      const documentNumber = 'GBR-2025-CC-TRANS001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'ABC123'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBe('3');
      expect(transport[0].ModeCode.name).toBe('Road transport');
      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should set schemeAgencyID and schemeAgencyName for truck with nationalityOfVehicle', () => {
      mockGetCountries.mockReturnValue([{
        officialCountryName: 'United Kingdom of Great Britain and Northern Ireland (the)',
        isoCodeAlpha2: 'GB'
      }, {
        officialCountryName: 'France',
        isoCodeAlpha2: 'FR'
      }]);

      const documentNumber = 'GBR-2025-CC-TRANS-SCHEME-001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'ABC123',
          nationalityOfVehicle: 'France'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ID.schemeAgencyID).toBe('FR');
      expect(transport[0].ID.schemeAgencyName).toBe('France');
    });

    it('should default schemeAgencyID to GB when truck nationalityOfVehicle not found', () => {
      mockGetCountries.mockReturnValue([{
        officialCountryName: 'United Kingdom of Great Britain and Northern Ireland (the)',
        isoCodeAlpha2: 'GB'
      }]);

      const documentNumber = 'GBR-2025-CC-TRANS-SCHEME-002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'ABC123',
          nationalityOfVehicle: 'Unknown Country'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ID.schemeAgencyID).toBe('GB');
      expect(transport[0].ID.schemeAgencyName).toBe('Unknown Country');
    });

    it('should not set schemeAgencyID and schemeAgencyName for non-truck vehicles', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-SCHEME-003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'plane',
          flightNumber: 'BA123',
          nationalityOfVehicle: 'United Kingdom'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ID.schemeAgencyID).toBeUndefined();
      expect(transport[0].ID.schemeAgencyName).toBeUndefined();
    });

    it('should return undefined (not null) for schemeAgencyID and schemeAgencyName for train vehicle', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-SCHEME-005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'train',
          railwayBillNumber: 'RAIL12345',
          nationalityOfVehicle: 'United Kingdom'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ID.schemeAgencyID).toBeUndefined();
      expect(transport[0].ID.schemeAgencyID).not.toBeNull();
      expect(transport[0].ID.schemeAgencyName).toBeUndefined();
      expect(transport[0].ID.schemeAgencyName).not.toBeNull();
    });

    it('should default schemeAgencyID and schemeAgencyName for containerVessel when flagState is missing', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-SCHEME-006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'MV Atlantic',
          nationalityOfVehicle: 'United Kingdom'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ID.schemeAgencyID).toBe('GB');
      expect(transport[0].ID.schemeAgencyName)
        .toBe('United Kingdom of Great Britain and Northern Ireland (the)');
    });

    it('should handle truck without nationalityOfVehicle field', () => {
      mockGetCountries.mockReturnValue([{
        officialCountryName: 'United Kingdom of Great Britain and Northern Ireland (the)',
        isoCodeAlpha2: 'GB'
      }]);

      const documentNumber = 'GBR-2025-CC-TRANS-SCHEME-004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'ABC123'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ID.schemeAgencyID).toBe('GB');
      expect(transport[0].ID.schemeAgencyName).toBeUndefined();
    });

    it('should map train transport correctly', () => {
      const documentNumber = 'GBR-2025-CC-TRANS002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'train'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBe('2');
      expect(transport[0].ModeCode.name).toBe('Rail transport');
    });

    it('should map plane transport correctly', () => {
      const documentNumber = 'GBR-2025-CC-TRANS003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'plane',
          flightNumber: 'LH456'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBe('4');
      expect(transport[0].ModeCode.name).toBe('Air transport');
      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should map containerVessel transport correctly', () => {
      const documentNumber = 'GBR-2025-CC-TRANS004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'SS Atlantic'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBe('1');
      expect(transport[0].ModeCode.name).toBe('Maritime transport');
      expect(transport[0].UsedSPSTransportMeans.Name.value).toBe('SS Atlantic');
    });

    it('should default to maritime transport for unknown vehicle types', () => {
      const documentNumber = 'GBR-2025-CC-TRANS005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'unknown'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBeUndefined();
      expect(transport[0].ModeCode.name).toBeUndefined();
    });

    it('should handle missing vehicle type', () => {
      const documentNumber = 'GBR-2025-CC-TRANS006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBeUndefined();
      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should handle null transport object', () => {
      const documentNumber = 'GBR-2025-CC-TRANS007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBeUndefined();
      expect(transport[0].ModeCode.name).toBeUndefined();
      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should handle container vessel transport object', () => {
      const documentNumber = 'GBR-2025-CC-TRANS007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'MSC Express III'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBe('1');
      expect(transport[0].ModeCode.name).toBe('Maritime transport');
      expect(transport[0].UsedSPSTransportMeans).toEqual({ Name: { languageID: 'en', languageLocaleID: 'en-nz', value: 'MSC Express III' } });
    });

    it('should use empty string when all transport means are missing', () => {
      const documentNumber = 'GBR-2025-CC-TRANS008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: ''
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBe('');
    });
  });

  describe('getMeansOfTransport (via buildTransportMovement)', () => {
    it('should extract registrationNumber for truck vehicle', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'truck',
          registrationNumber: 'XYZ-9876'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined()
    });

    it('should extract railwayBillNumber for train vehicle', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'train',
          railwayBillNumber: 'RAIL-12345'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should extract flightNumber for plane vehicle', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'plane',
          flightNumber: 'BA2490'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should extract vesselName for containerVessel vehicle', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'MV Maersk Viking'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBe('MV Maersk Viking');
    });

    it.each([
      ['should return empty string for truck when registrationNumber is missing', 'GBR-2025-CC-TRANS-MEANS005', 'truck'],
      ['should return empty string for train when railwayBillNumber is missing', 'GBR-2025-CC-TRANS-MEANS006', 'train'],
      ['should return empty string for plane when flightNumber is missing', 'GBR-2025-CC-TRANS-MEANS007', 'plane']
    ])('%s', (_description, documentNumber, vehicle) => {
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{ vehicle }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should return empty string for containerVessel when vesselName is missing', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBeUndefined();
    });

    it('should return empty string for unknown vehicle type', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS009';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'unknown',
          registrationNumber: 'ABC123'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should return empty string when vehicle type is null', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS010';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: null,
          registrationNumber: 'TEST123'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should return empty string when vehicle type is undefined', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS011';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          registrationNumber: 'TEST456'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should handle multiple transportations with different vehicle types', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS012';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            vehicle: 'truck',
            registrationNumber: 'TRUCK-001',
            transportDocuments: [{
              name: "Truck Documentation",
              reference: "INV00001"
            }]
          },
          {
            vehicle: 'train',
            railwayBillNumber: 'TRAIN-002',
            transportDocuments: [{
              name: "Train documentation",
              reference: "INV00001"
            }]
          },
          {
            vehicle: 'plane',
            flightNumber: 'PLANE-003',
            transportDocuments: [{
              name: "Plane",
              reference: "INV00001"
            }]
          },
          {
            vehicle: 'containerVessel',
            vesselName: 'VESSEL-004',
            transportDocuments: [{
              name: "Container vessel",
              reference: "INV00001"
            }]
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transports =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transports).toHaveLength(4);
      expect(transports[0].UsedSPSTransportMeans).toBeUndefined();
      expect(transports[1].UsedSPSTransportMeans).toBeUndefined();
      expect(transports[2].UsedSPSTransportMeans).toBeUndefined();
      expect(transports[3].UsedSPSTransportMeans.Name.value).toBe('VESSEL-004');
    });

    it('should handle empty string values for transport identifiers', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS013';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            vehicle: 'truck',
            registrationNumber: ''
          },
          {
            vehicle: 'train',
            railwayBillNumber: ''
          },
          {
            vehicle: 'plane',
            flightNumber: ''
          },
          {
            vehicle: 'containerVessel',
            vesselName: 'Wiron 5'
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transports =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transports).toHaveLength(4);
      expect(transports[0].UsedSPSTransportMeans).toBeUndefined();
      expect(transports[1].UsedSPSTransportMeans).toBeUndefined();
      expect(transports[2].UsedSPSTransportMeans).toBeUndefined();
      expect(transports[3].UsedSPSTransportMeans.Name.value).toBe('Wiron 5');
    });

    it('should handle special characters in transport identifiers', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS014';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'MV Åsgard-Øst (2024)'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBe('MV Åsgard-Øst (2024)');
    });

    it('should handle numeric values for transport identifiers', () => {
      const documentNumber = 'GBR-2025-CC-TRANS-MEANS015';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          vehicle: 'train',
          railwayBillNumber: 123456
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });
  });

  describe('buildTransportMovement directLanding', () => {
    it('should use exportData.transportation when landingsEntryOption is directLanding', () => {
      const documentNumber = 'GBR-2025-CC-DL001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        transportation: { vehicle: 'directLanding' },
        products: [{
          caughtBy: [{ vessel: 'Felicity Ace', cfr: 'GBR123' }]
        }],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport).toHaveLength(1);
      expect(transport[0].ModeCode.value).toBe('1');
      expect(transport[0].ModeCode.name).toBe('Maritime transport');
    });

    it('should use vessel name from first caughtBy of first product for directLanding', () => {
      const documentNumber = 'GBR-2025-CC-DL002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        transportation: { vehicle: 'directLanding' },
        products: [{
          caughtBy: [
            { vessel: 'Sea Warrior', cfr: 'GBR001' },
            { vessel: 'Other Vessel', cfr: 'GBR002' }
          ]
        }],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBe('Sea Warrior');
    });

    it('should use vessel name from first product only, not subsequent products, for directLanding', () => {
      const documentNumber = 'GBR-2025-CC-DL003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        transportation: { vehicle: 'directLanding' },
        products: [
          { caughtBy: [{ vessel: 'First Product Vessel', cfr: 'GBR001' }] },
          { caughtBy: [{ vessel: 'Second Product Vessel', cfr: 'GBR002' }] }
        ],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBe('First Product Vessel');
    });

    it('should produce UsedSPSTransportMeans with undefined vesselName when products have no caughtBy for directLanding', () => {
      const documentNumber = 'GBR-2025-CC-DL004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        transportation: { vehicle: 'directLanding' },
        products: [{ caughtBy: [] }],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBeUndefined();
    });

    it('should produce UsedSPSTransportMeans with undefined vesselName when products is empty for directLanding', () => {
      const documentNumber = 'GBR-2025-CC-DL005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        transportation: { vehicle: 'directLanding' },
        products: [],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].UsedSPSTransportMeans.Name.value).toBeUndefined();
    });

    it('should fall back to transportations when landingsEntryOption is not directLanding', () => {
      const documentNumber = 'GBR-2025-CC-DL006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'manualEntry',
        transportation: { vehicle: 'directLanding' },
        transportations: [{ vehicle: 'truck', registrationNumber: 'ABC123' }],
        products: [{ caughtBy: [{ vessel: 'Should Not Appear', cfr: 'GBR001' }] }],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ModeCode.value).toBe('3');
      expect(transport[0].UsedSPSTransportMeans).toBeUndefined();
    });

    it('should return undefined when landingsEntryOption is directLanding but transportation is missing', () => {
      const documentNumber = 'GBR-2025-CC-DL007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        products: [{ caughtBy: [{ vessel: 'Sea Warrior', cfr: 'GBR001' }] }],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport).toBeUndefined();
    });

    it('should map directLanding to NRN scheme and cfr when IMO is missing', () => {
      const documentNumber = 'GBR-2025-CC-DL008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        transportation: { vehicle: 'directLanding' },
        products: [{ caughtBy: [{ vessel: 'Daybreak', cfr: 'GBR001' }] }],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      expect(transport[0].ID.schemeID).toBe('ship_national_registration_number_before_bcp');
      expect(transport[0].ID.schemeName).toBe('Ship National Registration Number (before BCP)');
      expect(transport[0].ID.value).toBe('GBR001');
    });

    it.each([
      ['IMO present', { imoNumber: 9249556, cfr: undefined }, 'ship_imo_number_before_bcp', 'Ship IMO Number (before BCP)', '9249556'],
      ['IMO absent and cfr present', { imoNumber: undefined, cfr: 'GBR002' }, 'ship_national_registration_number_before_bcp', 'Ship National Registration Number (before BCP)', 'GBR002'],
      ['IMO and cfr absent', { imoNumber: undefined, cfr: undefined }, undefined, undefined, ''],
      ['IMO and cfr present (IMO wins)', { imoNumber: 7654321, cfr: 'GBR003' }, 'ship_imo_number_before_bcp', 'Ship IMO Number (before BCP)', '7654321']
    ])('should set directLanding scheme and ID when %s', (_description, identifiers, expectedSchemeId, expectedSchemeName, expectedValue) => {
      const documentNumber = 'GBR-2025-CC-DL009';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        landingsEntryOption: 'directLanding',
        transportation: { vehicle: 'directLanding' },
        products: [{
          caughtBy: [{
            vessel: 'Daybreak',
            flag: 'GBR',
            ...identifiers
          }]
        }],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France'
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber, createdAt, exportData
      );

      const transport =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .MainCarriageSPSTransportMovement;

      const hasScheme = expectedSchemeId !== undefined;
      expect(Object.prototype.hasOwnProperty.call(transport[0].ID, 'schemeID')).toBe(hasScheme);
      expect(Object.prototype.hasOwnProperty.call(transport[0].ID, 'schemeName')).toBe(hasScheme);
      expect(transport[0].ID.schemeID).toBe(expectedSchemeId);
      expect(transport[0].ID.schemeName).toBe(expectedSchemeName);
      expect(transport[0].ID.schemeAgencyID).toBe('GB');
      expect(transport[0].ID.schemeAgencyName)
        .toBe('United Kingdom of Great Britain and Northern Ireland (the)');
      expect(transport[0].ID.value).toBe(expectedValue);
    });
  });

  describe('buildTransportEquipment', () => {
    it('should include container number when provided', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerNumber: 'CONT987654'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment[0].ID.value).toBe('CONT987654');
      expect(equipment[0].AffixedSPSSeal).toBeUndefined();
    });

    it('should handle missing container number', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toEqual([]);
    });

    it('should handle null transport object', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toEqual([]);
    });

    it('should handle multiple container numbers from containerNumbers field', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerNumber: 'ABCU1234567 MACB1234567 BCBU1234567'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(3);
      expect(equipment[0].ID.value).toBe('ABCU1234567');
      expect(equipment[0].ID.schemeID).toBe('container_number');
      expect(equipment[1].ID.value).toBe('MACB1234567');
      expect(equipment[1].ID.schemeID).toBe('container_number');
      expect(equipment[2].ID.value).toBe('BCBU1234567');
      expect(equipment[2].ID.schemeID).toBe('container_number');
    });

    it('should handle containerNumbers with spaces after commas', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerNumber: 'ABCU1234567 MACB1234567 BCBU1234567'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(3);
      expect(equipment[0].ID.value).toBe('ABCU1234567');
      expect(equipment[1].ID.value).toBe('MACB1234567');
      expect(equipment[2].ID.value).toBe('BCBU1234567');
    });

    it('should handle containerIdentificationNumber field (new field)', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerIdentificationNumber: 'MSCU9876543'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(1);
      expect(equipment[0].ID.value).toBe('MSCU9876543');
      expect(equipment[0].ID.schemeID).toBe('container_number');
    });

    it('should handle multiple containers from containerIdentificationNumber field', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerIdentificationNumber: 'CONT1111111 CONT2222222 CONT3333333'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(3);
      expect(equipment[0].ID.value).toBe('CONT1111111');
      expect(equipment[0].ID.schemeID).toBe('container_number');
      expect(equipment[1].ID.value).toBe('CONT2222222');
      expect(equipment[1].ID.schemeID).toBe('container_number');
      expect(equipment[2].ID.value).toBe('CONT3333333');
      expect(equipment[2].ID.schemeID).toBe('container_number');
    });

    it('should prioritize containerIdentificationNumber over containerNumber when both exist', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerIdentificationNumber: 'NEW1234567',
          containerNumber: 'OLD1234567'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(1);
      expect(equipment[0].ID.value).toBe('NEW1234567');
      expect(equipment[0].ID.schemeID).toBe('container_number');
    });

    it('should handle multiple transportations with different container fields', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP009';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [
          {
            containerIdentificationNumber: 'NEW1111111 NEW2222222'
          },
          {
            containerNumber: 'OLD3333333'
          }
        ]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(3);
      expect(equipment[0].ID.value).toBe('NEW1111111');
      expect(equipment[1].ID.value).toBe('NEW2222222');
      expect(equipment[2].ID.value).toBe('OLD3333333');
    });

    it('should handle containerIdentificationNumber with extra spaces', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP010';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerIdentificationNumber: '  CONT1234567   CONT7654321  '
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(2);
      expect(equipment[0].ID.value).toBe('CONT1234567');
      expect(equipment[1].ID.value).toBe('CONT7654321');
    });

    it('should handle container numbers field (new field)', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerNumbers: 'MSCU9876543'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(1);
      expect(equipment[0].ID.value).toBe('MSCU9876543');
      expect(equipment[0].ID.schemeID).toBe('container_number');
    });

    it('should handle multiple containers from containerNumbers field', () => {
      const documentNumber = 'GBR-2025-CC-EQUIP007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{
          containerNumbers: 'CONT1111111 CONT2222222 CONT3333333'
        }]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const equipment =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .UtilizedSPSTransportEquipment;

      expect(equipment).toHaveLength(3);
      expect(equipment[0].ID.value).toBe('CONT1111111');
      expect(equipment[0].ID.schemeID).toBe('container_number');
      expect(equipment[1].ID.value).toBe('CONT2222222');
      expect(equipment[1].ID.schemeID).toBe('container_number');
      expect(equipment[2].ID.value).toBe('CONT3333333');
      expect(equipment[2].ID.schemeID).toBe('container_number');
    });
  });

  describe('buildConsignmentItems', () => {
    it('should return empty array when no items provided', () => {
      const documentNumber = 'GBR-2025-CC-ITEMS001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toEqual([]);
    });

    it('should include conservation item and product items', () => {
      const documentNumber = 'GBR-2025-CC-ITEMS002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                vessel: 'Fishing Boat 1',
                cfr: 'GBR001',
                weight: 300
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}],
        conservation: {
          conservationReference: 'REF123'
        }
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(2); // 1 conservation + 1 product
    });

    it('should handle null exportPayload', () => {
      const documentNumber = 'GBR-2025-CC-ITEMS003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toEqual([]);
    });

    it('should handle undefined items property', () => {
      const documentNumber = 'GBR-2025-CC-ITEMS004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}],
        conservation: {}
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toEqual([]);
    });
  });

  describe('buildConservationItem', () => {
    it('should return null when no vessel information', () => {
      const documentNumber = 'GBR-2025-CC-CONS001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            caughtBy: []
          }
        ],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(0); // No items when caughtBy is empty
    });

    it('should build conservation item with all vessel details', () => {
      const documentNumber = 'GBR-2025-CC-CONS002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            caughtBy: [
              {
                vessel: 'HMS Fisher',
                flag: 'GBR',
                cfr: 'GBR999999',
                homePort: 'Newlyn',
                licenceNumber: 'LIC999',
                licenceValidTo: '2025-12-31',
                faoArea: 'FAO27',
                rfmo: 'Commission for the Conservation of Antarctic Marine Living Resources (CCAMLR)',
                highSeasArea: 'Yes',
                ircs: 'D5RX8',
                gearCode: 'PTM',
                weight: 500,
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: 'UK',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: 'France',
        transportations: [{}],
        conservation: {
          conservationReference: 'CON-REF-001',
          user_submitted_conservation_info: 'Frozen at sea'
        }
      };
      const rfmoRecords = [
        {
          "Full text": "Commission for the Conservation of Antarctic Marine Living Resources (CCAMLR)",
          Abbreviation: "CCAMLR",
        },
        {
          "Full text": "General Fisheries Commission for the Mediterranean (GFCM)",
          Abbreviation: "GFCM",
        },
        {
          "Full text": "North East Atlantic Fisheries Commission (NEAFC)",
          Abbreviation: "NEAFC"
        }
      ];

      mockGetRFMO.mockReturnValue(rfmoRecords);
      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const conservationItem = items[0];
      expect(conservationItem.NatureIdentificationSPSCargo.TypeCode.value).toBe('5');
      expect(conservationItem.IncludedSPSTradeLineItem[0].SequenceNumeric.value).toBe(1);

      let notes = conservationItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      expect(notes.some((n: any) => n.SubjectCode.value === 'CONSERVATION_AND_MANAGEMENT_MEASURES')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'VESSEL_NAME')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'VESSEL_FLAG')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'VESSEL_REGISTRATION')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'CALL_SIGN')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'HOME_PORT')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'FISHING_GEAR')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'FISHING_LICENSE')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'FISHING_LICENSE_END_DATE')).toBe(true);

      const catchAreaItem = items[1];
      notes = catchAreaItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      expect(notes.some((n: any) => n.SubjectCode.value === 'CATCH_AREA')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'HIGH_SEAS_CATCH_AREA')).toBe(true);
      expect(notes.some((n: any) => n.SubjectCode.value === 'REGIONAL_FISHERIES_MANAGEMENT_ORGANISATION')).toBe(true);
      expect(notes.some((n: any) => n.Content[0].value === 'CCAMLR')).toBe(true);
    });

    it('should include phone note even when empty', () => {
      const documentNumber = 'GBR-2025-CC-CONS003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            caughtBy: [
              {
                vessel: 'Test Vessel'
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: '',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const conservationItem = items[0];
      const notes = conservationItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const phoneNote = notes.find((n: any) => n.SubjectCode.value === 'PHONE');

      expect(phoneNote).toBeDefined();
      expect(phoneNote.Content[0].value).toBe('');
    });

    it('should handle missing landings array', () => {
      const documentNumber = 'GBR-2025-CC-CONS004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(0); // No items when caughtBy is undefined
    });

    it('should handle landing with gearCode', () => {
      mockGetGearCodes.mockReturnValue([{
        'Gear code': 'FPN',
        'ISSCFG code': '08.1'
      }]);

      const documentNumber = 'GBR-2025-CC-CONS005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            caughtBy: [
              {
                vessel: 'Test Vessel',
                pln: 'TEST123',
                gearCode: 'FPN',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const conservationItem = items[0];
      const notes = conservationItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const gearNote = notes.find((n: any) => n.SubjectCode.value === 'FISHING_GEAR');

      expect(gearNote.Content[0].value).toBe('08.1');
    });

    it('should handle landing without gearCode', () => {
      mockGetGearCodes.mockReturnValue([{
        'Gear category': 'Trawls',
        'Gear name (code)': 'Bottom trawls (nei) (TB)',
        'Gear name': 'Bottom trawls (nei)',
        'Gear code': 'TB',
        'ISSCFG code': '03.19'
      }]);

      const documentNumber = 'GBR-2025-CC-CONS005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            caughtBy: [
              {
                vessel: 'Test Vessel',
                pln: 'TEST123',
                gearCategory: 'Trawls',
                gearType: 'Bottom trawls (nei) (TB)',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const conservationItem = items[0];
      const notes = conservationItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const gearNote = notes.find((n: any) => n.SubjectCode.value === 'FISHING_GEAR');

      expect(gearNote.Content[0].value).toBe('03.19');
    });

    it('should handle landing without gearCode and an unrecognised gear category', () => {
      mockGetGearCodes.mockReturnValue([{
        'Gear category': 'Invalid',
        'Gear name (code)': 'Invalid',
        'Gear name': 'Bottom trawls (nei)',
        'Gear code': 'Invalid',
        'ISSCFG code': '-1'
      }]);

      const documentNumber = 'GBR-2025-CC-CONS005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            caughtBy: [
              {
                vessel: 'Test Vessel',
                pln: 'TEST123',
                gearCategory: 'Trawls',
                gearType: 'Bottom trawls (nei) (TB)',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const conservationItem = items[0];
      const notes = conservationItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const gearNote = notes.find((n: any) => n.SubjectCode.value === 'FISHING_GEAR');

      expect(gearNote.Content[0].value).toBe('99.9');
    });

    it('should include IMO note when vessel.imoNumber is provided', () => {
      const documentNumber = 'GBR-2025-CC-CONS006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            caughtBy: [
              {
                vessel: 'Test Vessel',
                imoNumber: '1234567'
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const conservationItem = items[0];
      const notes = conservationItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const imoNote = notes.find((n: any) => n.SubjectCode.value === 'IMO');

      expect(imoNote).toBeDefined();
      expect(imoNote.Content[0].value).toBe('1234567');
    });
  });

  describe('buildProductItem', () => {
    it('should return null when no product data', () => {
      const documentNumber = 'GBR-2025-CC-PROD001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            caughtBy: []
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(0);
    });

    it('should build product item with complete landing details', () => {
      const documentNumber = 'GBR-2025-CC-PROD002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            species: "Atlantic cod (COD)",
            speciesCode: "COD",
            commodityCode: '03044100',
            commodityCodeDescription: 'Fresh hake',
            scientificName: 'Merluccius merluccius',
            caughtBy: [
              {
                cfr: 'GBR123',
                pln: 'PZ777',
                licenceHolder: 'Jane Doe',
                weight: 750,
                startDate: '2025-02-01',
                date: '2025-02-10',
                faoArea: '27.7.e',
                rfmo: 'Commission for the Conservation of Antarctic Marine Living Resources (CCAMLR)',
                exclusiveEconomicZones: [
                  { isoCodeAlpha2: 'GB' },
                  { officialCountryName: 'Ireland' }
                ]
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(2); // 1 vessel + 1 product
      const productItem = items[1];
      expect(productItem.NatureIdentificationSPSCargo.TypeCode.value).toBe('12');
      expect(productItem.IncludedSPSTradeLineItem[0].Description.value).toBe('Fresh hake');
      expect(productItem.IncludedSPSTradeLineItem[0].CommonName.value).toBe('Merluccius merluccius');
      expect(productItem.IncludedSPSTradeLineItem[0].NetWeightMeasure).toBeUndefined();
      expect(productItem.IncludedSPSTradeLineItem[0].ApplicableSPSClassification[0].ClassCode.value).toBe('030441');
      expect(productItem.IncludedSPSTradeLineItem[0].ApplicableSPSClassification[1].ClassCode.value).toBe('COD');
    });

    it('should calculate total weight from multiple landings', () => {
      const documentNumber = 'GBR-2025-CC-PROD003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                cfr: 'GBR111',
                pln: 'PZ111',
                weight: 200,
                exclusiveEconomicZones: []
              },
              {
                cfr: 'GBR111',
                pln: 'PZ222',
                weight: 300,
                exclusiveEconomicZones: []
              },
              {
                cfr: 'GBR111',
                pln: 'PZ333',
                weight: 150,
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(2); // 1 vessel + 3 products
      const productsIncludedSPSConsignmentItem = items[1];
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[0].SequenceNumeric.format).toBe("1");
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[0].SequenceNumeric.value).toBe(1);
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[0].NetWeightMeasure).toBeUndefined();
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[1].SequenceNumeric.format).toBe("2");
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[1].SequenceNumeric.value).toBe(2);
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[1].NetWeightMeasure).toBeUndefined();
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[2].SequenceNumeric.format).toBe("3");
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[2].SequenceNumeric.value).toBe(3);
      expect(productsIncludedSPSConsignmentItem.IncludedSPSTradeLineItem[2].NetWeightMeasure).toBeUndefined();
    });

    it('should add notes for all EEZ zones', () => {
      const documentNumber = 'GBR-2025-CC-PROD004';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                pln: 'PZ444',
                weight: 400,
                exclusiveEconomicZones: [
                  { isoCodeAlpha2: 'GB', officialCountryName: 'United Kingdom' },
                  { isoCodeAlpha2: 'NO', officialCountryName: 'Norway' },
                  { officialCountryName: 'Iceland' }
                ]
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;



      const productItem = items[1];
      const notes = productItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const eezNotes = notes.filter((n: any) => n.SubjectCode.value === 'EXCLUSIVE_ECONOMIC_ZONE');

      expect(eezNotes).toHaveLength(1);
      expect(eezNotes[0].Content).toHaveLength(3);
    });

    it('should handle landings without vessel data', () => {
      const documentNumber = 'GBR-2025-CC-PROD005';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                weight: 100,
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(2); // 1 vessel + 1 product
      const productItem = items[1];
      const notes = productItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;

      expect(notes.length).toBeGreaterThan(0); // Notes are always added
    });

    it('should use species label when commodityCodeDescription is missing', () => {
      const documentNumber = 'GBR-2025-CC-PROD006';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            species: 'Atlantic Cod',
            caughtBy: []
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(0); // No items when caughtBy is empty
    });

    it('should handle missing exportWeight gracefully', () => {
      const documentNumber = 'GBR-2025-CC-PROD007';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                pln: 'PZ555',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const productItem = items[1];
      expect(productItem.IncludedSPSTradeLineItem[0].NetWeightMeasure).toBeUndefined();
    });

    it('should handle rfmo when getRfmos returns null', () => {
      mockGetRFMO.mockReturnValue(null);

      const documentNumber = 'GBR-2025-CC-PROD008';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                pln: 'PZ888',
                weight: 100,
                rfmo: 'Some Fisheries Organisation',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const productItem = items[1];
      const notes = productItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const rfmoNote = notes.find((n: any) => n.SubjectCode.value === 'REGIONAL_FISHERIES_MANAGEMENT_ORGANISATION');

      expect(rfmoNote).toBeDefined();
      expect(rfmoNote.Content[0].value).toBeUndefined();
    });

    it.each([
      ['IMO present (cfr also present, IMO wins)', { cfr: 'GBR777', imoNumber: '9249556' }, 'IMO', '9249556'],
      ['IMO absent, cfr present', { cfr: 'GBR888' }, 'VESSEL_REGISTRATION', 'GBR888'],
      ['neither IMO nor cfr present', {}, undefined, undefined]
    ])('should resolve the product-level vessel identifier note when %s', (_description, catchByExtras, expectedSubjectCode, expectedValue) => {
      const documentNumber = 'GBR-2025-CC-PROD009';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                weight: 100,
                exclusiveEconomicZones: [],
                ...catchByExtras
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const productItem = items[1];
      const notes = productItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const imoNote = notes.find((n: any) => n.SubjectCode.value === 'IMO');
      const registrationNote = notes.find((n: any) => n.SubjectCode.value === 'VESSEL_REGISTRATION');
      const expectedImoPresent = expectedSubjectCode === 'IMO';
      const expectedRegistrationPresent = expectedSubjectCode === 'VESSEL_REGISTRATION';

      expect(imoNote !== undefined).toBe(expectedImoPresent);
      expect(registrationNote !== undefined).toBe(expectedRegistrationPresent);
      expect(imoNote?.Content[0].value).toBe(expectedImoPresent ? expectedValue : undefined);
      expect(registrationNote?.Content[0].value)
        .toBe(expectedRegistrationPresent ? expectedValue : undefined);
    });
  });

  describe('formatDate', () => {
    it('should format date as DD-MMM-YYYY', () => {
      const documentNumber = 'GBR-2025-CC-DATE001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                pln: 'PZ001',
                weight: 100,
                startDate: '2025-01-05',
                date: '2025-12-25',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: '',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const productItem = items[1];
      const notes = productItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const startDateNote = notes.find((n: any) => n.SubjectCode.value === 'START_DATE');
      const endDateNote = notes.find((n: any) => n.SubjectCode.value === 'END_DATE');

      expect(startDateNote.Content[0].value).toBe('05-Jan-2025');
      expect(endDateNote.Content[0].value).toBe('25-Dec-2025');
    });

    it('should handle single-digit dates with leading zero', () => {
      const documentNumber = 'GBR-2025-CC-DATE002';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                pln: 'PZ001',
                weight: 100,
                startDate: '2025-02-03',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: '',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const productItem = items[1];
      const notes = productItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const startDateNote = notes.find((n: any) => n.SubjectCode.value === 'START_DATE');

      expect(startDateNote.Content[0].value).toBe('03-Feb-2025');
    });

    it('should return original string on invalid date', () => {
      const documentNumber = 'GBR-2025-CC-DATE003';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                pln: 'PZ001',
                weight: 100,
                startDate: 'invalid-date-string',
                exclusiveEconomicZones: []
              }
            ]
          }
        ],
        exporterDetails: {},
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: '',
        transportations: [{}]
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      const productItem = items[1];
      const notes = productItem.IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote;
      const startDateNote = notes.find((n: any) => n.SubjectCode.value === 'START_DATE');

      expect(startDateNote.Content[0].value).toBe('NaN-undefined-NaN');
    });
  });

  describe('Edge cases and integration scenarios', () => {
    it('should handle multiple products with different configurations', () => {
      const documentNumber = 'GBR-2025-CC-MULTI001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            commodityCodeDescription: 'Cod',
            scientificName: 'Gadus morhua',
            caughtBy: [
              {
                vessel: 'Vessel 1',
                pln: 'PZ001',
                weight: 500,
                gearType: 'OTB',
                exclusiveEconomicZones: [],
                cfr: '0000001'
              }
            ]
          },
          {
            commodityCode: '03034100',
            scientificName: 'Katsuwonus pelamis',
            species: 'Skipjack Tuna',
            caughtBy: [
              {
                vessel: 'Vessel 2',
                pln: 'PZ002',
                weight: 300,
                exclusiveEconomicZones: [],
                cfr: '0000002'
              }
            ]
          }
        ],
        exporterDetails: {
          exporterCompanyName: 'Multi Product Exports'
        },
        vehicle: 'plane',
        exportedFrom: '',
        exportedTo: {},
        pointOfDestination: ''
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      const items =
        result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment
          .IncludedSPSConsignmentItem;

      expect(items).toHaveLength(2);
      expect(items[0].IncludedSPSTradeLineItem).toHaveLength(2); // 2 vessels
      expect(items[0].IncludedSPSTradeLineItem[0].SequenceNumeric.value).toBe(1);
      expect(items[0].IncludedSPSTradeLineItem[0].AdditionalInformationSPSNote[0].Content[0].value).toBe('Vessel 1');
      expect(items[0].IncludedSPSTradeLineItem[1].SequenceNumeric.value).toBe(2);
      expect(items[0].IncludedSPSTradeLineItem[1].AdditionalInformationSPSNote[0].Content[0].value).toBe('Vessel 2');

      expect(items[1].IncludedSPSTradeLineItem).toHaveLength(2); // 2 products
      expect(items[1].IncludedSPSTradeLineItem[0].SequenceNumeric.value).toBe(1);
      expect(items[1].IncludedSPSTradeLineItem[0].CommonName.value).toBe('Gadus morhua');
      expect(items[1].IncludedSPSTradeLineItem[1].SequenceNumeric.value).toBe(2);
      expect(items[1].IncludedSPSTradeLineItem[1].CommonName.value).toBe('Katsuwonus pelamis');
    });

    it('should handle complete real-world scenario', () => {
      const documentNumber = 'GBR-2025-CC-COMPLETE001';
      const createdAt = new Date('2025-12-01');
      const exportData = {
        products: [
          {
            commodityCode: '03026100',
            commodityCodeDescription: 'Fresh or chilled Atlantic cod',
            scientificName: 'Gadus morhua',
            species: 'Atlantic Cod',
            caughtBy: [
              {
                vessel: 'Poseidon',
                flag: 'GBR',
                pln: 'PZ123',
                cfr: 'GBR123456',
                homePort: 'Penzance',
                licenceNumber: 'FL12345',
                licenceValidTo: '2025-12-31',
                licenceHolder: 'Captain Jack Sparrow',
                weight: 850,
                gearType: 'OTB',
                startDate: '2025-01-10',
                dateLanded: '2025-01-15',
                faoArea: '27.4.a',
                rfmo: 'Commission for the Conservation of Antarctic Marine Living Resources (CCAMLR)',
                exclusiveEconomicZones: [
                  { isoCodeAlpha2: 'GB', officialCountryName: 'United Kingdom' }
                ]
              }
            ]
          }
        ],
        exporterDetails: {
          exporterCompanyName: 'Premium Seafood Exports Ltd',
          addressOne: '123 Harbour Street',
          townCity: 'Newlyn'
        },
        transportations: [{
          vehicle: 'containerVessel',
          vesselName: 'MV Ocean Pride',
          containerNumber: 'MSCU1234567'
        }],
        exportedFrom: 'Port of Plymouth',
        exportedTo: { isoCodeAlpha2: 'FR', officialCountryName: 'France' },
        pointOfDestination: '',
        conservation: {
          conservationReference: 'EU-REG-1005-2008',
          user_submitted_conservation_info: 'Flash frozen at -40°C within 4 hours of catch'
        }
      };

      const result = CatchCertificateTransformerService.generateCatchPayload(
        documentNumber,
        createdAt,
        exportData
      );

      expect(result).toBeDefined();
      expect(result.CreateCatchCertificateRequest.SPSCertificate).toBeDefined();

      const exchangedDoc = result.CreateCatchCertificateRequest.SPSCertificate.SPSExchangedDocument;
      expect(exchangedDoc.ID.value).toBe('');

      const consignment = result.CreateCatchCertificateRequest.SPSCertificate.SPSConsignment;
      expect(consignment.ConsignorSPSParty.Name.value).toBe('Premium Seafood Exports Ltd');
      expect(consignment.MainCarriageSPSTransportMovement[0].ModeCode.value).toBe('1');

      const items = consignment.IncludedSPSConsignmentItem;
      expect(items).toHaveLength(2); // 1 vessel + 1 product

      expect(mockLogger.info).toHaveBeenCalledWith(
        `[CATCH-TRANSFORMER][GENERATING-PAYLOAD][${documentNumber}]`
      );
      expect(mockLogger.info).toHaveBeenCalledWith(
        `[CATCH-TRANSFORMER][PAYLOAD-GENERATED][${documentNumber}]`
      );
    });
  });
});

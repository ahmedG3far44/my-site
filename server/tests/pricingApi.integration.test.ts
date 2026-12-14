import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { PricingConfig } from '../src/models/PricingConfig';
import { Quotation } from '../src/models/Quotation';
import { ExchangeRateCache } from '../src/models/ExchangeRateCache';
import { DEFAULT_PRICING_CONFIG } from '../src/services/pricingEngine.service';
import { signAccessToken } from '../src/utils/jwt';

interface StoredConfigDoc {
  _id: string;
  singletonKey: 'global';
  catalogVersion: number;
  baseHourlyRateUsd: number;
  baseCurrency: 'USD';
  productiveHoursPerDay: number;
  workingDaysPerWeek: number;
  pricingSettingsUpdatedAt: Date;
  lastUpdatedBy: { adminId: string; name: string; email: string };
  egyptDiscountPercent: number;
  regionalDiscountEnabled: boolean;
  cacheDurationHours: number;
  disclaimerText: string;
  projectTypes: typeof DEFAULT_PRICING_CONFIG.projectTypes;
  features: typeof DEFAULT_PRICING_CONFIG.features;
  integrations: typeof DEFAULT_PRICING_CONFIG.integrations;
  complexityLevels: typeof DEFAULT_PRICING_CONFIG.complexityLevels;
  scaleLevels: typeof DEFAULT_PRICING_CONFIG.scaleLevels;
  extraServices: typeof DEFAULT_PRICING_CONFIG.extraServices;
  currencies: typeof DEFAULT_PRICING_CONFIG.currencies;
  countries: typeof DEFAULT_PRICING_CONFIG.countries;
  createdAt: Date;
  updatedAt: Date;
}

describe('Dynamic Hourly Rate API Integration (Auth, Validation, Public Sync & Quote Immutability)', () => {
  let server: http.Server;
  let baseUrl: string;

  // In-memory store backing Mongoose model stubs so tests run deterministically without requiring live MongoDB
  let configStore: StoredConfigDoc[] = [];
  let quotationStore: Record<string, unknown>[] = [];
  let quoteCounter = 0;

  // Save original methods to restore cleanly after suite
  const origConfigFind = PricingConfig.find;
  const origConfigFindOne = PricingConfig.findOne;
  const origConfigFindById = PricingConfig.findById;
  const origConfigCreate = PricingConfig.create;
  const origConfigFindOneAndUpdate = PricingConfig.findOneAndUpdate;
  const origConfigDeleteMany = PricingConfig.deleteMany;
  const origConfigCollectionFindOne = PricingConfig.collection.findOne;
  const origConfigCollectionUpdateOne = PricingConfig.collection.updateOne;

  const origQuotationCreate = Quotation.create;
  const origQuotationFind = Quotation.find;
  const origQuotationFindOne = Quotation.findOne;
  const origQuotationFindById = Quotation.findById;
  const origQuotationFindByIdAndUpdate = Quotation.findByIdAndUpdate;
  const origQuotationAggregate = Quotation.aggregate;

  const origExchangeFindOne = ExchangeRateCache.findOne;

  const adminToken = signAccessToken({
    sub: 'admin-001',
    email: 'admin@terminal.dev',
    name: 'Ahmed Admin',
    role: 'admin',
  });

  const editorToken = signAccessToken({
    sub: 'editor-002',
    email: 'editor@terminal.dev',
    name: 'Regular Editor',
    role: 'editor',
  });

  function clone<T>(val: T): T {
    return structuredClone(val);
  }

  function resetStores(): void {
    const now = new Date('2026-12-14T10:00:00.000Z');
    configStore = [
      {
        _id: 'pricing-global-1',
        ...clone(DEFAULT_PRICING_CONFIG),
        pricingSettingsUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ];
    quotationStore = [];
    quoteCounter = 0;
  }

  before(async () => {
    // Stub PricingConfig model methods
    (PricingConfig as unknown as Record<string, unknown>).find = () => ({
      sort: async () => configStore.map((doc) => clone(doc)),
    });
    (PricingConfig as unknown as Record<string, unknown>).findOne = async (
      query?: Record<string, unknown>
    ) => {
      if (!query || Object.keys(query).length === 0) {
        return configStore[0] ? clone(configStore[0]) : null;
      }
      const match = configStore.find((d) =>
        Object.entries(query).every(([k, v]) => (d as unknown as Record<string, unknown>)[k] === v)
      );
      return match ? clone(match) : null;
    };
    (PricingConfig as unknown as Record<string, unknown>).findById = async (id: string) => {
      const match = configStore.find((d) => d._id === id);
      return match ? clone(match) : null;
    };
    (PricingConfig as unknown as Record<string, unknown>).create = async (
      payload: Record<string, unknown>
    ) => {
      const now = new Date();
      const doc = {
        _id: `pricing-global-${configStore.length + 1}`,
        ...clone(DEFAULT_PRICING_CONFIG),
        ...clone(payload),
        createdAt: now,
        updatedAt: now,
      } as StoredConfigDoc;
      configStore.push(doc);
      return clone(doc);
    };
    (PricingConfig as unknown as Record<string, unknown>).findOneAndUpdate = async (
      filter: Record<string, unknown>,
      update: { $set?: Record<string, unknown> } & Record<string, unknown>
    ) => {
      const idx = configStore.findIndex((d) =>
        Object.entries(filter).every(([k, v]) => (d as unknown as Record<string, unknown>)[k] === v)
      );
      if (idx === -1) return null;
      const patch = update.$set || update;
      configStore[idx] = {
        ...configStore[idx],
        ...clone(patch),
        updatedAt: new Date(),
      } as StoredConfigDoc;
      return clone(configStore[idx]);
    };
    (PricingConfig as unknown as Record<string, unknown>).deleteMany = async () => ({
      deletedCount: 0,
    });
    PricingConfig.collection.findOne = (async (filter: Record<string, unknown>) => {
      const match = configStore.find((d) => d._id === filter._id);
      return match ? clone(match) : null;
    }) as typeof PricingConfig.collection.findOne;
    PricingConfig.collection.updateOne = (async (
      filter: Record<string, unknown>,
      update: { $set?: Record<string, unknown> }
    ) => {
      const idx = configStore.findIndex((d) => d._id === filter._id);
      if (idx !== -1 && update.$set) {
        configStore[idx] = { ...configStore[idx], ...clone(update.$set) } as StoredConfigDoc;
      }
      return { acknowledged: true, matchedCount: 1, modifiedCount: 1, upsertedCount: 0, upsertedId: null };
    }) as unknown as typeof PricingConfig.collection.updateOne;

    // Stub Quotation model methods
    (Quotation as unknown as Record<string, unknown>).create = async (
      payload: Record<string, unknown>
    ) => {
      const now = new Date();
      const doc = {
        _id: `quote-${++quoteCounter}`,
        ...clone(payload),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      quotationStore.push(doc);
      return clone(doc);
    };
    (Quotation as unknown as Record<string, unknown>).find = (filter?: Record<string, unknown>) => ({
      sort: async () =>
        quotationStore
          .filter((q) =>
            !filter || Object.keys(filter).length === 0
              ? true
              : Object.entries(filter).every(([k, v]) => q[k] === v)
          )
          .map((q) => clone(q)),
    });
    (Quotation as unknown as Record<string, unknown>).findOne = async (
      filter?: Record<string, unknown>
    ) => {
      const match = quotationStore.find((q) =>
        !filter || Object.keys(filter).length === 0
          ? true
          : Object.entries(filter).every(([k, v]) => q[k] === v)
      );
      return match ? clone(match) : null;
    };
    (Quotation as unknown as Record<string, unknown>).findById = async (id: string) => {
      const match = quotationStore.find((q) => q._id === id);
      return match ? clone(match) : null;
    };
    (Quotation as unknown as Record<string, unknown>).findByIdAndUpdate = async (
      id: string,
      update: { $set?: Record<string, unknown> } & Record<string, unknown>
    ) => {
      const idx = quotationStore.findIndex((q) => q._id === id);
      if (idx === -1) return null;
      const patch = update.$set || update;
      quotationStore[idx] = {
        ...quotationStore[idx],
        ...clone(patch),
        updatedAt: new Date().toISOString(),
      };
      return clone(quotationStore[idx]);
    };
    (Quotation as unknown as Record<string, unknown>).aggregate = async () => {
      const map = new Map<string, number>();
      for (const q of quotationStore) {
        const st = String(q.status || 'pending');
        map.set(st, (map.get(st) || 0) + 1);
      }
      return Array.from(map.entries()).map(([_id, count]) => ({ _id, count }));
    };

    // Stub ExchangeRateCache so currency conversion uses deterministic fresh rates (no external HTTP calls)
    (ExchangeRateCache as unknown as Record<string, unknown>).findOne = () => ({
      lean: async () => ({
        baseCurrency: 'USD',
        rates: { USD: 1, EGP: 50, AED: 3.6725, SAR: 3.75, QAR: 3.64, KWD: 0.307, BHD: 0.376, OMR: 0.385 },
        provider: 'test-cache',
        fetchedAt: new Date(),
        providerUpdatedAt: new Date().toUTCString(),
        lastError: '',
      }),
    });

    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  beforeEach(() => {
    resetStores();
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });

    // Restore original Mongoose methods
    PricingConfig.find = origConfigFind;
    PricingConfig.findOne = origConfigFindOne;
    PricingConfig.findById = origConfigFindById;
    PricingConfig.create = origConfigCreate;
    PricingConfig.findOneAndUpdate = origConfigFindOneAndUpdate;
    PricingConfig.deleteMany = origConfigDeleteMany;
    PricingConfig.collection.findOne = origConfigCollectionFindOne;
    PricingConfig.collection.updateOne = origConfigCollectionUpdateOne;

    Quotation.create = origQuotationCreate;
    Quotation.find = origQuotationFind;
    Quotation.findOne = origQuotationFindOne;
    Quotation.findById = origQuotationFindById;
    Quotation.findByIdAndUpdate = origQuotationFindByIdAndUpdate;
    Quotation.aggregate = origQuotationAggregate;
    ExchangeRateCache.findOne = origExchangeFindOne;
  });

  it('blocks unauthenticated and non-admin users from accessing or modifying pricing settings', async () => {
    // Unauthenticated GET -> 401
    const unauthGet = await fetch(`${baseUrl}/api/pricing/settings`);
    assert.equal(unauthGet.status, 401);

    // Unauthenticated PUT -> 401
    const unauthPut = await fetch(`${baseUrl}/api/pricing/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseHourlyRateUsd: 25,
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }),
    });
    assert.equal(unauthPut.status, 401);

    // Unauthenticated Reset -> 401
    const unauthReset = await fetch(`${baseUrl}/api/pricing/settings/reset`, {
      method: 'POST',
    });
    assert.equal(unauthReset.status, 401);

    // Non-admin (editor role) PUT -> 403
    const editorPut = await fetch(`${baseUrl}/api/pricing/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${editorToken}`,
      },
      body: JSON.stringify({
        baseHourlyRateUsd: 25,
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }),
    });
    assert.equal(editorPut.status, 403);

    // Verify stored hourly rate was NOT changed
    assert.equal(configStore[0].baseHourlyRateUsd, 8);
  });

  it('exposes only active public pricing configuration on public endpoints (no admin audit info)', async () => {
    const res = await fetch(`${baseUrl}/api/pricing/settings/public`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { success: boolean; data: Record<string, unknown> };
    assert.equal(body.success, true);
    assert.equal(body.data.baseHourlyRateUsd, 8);
    assert.equal(body.data.baseCurrency, 'USD');
    assert.equal(body.data.productiveHoursPerDay, 6);
    assert.equal(body.data.workingDaysPerWeek, 5);
    assert.equal('lastUpdatedBy' in body.data, false);
  });

  it('validates and rejects zero, negative, and invalid hourly rates on PUT /api/pricing/settings', async () => {
    for (const invalidRate of [0, -10, -0.01, 'not-a-number', 50000]) {
      const res = await fetch(`${baseUrl}/api/pricing/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          baseHourlyRateUsd: invalidRate,
          baseCurrency: 'USD',
          productiveHoursPerDay: 6,
          workingDaysPerWeek: 5,
        }),
      });
      assert.equal(res.status, 400);
      const body = (await res.json()) as { code: string };
      assert.equal(body.code, 'VALIDATION_ERROR');
    }

    assert.equal(configStore[0].baseHourlyRateUsd, 8);
  });

  it('persists admin hourly rate updates, tracks modifying admin, maintains single global record, and updates public estimates & currency conversion', async () => {
    // 1. Admin updates hourly rate from $8 -> $15/hr
    const updateRes = await fetch(`${baseUrl}/api/pricing/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        baseHourlyRateUsd: 15,
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }),
    });
    assert.equal(updateRes.status, 200);
    const updateBody = (await updateRes.json()) as {
      success: boolean;
      data: {
        baseHourlyRateUsd: number;
        lastUpdatedBy: { adminId: string; name: string; email: string };
        pricingSettingsUpdatedAt: string;
      };
    };
    assert.equal(updateBody.data.baseHourlyRateUsd, 15);
    assert.equal(updateBody.data.lastUpdatedBy.email, 'admin@terminal.dev');
    assert.equal(updateBody.data.lastUpdatedBy.name, 'Ahmed Admin');
    assert.ok(updateBody.data.pricingSettingsUpdatedAt);

    // Strictly one global pricing config record
    assert.equal(configStore.length, 1);

    // 2. Verify persistence on subsequent GET /api/pricing/settings
    const getRes = await fetch(`${baseUrl}/api/pricing/settings`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as { data: { baseHourlyRateUsd: number } };
    assert.equal(getBody.data.baseHourlyRateUsd, 15);

    // 3. Public catalog exposes updated rate & dynamically recalculated item USD prices
    const catalogRes = await fetch(`${baseUrl}/api/pricing/catalog`);
    assert.equal(catalogRes.status, 200);
    const catalogBody = (await catalogRes.json()) as {
      data: {
        pricingSettings: { baseHourlyRateUsd: number };
        projectTypes: Array<{ id: string; estimatedHours: number; priceUsd: number }>;
      };
    };
    assert.equal(catalogBody.data.pricingSettings.baseHourlyRateUsd, 15);
    const landingPage = catalogBody.data.projectTypes.find((p) => p.id === 'landing-page');
    assert.ok(landingPage);
    assert.equal(landingPage.estimatedHours, 18);
    assert.equal(landingPage.priceUsd, 270); // 18 * $15

    // 4. Public calculator uses $15/hr for USD & EGP conversion (100 hrs = $1,500 -> 75,000 EGP -> -25% = 56,250 EGP)
    const calcRes = await fetch(`${baseUrl}/api/pricing/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        countryCode: 'EG',
        projectTypeId: 'ecommerce-store', // 84h
        featureIds: [],
        integrationIds: ['email-whatsapp', 'payment-gateway'], // 6h + 10h = 16h -> 100h total
        complexityId: 'standard',
        scaleId: 'mvp',
        extraServiceIds: [],
      }),
    });
    assert.equal(calcRes.status, 200);
    const calcBody = (await calcRes.json()) as {
      data: {
        pricingSnapshot: { hourlyRateUsd: number };
        effortEstimate: { totalEstimatedHours: number };
        usdBreakdown: { subtotalUsd: number };
        conversion: { convertedPrice: number; finalPrice: number };
      };
    };
    assert.equal(calcBody.data.pricingSnapshot.hourlyRateUsd, 15);
    assert.equal(calcBody.data.effortEstimate.totalEstimatedHours, 100);
    assert.equal(calcBody.data.usdBreakdown.subtotalUsd, 1500);
    assert.equal(calcBody.data.conversion.convertedPrice, 75000);
    assert.equal(calcBody.data.conversion.finalPrice, 56250);

    // 5. Admin resets to default ($8/hr, USD, 6h/day, 5d/week)
    const resetRes = await fetch(`${baseUrl}/api/pricing/settings/reset`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(resetRes.status, 200);
    const resetBody = (await resetRes.json()) as {
      data: {
        baseHourlyRateUsd: number;
        productiveHoursPerDay: number;
        workingDaysPerWeek: number;
      };
    };
    assert.equal(resetBody.data.baseHourlyRateUsd, 8);
    assert.equal(resetBody.data.productiveHoursPerDay, 6);
    assert.equal(resetBody.data.workingDaysPerWeek, 5);
  });

  it('preserves original hourly rate and pricing snapshot on existing submitted quotes when admin changes the rate', async () => {
    const scopePayload = {
      countryCode: 'OTHER',
      projectTypeId: 'ecommerce-store', // 84h
      featureIds: [],
      integrationIds: ['email-whatsapp', 'payment-gateway'], // 16h -> total 100h
      complexityId: 'standard',
      scaleId: 'mvp',
      extraServiceIds: [],
      clientName: 'Sarah Client',
      clientEmail: 'sarah@example.com',
      disclaimerAcknowledged: true,
    };

    // 1. Submit Quote #1 at initial $8/hr -> $800 USD
    const q1Res = await fetch(`${baseUrl}/api/quotations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scopePayload),
    });
    assert.equal(q1Res.status, 201);
    const q1Body = (await q1Res.json()) as {
      data: {
        _id: string;
        pricingSnapshot: { hourlyRateUsd: number };
        effortEstimate: { totalEstimatedHours: number };
        usdBreakdown: { subtotalUsd: number };
        conversion: { finalPrice: number };
      };
    };
    assert.equal(q1Body.data.pricingSnapshot.hourlyRateUsd, 8);
    assert.equal(q1Body.data.effortEstimate.totalEstimatedHours, 100);
    assert.equal(q1Body.data.usdBreakdown.subtotalUsd, 800);
    assert.equal(q1Body.data.conversion.finalPrice, 800);

    // 2. Admin updates hourly rate to $20/hr
    const updateRes = await fetch(`${baseUrl}/api/pricing/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        baseHourlyRateUsd: 20,
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }),
    });
    assert.equal(updateRes.status, 200);

    // 3. Submit Quote #2 with identical scope at $20/hr -> $2,000 USD
    const q2Res = await fetch(`${baseUrl}/api/quotations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...scopePayload, clientName: 'New Client' }),
    });
    assert.equal(q2Res.status, 201);
    const q2Body = (await q2Res.json()) as {
      data: {
        _id: string;
        pricingSnapshot: { hourlyRateUsd: number };
        effortEstimate: { totalEstimatedHours: number };
        usdBreakdown: { subtotalUsd: number };
        conversion: { finalPrice: number };
      };
    };
    assert.equal(q2Body.data.pricingSnapshot.hourlyRateUsd, 20);
    assert.equal(q2Body.data.effortEstimate.totalEstimatedHours, 100);
    assert.equal(q2Body.data.usdBreakdown.subtotalUsd, 2000);
    assert.equal(q2Body.data.conversion.finalPrice, 2000);

    // 4. Verify via Admin GET /api/quotations that Quote #1 retained its original $8/hr snapshot & $800 price
    const listRes = await fetch(`${baseUrl}/api/quotations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as {
      data: Array<{
        _id: string;
        pricingSnapshot: { hourlyRateUsd: number };
        usdBreakdown: { subtotalUsd: number };
        conversion: { finalPrice: number };
      }>;
    };
    const persistedQ1 = listBody.data.find((q) => q._id === q1Body.data._id);
    const persistedQ2 = listBody.data.find((q) => q._id === q2Body.data._id);

    assert.ok(persistedQ1);
    assert.ok(persistedQ2);
    assert.equal(persistedQ1.pricingSnapshot.hourlyRateUsd, 8);
    assert.equal(persistedQ1.usdBreakdown.subtotalUsd, 800);
    assert.equal(persistedQ1.conversion.finalPrice, 800);

    assert.equal(persistedQ2.pricingSnapshot.hourlyRateUsd, 20);
    assert.equal(persistedQ2.usdBreakdown.subtotalUsd, 2000);
    assert.equal(persistedQ2.conversion.finalPrice, 2000);
  });

  it('tracks submitted projects publicly by reference ID with delivery progress, countdown, converted item prices, and hides private admin notes', async () => {
    // 1. Unknown reference ID returns 404
    const notFoundRes = await fetch(`${baseUrl}/api/quotations/track/QT-2026-NOPE99`);
    assert.equal(notFoundRes.status, 404);

    // 2. Submit a quote in EGP
    const submitRes = await fetch(`${baseUrl}/api/quotations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        countryCode: 'EG',
        projectTypeId: 'landing-page', // 18h
        featureIds: ['custom-ui-ux'], // 10h
        integrationIds: ['payment-gateway'], // 10h -> total 38h
        complexityId: 'standard',
        scaleId: 'mvp',
        extraServiceIds: [],
        clientName: 'Omar Client',
        clientEmail: 'omar@example.com',
        disclaimerAcknowledged: true,
      }),
    });
    assert.equal(submitRes.status, 201);
    const submitBody = (await submitRes.json()) as {
      data: { _id: string; referenceCode: string };
    };
    const { _id, referenceCode } = submitBody.data;

    // 3. Admin moves project to in_progress (65%), sets expected delivery 2 days from now + internal vs public notes
    const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 - 60 * 1000).toISOString();
    const patchRes = await fetch(`${baseUrl}/api/quotations/${_id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'approved',
        deliveryStage: 'in_progress',
        deliveryProgressPercent: 65,
        expectedDeliveryDate: twoDaysFromNow,
        clientStatusNote: 'Frontend UI is done, wrapping up payment integration.',
        adminNotes: 'SECRET_INTERNAL_MARGIN_NOTE',
      }),
    });
    assert.equal(patchRes.status, 200);

    // 4. Client looks up project via public tracking endpoint (case-insensitive)
    const trackRes = await fetch(
      `${baseUrl}/api/quotations/track/${referenceCode.toLowerCase()}`
    );
    assert.equal(trackRes.status, 200);
    const trackBody = (await trackRes.json()) as {
      success: boolean;
      data: {
        referenceCode: string;
        deliveryStage: string;
        deliveryProgressPercent: number;
        clientStatusNote: string;
        currencyCode: string;
        finalPrice: number;
        orderItems: {
          projectType: { name: string; price: number };
          features: Array<{ name: string; price: number }>;
          integrations: Array<{ name: string; price: number }>;
        };
        timeline: {
          daysLeft: number;
          countdownLabel: string;
          expectedDurationDays: number;
          totalEstimatedHours: number;
        };
        adminNotes?: string;
        reviewedBy?: string;
      };
    };

    assert.equal(trackBody.success, true);
    assert.equal(trackBody.data.referenceCode, referenceCode);
    assert.equal(trackBody.data.deliveryStage, 'in_progress');
    assert.equal(trackBody.data.deliveryProgressPercent, 65);
    assert.equal(
      trackBody.data.clientStatusNote,
      'Frontend UI is done, wrapping up payment integration.'
    );
    assert.equal(trackBody.data.currencyCode, 'EGP');
    assert.equal(trackBody.data.timeline.daysLeft, 2);
    assert.equal(trackBody.data.timeline.countdownLabel, '2 days left');
    assert.equal(trackBody.data.timeline.totalEstimatedHours, 38);
    assert.equal(trackBody.data.orderItems.features.length, 1);
    assert.equal(trackBody.data.orderItems.integrations.length, 1);
    assert.ok(trackBody.data.orderItems.projectType.price > 0);
    // Internal admin fields must NEVER be exposed publicly
    assert.equal('adminNotes' in trackBody.data, false);
    assert.equal('reviewedBy' in trackBody.data, false);
  });
});

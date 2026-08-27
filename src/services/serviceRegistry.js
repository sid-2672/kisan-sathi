import { PMKisanAdapter } from './pmKisanAdapter.js';
import { PMFBYAdapter } from './pmfbyAdapter.js';

export const GovernmentServices = Object.freeze({
  PM_KISAN: PMKisanAdapter,
  CROP_INSURANCE: PMFBYAdapter,
  KCC: { name: 'KCCAdapter', status: 'mock-direction-only' },
  SCHEMES: { name: 'SchemeAdapter', status: 'mock-direction-only' },
  WEATHER: { name: 'WeatherAdapter', status: 'mock-direction-only' }
});

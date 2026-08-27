// Mock adapter contract: replace only with an authorised integration in production.
// Premium math below matches PMFBY's published farmer-share caps (2% Kharif food &
// oilseed crops, 1.5% Rabi food & oilseed crops, 5% annual commercial/horticultural
// crops — the remainder is subsidised by the Central and State governments). See
// pmfby.gov.in. Sum insured is a citizen-entered illustration, not a real policy value.
const PREMIUM_RATES = Object.freeze({
  kharif: { rate: 0.02, labelKey: 'seasonKharif' },
  rabi: { rate: 0.015, labelKey: 'seasonRabi' },
  commercial: { rate: 0.05, labelKey: 'seasonCommercial' }
});

export const pmfbyStatus = Object.freeze({
  service: 'PMFBY',
  policyId: 'PMFBY-DEMO-1187',
  updatedAt: 'Today, 10:14 AM',
  policy: 'Active',
  citizenAction: 'Nothing needed from you',
  owner: 'You — only if your crop is damaged',
  issue: 'Your policy is active for this season. No claim is open.',
  stages: [
    ['Enrolment', 'complete'],
    ['Premium paid', 'complete'],
    ['Policy active', 'current'],
    ['Claim (if any)', 'upcoming'],
    ['Payout (if any)', 'upcoming']
  ],
  next: 'If your crop is damaged by flood, drought, pest/disease or hailstorm, report it here within 72 hours so your claim window stays open.',
  source: 'Synthetic demonstration service data'
});

const CLAIM_STAGE_NAMES = ['Claim filed', 'Local assessment', 'Assessment complete', 'Payout decision'];

export function fileCropClaim({ crop, damageType }) {
  const filedAt = new Date();
  const claimId = `PMFBY-CLAIM-${String(filedAt.getTime()).slice(-5)}`;
  return Object.freeze({
    claimId,
    crop,
    damageType,
    filedAt: filedAt.toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
    stages: CLAIM_STAGE_NAMES.map((name, index) => [name, index === 0 ? 'complete' : index === 1 ? 'current' : 'upcoming']),
    source: 'Synthetic demonstration service data'
  });
}

// Illustrative only: a real premium also depends on the Sum Insured fixed by the
// state government's District Level Technical Committee for that crop, which this
// demo does not simulate.
export function calculatePremium({ sumInsured, season }) {
  const config = PREMIUM_RATES[season] ?? PREMIUM_RATES.kharif;
  const insured = Number.isFinite(sumInsured) && sumInsured > 0 ? sumInsured : 0;
  const farmerShare = Math.round(insured * config.rate);
  return { farmerShare, govtShare: Math.max(insured - farmerShare, 0), ratePercent: config.rate * 100, seasonLabelKey: config.labelKey, sumInsured: insured };
}

export const PMFBYAdapter = Object.freeze({
  getCitizenStatus: (citizenId) => ({ citizenId, service: pmfbyStatus.service }),
  getPolicyStatus: () => ({ policy: pmfbyStatus.policy, issue: pmfbyStatus.issue }),
  getRequiredActions: () => ({ citizenAction: pmfbyStatus.citizenAction, owner: pmfbyStatus.owner }),
  getTimeline: () => ({ stages: pmfbyStatus.stages, next: pmfbyStatus.next }),
  getResolvedStatus: () => pmfbyStatus,
  fileCropClaim,
  calculatePremium
});

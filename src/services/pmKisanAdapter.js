export const pmKisanStatus = Object.freeze({
  service: 'PM-KISAN',
  applicationId: 'PMK-DEMO-2408',
  updatedAt: 'Today, 10:14 AM',
  payment: 'Pending',
  citizenAction: 'Nothing needed from you',
  owner: 'Bank / verification authority',
  issue: 'Bank verification is pending',
  stages: [
    ['Registration', 'complete'],
    ['e-KYC', 'complete'],
    ['Land verification', 'complete'],
    ['Bank verification', 'current'],
    ['Payment', 'upcoming']
  ],
  next: 'When bank verification is completed, your payment will move to processing.',
  source: 'Synthetic demonstration service data'
});

// Mock adapter contract: replace only with an authorised integration in production.
export const PMKisanAdapter = Object.freeze({
  getCitizenStatus: (citizenId) => ({ citizenId, service: pmKisanStatus.service }),
  getApplicationStatus: () => ({ applicationId: pmKisanStatus.applicationId, stages: pmKisanStatus.stages }),
  getPaymentStatus: () => ({ payment: pmKisanStatus.payment, issue: pmKisanStatus.issue }),
  getRequiredActions: () => ({ citizenAction: pmKisanStatus.citizenAction, owner: pmKisanStatus.owner }),
  getTimeline: () => ({ stages: pmKisanStatus.stages, next: pmKisanStatus.next }),
  getResolvedStatus: () => pmKisanStatus
});

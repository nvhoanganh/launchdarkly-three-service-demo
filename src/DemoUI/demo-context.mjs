export function buildDemoContext(body, environment = 'test') {
  const {amount = 1250, userKey} = body;
  if (userKey !== undefined && (typeof userKey !== 'string' || !/^synthetic-[A-Za-z0-9_-]{1,89}$/.test(userKey))) {
    throw new Error('Use a valid synthetic user key.');
  }
  const contacts = {
    'customer@example.com': 'synthetic-customer',
    'payment-tester@example.com': 'synthetic-payment-tester',
    'e2e-v2-tester@example.com': 'synthetic-e2e-v2-tester',
    'risk-tester@example.com': 'synthetic-risk-tester',
    'notification-tester@example.com': 'synthetic-notification-tester'
  };
  if (body.contact !== undefined && !Object.hasOwn(contacts, body.contact)) {
    throw new Error('Choose a valid demo contact.');
  }
  return {
    key: environment === 'prod' && userKey ? userKey : contacts[body.contact] || `synthetic-payments-${amount}`,
    amount,
    combination: [body.paymentsV2, body.riskV2, body.notificationsV2].map(value => value ? '1' : '0').join('')
  };
}

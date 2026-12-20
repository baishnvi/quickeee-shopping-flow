import { describe, expect, it } from 'vitest';
import {
  ALL_BANKS,
  EMPTY_CARD,
  FAIL_UPI_ID,
  NETWORK_LABELS,
  PAYMENT_OPTIONS,
  POPULAR_BANKS,
  SAVED_DEMO_CARDS,
  UPI_APPS,
  bankById,
  cardLast4,
  codCaption,
  createInitialPaymentState,
  describePayment,
  detectCardNetwork,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isCodAllowed,
  isFailureUpiId,
  isPaymentValid,
  luhnCheck,
  normalizeUpiId,
  shouldFailPayment,
  toLastPayment,
  upiAppById,
  validateCard,
  validateCardNumber,
  validateCardholderName,
  validateCvv,
  validateExpiry,
  validateUpiId,
  type PaymentState,
} from '../payment';

const NOW = new Date(2026, 5, 15, 12, 0, 0); // June 2026 — all demo cards are still valid

const basePayment = (overrides: Partial<PaymentState> = {}): PaymentState => ({
  method: 'upi',
  upiApp: null,
  upiId: '',
  card: { ...EMPTY_CARD },
  savedCardId: null,
  bankId: null,
  ...overrides,
});

describe('UPI ID validation', () => {
  it.each(['aarav@okhdfc', 'aarav.sharma@okicici', '9876543210@ybl', 'a_b-1@paytm', 'fail@upi'])(
    'accepts %s',
    (value) => {
      expect(validateUpiId(value)).toBeNull();
    },
  );

  it.each(['', '   '])('asks for a UPI ID when empty (%j)', (value) => {
    expect(validateUpiId(value)).toBe('Enter your UPI ID to pay with this option.');
  });

  it.each(['aarav', '@okhdfc', 'aarav@', 'a@b', 'aarav@o', 'aarav sharma@okhdfc', 'aarav@ok123'])(
    'rejects %s with a helpful format hint',
    (value) => {
      expect(validateUpiId(value)).toBe(
        "That UPI ID doesn't look right. Try a format like aarav@okhdfc.",
      );
    },
  );

  it('normalizes case and whitespace', () => {
    expect(normalizeUpiId('  AaRaV@OKHDFC  ')).toBe('aarav@okhdfc');
  });

  it('treats fail@upi as the one mock failure trigger (case-insensitive)', () => {
    expect(FAIL_UPI_ID).toBe('fail@upi');
    expect(isFailureUpiId('fail@upi')).toBe(true);
    expect(isFailureUpiId('  FAIL@UPI ')).toBe(true);
    expect(isFailureUpiId('gpay@upi')).toBe(false);
    expect(isFailureUpiId('fail@okhdfc')).toBe(false);
  });
});

describe('card number helpers', () => {
  it('groups digits in fours and caps at 16 digits', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('4242 4242 4242 4242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('4242-4242-abc')).toBe('4242 4242');
    expect(formatCardNumber('42424242424242429999')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('')).toBe('');
  });

  it('extracts digits and the last four', () => {
    expect(digitsOnly('4242 4242 4242 4242')).toBe('4242424242424242');
    expect(cardLast4('4242 4242 4242 4242')).toBe('4242');
    expect(cardLast4('6070 0000 0000 0002')).toBe('0002');
    expect(cardLast4('')).toBe('');
  });
});

describe('card network detection', () => {
  it.each([
    ['4242 4242 4242 4242', 'visa'],
    ['4', 'visa'],
    ['5555 5555 5555 4444', 'mastercard'],
    ['5100 0000 0000 0000', 'mastercard'],
    ['2221 0000 0000 0000', 'mastercard'],
    ['2720 0000 0000 0000', 'mastercard'],
    ['6070 0000 0000 0002', 'rupay'],
    ['6521 0000 0000 0000', 'rupay'],
    ['8100 0000 0000 0000', 'rupay'],
    ['8200 0000 0000 0000', 'rupay'],
    ['5080 0000 0000 0000', 'rupay'],
  ] as const)('detects %s as %s', (number, network) => {
    expect(detectCardNetwork(number)).toBe(network);
  });

  it('returns null for empty, unknown or unsupported networks', () => {
    expect(detectCardNetwork('')).toBeNull();
    expect(detectCardNetwork('3530 1113 3330 0000')).toBeNull(); // JCB
    expect(detectCardNetwork('2220 0000 0000 0000')).toBeNull();
    expect(detectCardNetwork('2721 0000 0000 0000')).toBeNull();
    expect(detectCardNetwork('5000 0000 0000 0000')).toBeNull();
  });

  it('labels networks for display', () => {
    expect(NETWORK_LABELS).toEqual({ visa: 'Visa', mastercard: 'Mastercard', rupay: 'RuPay' });
  });
});

describe('Luhn check and card validation', () => {
  it.each(['4242424242424242', '5555555555554444', '6070000000000002', '4111111111111111'])(
    'accepts Luhn-valid %s',
    (number) => {
      expect(luhnCheck(number)).toBe(true);
    },
  );

  it('rejects bad check digits and short numbers', () => {
    expect(luhnCheck('4242424242424241')).toBe(false);
    expect(luhnCheck('4242')).toBe(false);
    expect(luhnCheck('')).toBe(false);
  });

  it('validates card number length, checksum and network', () => {
    expect(validateCardNumber('')).toBe('Enter your card number.');
    expect(validateCardNumber('4242 4242')).toBe('Enter the complete 16-digit card number.');
    expect(validateCardNumber('4242 4242 4242 4241')).toBe(
      "This card number doesn't look right. Please check the digits.",
    );
    // 3530 1113 3330 0000 is a Luhn-valid JCB test number, but JCB is not supported.
    expect(validateCardNumber('3530 1113 3330 0000')).toBe(
      'We accept Visa, Mastercard and RuPay cards only.',
    );
    expect(validateCardNumber(SAVED_DEMO_CARDS[0].number)).toBeNull();
    expect(validateCardNumber(SAVED_DEMO_CARDS[1].number)).toBeNull();
    expect(validateCardNumber(SAVED_DEMO_CARDS[2].number)).toBeNull();
  });

  it('formats expiry as MM/YY while typing', () => {
    expect(formatExpiry('1')).toBe('1');
    expect(formatExpiry('12')).toBe('12');
    expect(formatExpiry('123')).toBe('12/3');
    expect(formatExpiry('1234')).toBe('12/34');
    expect(formatExpiry('12/34')).toBe('12/34');
    expect(formatExpiry('1299')).toBe('12/99');
    expect(formatExpiry('abcd')).toBe('');
  });

  it('validates expiry month, completeness and whether the card has expired', () => {
    expect(validateExpiry('', NOW)).toBe('Enter the expiry date.');
    expect(validateExpiry('12', NOW)).toBe('Use MM/YY format, for example 08/30.');
    expect(validateExpiry('13/30', NOW)).toBe("That month doesn't exist. Use 01 to 12.");
    expect(validateExpiry('00/30', NOW)).toBe("That month doesn't exist. Use 01 to 12.");
    expect(validateExpiry('06/26', NOW)).toBeNull(); // valid through the end of June 2026
    expect(validateExpiry('05/26', NOW)).toBe('This card has expired. Try another card.');
    expect(validateExpiry('12/25', NOW)).toBe('This card has expired. Try another card.');
    expect(validateExpiry('12/34', NOW)).toBeNull();
    for (const saved of SAVED_DEMO_CARDS) {
      expect(validateExpiry(saved.expiry, NOW)).toBeNull();
    }
  });

  it('validates CVV as exactly three digits', () => {
    expect(validateCvv('')).toBe('Enter the CVV.');
    expect(validateCvv('12')).toBe('CVV is the 3-digit code on the back of your card.');
    expect(validateCvv('1234')).toBe('CVV is the 3-digit code on the back of your card.');
    expect(validateCvv('12a')).toBe('CVV is the 3-digit code on the back of your card.');
    expect(validateCvv('123')).toBeNull();
  });

  it('validates the cardholder name', () => {
    expect(validateCardholderName('')).toBe('Enter the name on your card.');
    expect(validateCardholderName('A')).toBe('Enter the name as printed on your card.');
    expect(validateCardholderName('A1')).toBe('Enter the name as printed on your card.');
    expect(validateCardholderName('Aarav Sharma')).toBeNull();
    expect(validateCardholderName("Aarav O'Neil-Sharma Jr.")).toBeNull();
  });

  it('validates the whole card form', () => {
    const empty = validateCard(EMPTY_CARD, NOW);
    expect(Object.keys(empty).sort()).toEqual(['cvv', 'expiry', 'name', 'number']);

    const bad = validateCard(
      { number: '4242 4242 4242 4241', expiry: '01/20', cvv: '1', name: '' },
      NOW,
    );
    expect(bad.number).toBe("This card number doesn't look right. Please check the digits.");
    expect(bad.expiry).toBe('This card has expired. Try another card.');
    expect(bad.cvv).toBe('CVV is the 3-digit code on the back of your card.');
    expect(bad.name).toBe('Enter the name on your card.');

    for (const saved of SAVED_DEMO_CARDS) {
      expect(
        validateCard(
          { number: saved.number, expiry: saved.expiry, cvv: saved.cvv, name: saved.name },
          NOW,
        ),
      ).toEqual({});
    }
  });
});

describe('published demo data', () => {
  it('offers three saved demo cards, one per supported network, all valid and masked by last4', () => {
    expect(SAVED_DEMO_CARDS).toHaveLength(3);
    expect(SAVED_DEMO_CARDS.map((card) => card.network).sort()).toEqual([
      'mastercard',
      'rupay',
      'visa',
    ]);
    for (const card of SAVED_DEMO_CARDS) {
      expect(detectCardNetwork(card.number)).toBe(card.network);
      expect(luhnCheck(card.number)).toBe(true);
      expect(card.last4).toBe(cardLast4(card.number));
      expect(card.number.replace(/\D/g, '')).toHaveLength(16);
      expect(card.issuer.length).toBeGreaterThan(2);
    }
  });

  it('offers GPay, PhonePe and Paytm plus a full bank list with quick picks', () => {
    expect(UPI_APPS.map((app) => app.name)).toEqual(['Google Pay', 'PhonePe', 'Paytm']);
    expect(upiAppById('gpay')?.name).toBe('Google Pay');
    expect(upiAppById(undefined)).toBeUndefined();
    expect(POPULAR_BANKS).toHaveLength(4);
    expect(ALL_BANKS.length).toBeGreaterThan(POPULAR_BANKS.length);
    for (const bank of POPULAR_BANKS) {
      expect(ALL_BANKS.some((entry) => entry.id === bank.id)).toBe(true);
    }
    expect(bankById('hdfc')?.name).toBe('HDFC Bank');
    expect(bankById('kotak')?.name).toBe('Kotak Mahindra Bank');
    expect(bankById('nope')).toBeUndefined();
  });

  it('lists all four payment methods', () => {
    expect(PAYMENT_OPTIONS.map((option) => option.id)).toEqual([
      'upi',
      'card',
      'netbanking',
      'cod',
    ]);
  });
});

describe('COD rules', () => {
  it('allows COD only when there are items and the amount is under ₹5,000', () => {
    expect(isCodAllowed(4999)).toBe(true);
    expect(isCodAllowed(0)).toBe(true);
    expect(isCodAllowed(5000)).toBe(false);
    expect(isCodAllowed(4999, false)).toBe(false);
    expect(isCodAllowed(Number.NaN)).toBe(false);
  });

  it('has a caption for both sides of the limit', () => {
    expect(codCaption(4999)).toBe('Pay in cash when your order arrives');
    expect(codCaption(5000)).toBe('COD is unavailable for orders of ₹5,000 or more');
  });
});

describe('checkout payment state', () => {
  it('starts on UPI with nothing filled in for first-time shoppers', () => {
    const state = createInitialPaymentState(null, 1500);
    expect(state).toEqual(basePayment());
    expect(state.method).toBe('upi');
  });

  it('restores the last used method and safe choices only', () => {
    expect(createInitialPaymentState({ method: 'upi', upiApp: 'phonepe' }, 1500)).toMatchObject({
      method: 'upi',
      upiApp: 'phonepe',
      upiId: '',
      card: EMPTY_CARD,
    });
    expect(createInitialPaymentState({ method: 'netbanking', bankId: 'sbi' }, 1500)).toMatchObject({
      method: 'netbanking',
      bankId: 'sbi',
    });
    expect(createInitialPaymentState({ method: 'card' }, 1500)).toMatchObject({
      method: 'card',
      card: EMPTY_CARD,
      savedCardId: null,
    });
  });

  it('falls back to UPI when remembered choices are stale', () => {
    expect(
      createInitialPaymentState({ method: 'upi', upiApp: 'unknown' as never }, 1500),
    ).toMatchObject({ method: 'upi', upiApp: null });
    expect(
      createInitialPaymentState({ method: 'netbanking', bankId: 'ghost-bank' }, 1500),
    ).toMatchObject({ method: 'netbanking', bankId: null });
  });

  it('restores COD only when the order is still under ₹5,000', () => {
    expect(createInitialPaymentState({ method: 'cod' }, 4999).method).toBe('cod');
    expect(createInitialPaymentState({ method: 'cod' }, 5000)).toMatchObject({
      method: 'upi',
      upiApp: null,
    });
    expect(createInitialPaymentState({ method: 'cod' }, 7200).method).toBe('upi');
  });

  it('keeps Pay disabled until the selected method is fully valid', () => {
    // UPI: needs an app or a well-formed UPI ID.
    expect(isPaymentValid(basePayment(), 1500)).toBe(false);
    expect(isPaymentValid(basePayment({ upiId: 'aarav' }), 1500)).toBe(false);
    expect(isPaymentValid(basePayment({ upiId: 'aarav@okhdfc' }), 1500)).toBe(true);
    expect(isPaymentValid(basePayment({ upiId: 'fail@upi' }), 1500)).toBe(true);
    expect(isPaymentValid(basePayment({ upiApp: 'gpay' }), 1500)).toBe(true);

    // Card: every field must pass validation.
    expect(isPaymentValid(basePayment({ method: 'card' }), 1500)).toBe(false);
    expect(
      isPaymentValid(
        basePayment({
          method: 'card',
          card: { number: '4242 4242 4242 4242', expiry: '12/34', cvv: '123', name: 'AARAV' },
        }),
        1500,
      ),
    ).toBe(true);
    expect(
      isPaymentValid(
        basePayment({
          method: 'card',
          card: { number: '4242 4242 4242 4242', expiry: '12/34', cvv: '12', name: 'AARAV' },
        }),
        1500,
      ),
    ).toBe(false);

    // Net banking: a known bank must be selected.
    expect(isPaymentValid(basePayment({ method: 'netbanking' }), 1500)).toBe(false);
    expect(
      isPaymentValid(basePayment({ method: 'netbanking', bankId: 'unknown' }), 1500),
    ).toBe(false);
    expect(isPaymentValid(basePayment({ method: 'netbanking', bankId: 'hdfc' }), 1500)).toBe(true);

    // COD: only under ₹5,000 with items in the bag.
    expect(isPaymentValid(basePayment({ method: 'cod' }), 4999)).toBe(true);
    expect(isPaymentValid(basePayment({ method: 'cod' }), 5000)).toBe(false);
    expect(isPaymentValid(basePayment({ method: 'cod' }), 4999, false)).toBe(false);
  });

  it('remembers only the method and non-sensitive choices', () => {
    expect(toLastPayment(basePayment({ upiApp: 'paytm', upiId: 'should-not-persist' }))).toEqual({
      method: 'upi',
      upiApp: 'paytm',
    });
    expect(toLastPayment(basePayment({ upiId: 'aarav@okhdfc' }))).toEqual({ method: 'upi' });
    expect(
      toLastPayment(
        basePayment({
          method: 'card',
          card: { number: '4242 4242 4242 4242', expiry: '12/34', cvv: '123', name: 'AARAV' },
          savedCardId: 'demo-visa',
        }),
      ),
    ).toEqual({ method: 'card' });
    expect(toLastPayment(basePayment({ method: 'netbanking', bankId: 'icici' }))).toEqual({
      method: 'netbanking',
      bankId: 'icici',
    });
    expect(toLastPayment(basePayment({ method: 'cod' }))).toEqual({ method: 'cod' });
  });

  it('describes the payment for the order and receipt', () => {
    expect(describePayment(basePayment({ upiApp: 'gpay' }))).toBe('UPI · Google Pay');
    expect(describePayment(basePayment({ upiId: ' Aarav@OKHDFC ' }))).toBe('UPI · aarav@okhdfc');
    expect(
      describePayment(
        basePayment({
          method: 'card',
          card: { number: '4242 4242 4242 4242', expiry: '12/34', cvv: '123', name: 'A' },
        }),
      ),
    ).toBe('Visa · •••• 4242');
    expect(
      describePayment(
        basePayment({
          method: 'card',
          card: { number: '5555 5555 5555 4444', expiry: '09/33', cvv: '737', name: 'A' },
        }),
      ),
    ).toBe('Mastercard · •••• 4444');
    expect(
      describePayment(
        basePayment({
          method: 'card',
          card: { number: '6070 0000 0000 0002', expiry: '06/32', cvv: '456', name: 'A' },
        }),
      ),
    ).toBe('RuPay · •••• 0002');
    expect(describePayment(basePayment({ method: 'card' }))).toBe('Card · •••• ');
    expect(describePayment(basePayment({ method: 'netbanking', bankId: 'sbi' }))).toBe(
      'Net Banking · State Bank of India',
    );
    expect(describePayment(basePayment({ method: 'cod' }))).toBe('Cash on Delivery');
  });

  it('only fails the mock payment for a typed fail@upi ID', () => {
    expect(shouldFailPayment(basePayment({ upiId: 'fail@upi' }))).toBe(true);
    expect(shouldFailPayment(basePayment({ upiId: ' FAIL@UPI ' }))).toBe(true);
    expect(shouldFailPayment(basePayment({ upiId: 'aarav@okhdfc' }))).toBe(false);
    // Selecting an app clears the typed ID, so an app payment never fails.
    expect(shouldFailPayment(basePayment({ upiApp: 'gpay', upiId: 'fail@upi' }))).toBe(false);
    expect(
      shouldFailPayment(
        basePayment({
          method: 'card',
          card: { number: '4242 4242 4242 4242', expiry: '12/34', cvv: '123', name: 'A' },
        }),
      ),
    ).toBe(false);
    expect(shouldFailPayment(basePayment({ method: 'cod' }))).toBe(false);
  });
});

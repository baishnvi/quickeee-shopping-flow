import { describe, expect, it } from 'vitest';
import {
  EMPTY_ADDRESS_FORM,
  firstAddressErrorField,
  sanitizePhoneInput,
  sanitizePincodeInput,
  validateAddress,
  type AddressFormValues,
} from '../validation';

const validAddress: AddressFormValues = {
  label: 'Home',
  fullName: 'Aarav Sharma',
  phone: '9876543210',
  pincode: '400050',
  line1: '402, Sea Breeze Apartments, 14th Road',
  line2: 'Bandra West',
  city: 'Mumbai',
  state: 'Maharashtra',
};

describe('validateAddress', () => {
  it('accepts a complete Indian address', () => {
    expect(validateAddress(validAddress)).toEqual({});
  });

  it('treats the optional line2 as optional', () => {
    expect(validateAddress({ ...validAddress, line2: '' })).toEqual({});
  });

  it('flags every missing field in an empty form', () => {
    const errors = validateAddress(EMPTY_ADDRESS_FORM);
    expect(errors).toEqual({
      fullName: 'Please enter your full name.',
      phone: 'Enter a valid 10-digit mobile number.',
      pincode: 'Enter a valid 6-digit pincode.',
      line1: 'Enter your flat, house number and building.',
      city: 'Enter your city.',
      state: 'Enter your state.',
    });
  });

  it.each([
    ['fullName', 'A', 'Please enter your full name.'],
    ['phone', '5876543210', 'Enter a valid 10-digit mobile number.'],
    ['phone', '987654321', 'Enter a valid 10-digit mobile number.'],
    ['phone', '98765432101', 'Enter a valid 10-digit mobile number.'],
    ['pincode', '012345', 'Enter a valid 6-digit pincode.'],
    ['pincode', '40005', 'Enter a valid 6-digit pincode.'],
    ['line1', 'Flat', 'Enter your flat, house number and building.'],
    ['city', 'M', 'Enter your city.'],
    ['state', 'M', 'Enter your state.'],
  ] as const)('rejects an invalid %s (%s)', (field, value, message) => {
    const errors = validateAddress({ ...validAddress, [field]: value });
    expect(errors[field]).toBe(message);
    expect(Object.keys(errors)).toEqual([field]);
  });

  it('accepts formatting characters in phone and pincode input', () => {
    expect(
      validateAddress({ ...validAddress, phone: '98765-43210', pincode: '400 050' }),
    ).toEqual({});
  });

  it('accepts other valid Indian mobile prefixes and pincodes', () => {
    expect(validateAddress({ ...validAddress, phone: '6123456789' })).toEqual({});
    expect(validateAddress({ ...validAddress, phone: '7123456789' })).toEqual({});
    expect(validateAddress({ ...validAddress, pincode: '110001' })).toEqual({});
    expect(validateAddress({ ...validAddress, pincode: '560095' })).toEqual({});
  });

  it('ignores surrounding whitespace in text fields', () => {
    expect(
      validateAddress({ ...validAddress, fullName: '  Jo ', city: '  Mumbai  ', state: '  Goa  ' }),
    ).toEqual({});
  });
});

describe('firstAddressErrorField', () => {
  it('returns fields in visual order, not object-key order', () => {
    expect(firstAddressErrorField({})).toBeNull();
    expect(
      firstAddressErrorField({
        state: 'Enter your state.',
        city: 'Enter your city.',
        pincode: 'Enter a valid 6-digit pincode.',
      }),
    ).toBe('pincode');
    expect(
      firstAddressErrorField({
        line1: 'Enter your flat, house number and building.',
        phone: 'Enter a valid 10-digit mobile number.',
        fullName: 'Please enter your full name.',
      }),
    ).toBe('fullName');
    expect(firstAddressErrorField({ line2: 'ignored', label: 'ignored' })).toBeNull();
  });
});

describe('input sanitizers', () => {
  it('keeps only the first 10 digits of a phone number', () => {
    expect(sanitizePhoneInput('+91 (98765) 43210')).toBe('9198765432');
    expect(sanitizePhoneInput('98765abc43210')).toBe('9876543210');
    expect(sanitizePhoneInput('')).toBe('');
  });

  it('keeps only the first 6 digits of a pincode', () => {
    expect(sanitizePincodeInput('400 050 123')).toBe('400050');
    expect(sanitizePincodeInput('abc')).toBe('');
  });
});

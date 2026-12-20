export interface AddressFormValues {
  label: string;
  fullName: string;
  phone: string;
  pincode: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
}

export type AddressField = keyof AddressFormValues;
export type AddressErrors = Partial<Record<AddressField, string>>;

export const EMPTY_ADDRESS_FORM: AddressFormValues = {
  label: 'Home',
  fullName: '',
  phone: '',
  pincode: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
};

export function validateAddress(values: AddressFormValues): AddressErrors {
  const errors: AddressErrors = {};
  const fullName = values.fullName.trim();
  const phone = values.phone.replace(/\D/g, '');
  const pincode = values.pincode.replace(/\D/g, '');
  const line1 = values.line1.trim();
  const city = values.city.trim();
  const state = values.state.trim();

  if (fullName.length < 2) errors.fullName = 'Please enter your full name.';
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a valid 10-digit mobile number.';
  if (!/^[1-9]\d{5}$/.test(pincode)) errors.pincode = 'Enter a valid 6-digit pincode.';
  if (line1.length < 5) errors.line1 = 'Enter your flat, house number and building.';
  if (city.length < 2) errors.city = 'Enter your city.';
  if (state.length < 2) errors.state = 'Enter your state.';

  return errors;
}

/** Returns the first field with an error, in visual form order. */
export function firstAddressErrorField(errors: AddressErrors): AddressField | null {
  const order: AddressField[] = [
    'fullName',
    'phone',
    'pincode',
    'line1',
    'city',
    'state',
  ];
  return order.find((field) => Boolean(errors[field])) ?? null;
}

export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10);
}

export function sanitizePincodeInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 6);
}

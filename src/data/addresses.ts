import type { Address } from '../types';

/** Saved mock addresses shown to first-time shoppers. */
export const DEFAULT_ADDRESSES: Address[] = [
  {
    id: 'addr-home',
    label: 'Home',
    fullName: 'Aarav Sharma',
    phone: '9876543210',
    line1: '402, Sea Breeze Apartments, 14th Road',
    line2: 'Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400050',
  },
  {
    id: 'addr-work',
    label: 'Work',
    fullName: 'Aarav Sharma',
    phone: '9876543210',
    line1: '3rd Floor, Paper Plane Studio, 91 Springboard',
    line2: 'Koramangala 7th Block',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560095',
  },
];

export const DEFAULT_ADDRESS_ID = DEFAULT_ADDRESSES[0].id;

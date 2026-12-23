import { toNationalPhoneNumber, withIndiaCountryCode } from './validation.utils';

describe('phone number country code helpers', () => {
  it('adds +91 to a valid national number before sending it', () => {
    expect(withIndiaCountryCode('9876543210')).toBe('+919876543210');
  });

  it('removes the existing +91 prefix when displaying a saved number for editing', () => {
    expect(toNationalPhoneNumber('+919876543210')).toBe('9876543210');
    expect(toNationalPhoneNumber('+91 98765 43210')).toBe('9876543210');
  });
});

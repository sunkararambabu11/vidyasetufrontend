import { isValidYearsOfExperience, toNationalPhoneNumber, withIndiaCountryCode } from './validation.utils';

describe('phone number country code helpers', () => {
  it('adds +91 to a valid national number before sending it', () => {
    expect(withIndiaCountryCode('9876543210')).toBe('+919876543210');
  });

  it('removes the existing +91 prefix when displaying a saved number for editing', () => {
    expect(toNationalPhoneNumber('+919876543210')).toBe('9876543210');
    expect(toNationalPhoneNumber('+91 98765 43210')).toBe('9876543210');
  });
});

describe('years of experience validation', () => {
  it('requires an integer between 0 and 60, inclusive', () => {
    expect(isValidYearsOfExperience(null)).toBeFalse();
    expect(isValidYearsOfExperience(Number.NaN)).toBeFalse();
    expect(isValidYearsOfExperience(-1)).toBeFalse();
    expect(isValidYearsOfExperience(1.5)).toBeFalse();
    expect(isValidYearsOfExperience(61)).toBeFalse();
    expect(isValidYearsOfExperience(0)).toBeTrue();
    expect(isValidYearsOfExperience(60)).toBeTrue();
  });
});

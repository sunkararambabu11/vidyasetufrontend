import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const comEmailPattern = /^(?=.{1,254}$)(?=.{1,64}@)[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*\.com$/i;
const tenDigitPhonePattern = /^\d{10}$/;
export const MIN_PASSWORD_LENGTH = 8;

export function isValidEmailAddress(value: string): boolean {
  return comEmailPattern.test(value.trim());
}

export const emailAddressValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'string' && isValidEmailAddress(value) ? null : { email: true };
};

export const nonWhitespaceValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'string' && /\S/.test(value) ? null : { nonWhitespace: true };
};

export function isValidPhoneNumber(value: string): boolean {
  return tenDigitPhonePattern.test(value.trim());
}

export function toNationalPhoneNumber(value: string | null | undefined): string {
  const phoneNumber = value?.trim() ?? '';
  const digits = phoneNumber.replace(/\D/g, '');
  return phoneNumber.startsWith('+91') && digits.startsWith('91') && digits.length === 12
    ? digits.slice(2)
    : digits;
}

export function withIndiaCountryCode(value: string): string {
  const nationalNumber = toNationalPhoneNumber(value);
  return tenDigitPhonePattern.test(nationalNumber) ? `+91${nationalNumber}` : value;
}

export const phoneNumberValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'string' && isValidPhoneNumber(value) ? null : { phoneNumber: true };
};

export function isValidPassword(value: string): boolean {
  return value.length >= MIN_PASSWORD_LENGTH;
}

export function isValidYearsOfExperience(value: number | null): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 60;
}

export const yearsOfExperienceValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (value === null || value === '') return null;

  const years = typeof value === 'number' ? value : Number(value);
  return isValidYearsOfExperience(years) ? null : { yearsOfExperience: true };
};

export function passwordsMatch(password: string, confirmPassword: string): boolean {
  return password === confirmPassword;
}

export const passwordsMatchValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  return password && confirmPassword && !passwordsMatch(password, confirmPassword) ? { passwordMismatch: true } : null;
};

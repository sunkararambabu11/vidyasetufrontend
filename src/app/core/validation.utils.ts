import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const comEmailPattern = /^(?=.{1,254}$)(?=.{1,64}@)[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*\.com$/i;
const allowedPhoneCharacters = /^\+?[\d\s().-]+$/;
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
  const phoneNumber = value.trim();
  if (!allowedPhoneCharacters.test(phoneNumber)) return false;

  const digits = phoneNumber.replace(/\D/g, '');
  const nationalDigits = phoneNumber.startsWith('+91') ? digits.slice(2) : digits;
  return nationalDigits.length === 10;
}

export const phoneNumberValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'string' && isValidPhoneNumber(value) ? null : { phoneNumber: true };
};

export function isValidPassword(value: string): boolean {
  return value.length >= MIN_PASSWORD_LENGTH;
}

export function passwordsMatch(password: string, confirmPassword: string): boolean {
  return password === confirmPassword;
}

export const passwordsMatchValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  return password && confirmPassword && !passwordsMatch(password, confirmPassword) ? { passwordMismatch: true } : null;
};

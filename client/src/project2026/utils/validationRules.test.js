import { rules } from './validationRules';

// כל חוק מחזיר טקסט שגיאה, או מחרוזת ריקה כשהערך תקין
describe('תעודת זהות', () => {
  test('מקבלת ספרת ביקורת נכונה, גם עם רווחים', () => {
    expect(rules.tz('000000018')).toBe('');
    expect(rules.tz(' 000000018 ')).toBe('');
  });

  test('דוחה ספרת ביקורת שגויה, אותיות ומספר ארוך מדי', () => {
    expect(rules.tz('000000019')).not.toBe('');
    expect(rules.tz('abc')).not.toBe('');
    expect(rules.tz('0000000018')).not.toBe('');
  });

  test('היא שדה חובה', () => {
    expect(rules.tz('')).toBe('תעודת זהות היא שדה חובה');
  });
});

test('אימייל חייב להיות במבנה תקין', () => {
  expect(rules.email('student@example.com')).toBe('');
  expect(rules.email('student@example')).not.toBe('');
  expect(rules.email('')).not.toBe('');
});

test('מיקוד הוא שדה רשות, אבל אם הוזן הוא חייב 7 ספרות', () => {
  expect(rules.zipCode('')).toBe('');
  expect(rules.zipCode('1234567')).toBe('');
  expect(rules.zipCode('12345')).not.toBe('');
});

test('שם יכול לכלול אותיות בעברית ובאנגלית בלבד', () => {
  expect(rules.firstName('ישראל')).toBe('');
  expect(rules.firstName('Israel')).toBe('');
  expect(rules.firstName('ישראל1')).not.toBe('');
});

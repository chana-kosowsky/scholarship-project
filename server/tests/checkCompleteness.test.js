import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMissingFields } from '../api/utils/checkCompleteness.js';

const completeRequest = () => ({
    personal: {
        tz: '000000018', firstName: 'ישראל', lastName: 'לדוגמה', birthDate: new Date('2000-01-01'),
        address: 'הדוגמה 1', city: 'ירושלים', zipCode: '1234567', email: 'student@example.com'
    },
    family: { fatherName: 'אב', motherName: 'אם', numChild: 3, over19: 0 },
    school: { megama: 'הנדסת תוכנה', annualPayment: 10000, numYears: 2 },
    bank: { accountHolderName: 'ישראל לדוגמה', bankName: 'בנק', bankBranch: '100', accountNumber: '123456' },
    documents: { studentId: 'a.png', fatherId: 'b.png', motherId: 'c.png', bankProof: 'd.png', studyProof: 'e.png' }
});

test('בקשה מלאה מוכנה להגשה', () => {
    assert.deepEqual(getMissingFields(completeRequest()), []);
});

test('האפס הוא ערך תקין ולא שדה חסר', () => {
    const request = completeRequest();
    request.family.numChild = 0;
    assert.deepEqual(getMissingFields(request), []);
});

test('מזהה שדה ריק ושדה שמכיל רק רווחים', () => {
    const request = completeRequest();
    request.personal.city = '   ';
    request.bank.accountNumber = '';
    assert.deepEqual(getMissingFields(request), ['personal.city', 'bank.accountNumber']);
});

test('מזהה מסמך שלא הועלה', () => {
    const request = completeRequest();
    request.documents.studentId = null;
    assert.deepEqual(getMissingFields(request), ['documents.studentId']);
});

test('מזהה חלק שלם שחסר בבקשה', () => {
    const request = completeRequest();
    delete request.school;
    assert.deepEqual(getMissingFields(request), ['school.megama', 'school.annualPayment', 'school.numYears']);
});

/**
 * בדיקות של השרת מול MongoDB אמיתי, במסד זמני שנמחק בסוף.
 * Cloudinary מוחלף בתחליף מדומה, ולכן שום קובץ לא עולה לענן.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Writable } from 'node:stream';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.CLOUDINARY_CLOUD_NAME = 'test';
process.env.CLOUDINARY_API_KEY = 'test';
process.env.CLOUDINARY_API_SECRET = 'test';

const { default: express } = await import('express');
const { default: cookieParser } = await import('cookie-parser');
const { default: mongoose } = await import('mongoose');
const { default: jwt } = await import('jsonwebtoken');
const { default: cloudinary } = await import('../api/config/cloudinary.js');
const { default: authRoutes } = await import('../api/routes/authRoutes.js');
const { default: requestRoutes } = await import('../api/routes/requestRoutes.js');
const { errorHandler } = await import('../api/middlewares/errorMiddleware.js');
const { default: User } = await import('../api/models/User.js');
const { default: Request } = await import('../api/models/Request.js');
const { getCurrentAcademicYear } = await import('../api/utils/dateHelper.js');

const TEST_DB = `scholarship_test_${Date.now()}_${process.pid}`;
const year = getCurrentAcademicYear();
let server, baseUrl, student, otherStudent, admin, draft, deletedFiles;

const createUser = (tz, role = 'user') =>
    User.create({ tz, role, firstName: 'ישראל', lastName: 'לדוגמה', email: 'demo@example.com', password: 'hashed' });

const send = (method, path, user, body) => {
    const headers = {};
    if (user) headers.cookie = `accessToken=${jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET)}`;
    if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }
    return fetch(baseUrl + path, { method, headers, body });
};

const uploadDocument = (user, fieldName) => {
    const form = new FormData();
    form.append('fieldName', fieldName);
    form.append('academicYear', String(year));
    form.append('file', new Blob(['demo'], { type: 'image/png' }), 'demo.png');
    return send('POST', '/api/requests/upload', user, form);
};

before(async () => {
    await mongoose.connect(`mongodb://127.0.0.1:27017/${TEST_DB}`, { serverSelectionTimeoutMS: 3000 });

    cloudinary.uploader.upload_stream = (options, done) => new Writable({
        write: (chunk, encoding, next) => next(),
        final: (next) => {
            next();
            done(null, { public_id: `${options.folder}/new-file`, format: 'png', bytes: 4 });
        }
    });
    cloudinary.uploader.destroy = async (publicId) => { deletedFiles.push(publicId); };
    console.error = () => {}; // השגיאות הצפויות לא צריכות להופיע בפלט

    const app = express();
    app.use(cookieParser());
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use('/api/requests', requestRoutes);
    app.use(errorHandler);
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    server?.closeAllConnections();
    server?.close();
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

beforeEach(async () => {
    deletedFiles = [];
    await Promise.all([User.deleteMany(), Request.deleteMany()]);
    [student, otherStudent, admin] = await Promise.all([
        createUser('000000018'), createUser('000000026'), createUser('000000034', 'admin')
    ]);
    draft = await Request.create({
        userId: student._id, academicYear: year, documents: { studentId: 'scholarships/demo/id.png' }
    });
});

test('סטודנט לא יכול למחוק טיוטה של סטודנט אחר', async () => {
    const response = await send('DELETE', `/api/requests/${draft._id}`, otherStudent);
    assert.equal(response.status, 404);
    assert.equal(await Request.countDocuments(), 1);
});

test('סטודנט יכול למחוק את הטיוטה שלו', async () => {
    const response = await send('DELETE', `/api/requests/${draft._id}`, student);
    assert.equal(response.status, 200);
    assert.equal(await Request.countDocuments(), 0);
});

test('הקובץ הראשון נשמר גם כשעוד אין טיוטה', async () => {
    const response = await uploadDocument(otherStudent, 'studentId');
    assert.equal(response.status, 200);
    const request = await Request.findOne({ userId: otherStudent._id });
    assert.match(request.documents.studentId, /new-file\.png$/);
    assert.equal(request.personal.tz, '000000026');
});

test('אי אפשר להחליף מסמך אחרי ההגשה, והקובץ החדש נמחק מהענן', async () => {
    await Request.updateOne({ _id: draft._id }, { status: 'waiting' });
    const response = await uploadDocument(student, 'studentId');
    assert.equal(response.status, 400);
    const request = await Request.findById(draft._id);
    assert.equal(request.documents.studentId, 'scholarships/demo/id.png');
    assert.equal(deletedFiles.length, 1);
});

test('קישור למסמך ניתן לבעלים ולמנהל בלבד', async () => {
    const ownPath = `/api/requests/my-request/${year}/documents/studentId`;
    const adminPath = `/api/requests/admin/request/${draft._id}/documents/studentId`;
    assert.equal((await send('GET', ownPath, student)).status, 200);
    assert.equal((await send('GET', adminPath, admin)).status, 200);
    assert.equal((await send('GET', ownPath, otherStudent)).status, 404);
    assert.equal((await send('GET', adminPath, otherStudent)).status, 403);
    assert.equal((await send('GET', adminPath)).status, 401);
});

test('רק מנהל רואה את הבקשות הממתינות ומאשר אותן', async () => {
    await Request.updateOne({ _id: draft._id }, { status: 'waiting' });
    const approve = (user) => send('PATCH', `/api/requests/${draft._id}/status`, user, { status: 'approved' });

    assert.equal((await send('GET', '/api/requests/admin/waiting', student)).status, 403);
    assert.equal((await approve(student)).status, 403);
    assert.equal((await Request.findById(draft._id)).status, 'waiting');

    assert.equal((await send('GET', '/api/requests/admin/waiting', admin)).status, 200);
    assert.equal((await approve(admin)).status, 200);
    assert.equal((await Request.findById(draft._id)).status, 'approved');
});

test('הכניסה מצליחה רק עם הסיסמה הנכונה, ובלי לגלות אם המשתמש רשום', async () => {
    const newUser = { tz: '000000042', firstName: 'ישראל', lastName: 'לדוגמה', email: 'new@example.com', password: 'Demo-1234' };
    const login = (tz, password) => send('POST', '/api/auth/login', null, { tz, password });

    assert.equal((await send('POST', '/api/auth/register', null, newUser)).status, 201);
    assert.equal((await login('42', 'Demo-1234')).status, 200);

    const wrongPassword = await login('000000042', 'wrong');
    const unknownUser = await login('000000059', 'wrong');
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownUser.status, 401);
    assert.deepEqual(await wrongPassword.json(), await unknownUser.json());
});

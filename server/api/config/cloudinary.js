import dotenv from 'dotenv';

dotenv.config();

import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';


/**
 * Cloudinary & Multer Config - ניהול העלאת מסמכים לענן.
 * הקונפיגורציה מגדירה אחסון מאובטח בענן בתוך תיקיות אישיות לכל משתמש.
 */

// 1. הגדרת Cloudinary עם משתני סביבה (Environment Variables)
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// המסמכים אישיים, ולכן הם נשמרים כך שאי אפשר לפתוח אותם בקישור רגיל
const DELIVERY_TYPE = 'authenticated';
const DOCUMENT_LINK_SECONDS = 5 * 60;

/** המזהה שנשמר במסד הנתונים במקום קישור, למשל: scholarships/123/file_456.pdf */
export const getDocumentRef = (file) => `${file.filename}.${file.format}`;

/** יוצר קישור חתום לצפייה במסמך, שפג אחרי 5 דקות */
export const getTemporaryDocumentUrl = (documentRef) => {
    // מסמכים שהועלו לפני המעבר לקישורים זמניים נשמרו כקישור מלא
    if (documentRef.startsWith('http')) return documentRef;

    const dot = documentRef.lastIndexOf('.');
    return cloudinary.utils.private_download_url(documentRef.slice(0, dot), documentRef.slice(dot + 1), {
        resource_type: 'image', // Cloudinary מסווג כך גם קובצי PDF
        type: DELIVERY_TYPE,
        expires_at: Math.floor(Date.now() / 1000) + DOCUMENT_LINK_SECONDS,
    });
};

export const deleteUploadedDocument = (file) =>
    cloudinary.uploader.destroy(file.filename, { type: DELIVERY_TYPE, invalidate: true });

/**
 * 2. מנוע האחסון - מעביר כל קובץ ישירות מהבקשה ל-Cloudinary:
 * - folder: ארגון היררכי - כל המסמכים של משתמש מסוים יישמרו בתיקייה שלו.
 * - allowed_formats: הגבלת סוגי קבצים למניעת העלאת קבצים זדוניים (כמו .exe).
 * - public_id: יצירת שם קובץ ייחודי המבוסס על סוג השדה (למשל studyProof) וזמן ההעלאה.
 */
const storage = {
    _handleFile(req, file, cb) {
        const uploadStream = cloudinary.uploader.upload_stream({
            folder: `scholarships/${req.user.id}`,  // תיקייה נפרדת לכל משתמש
            allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
            resource_type: 'auto',
            type: DELIVERY_TYPE,
            public_id: `${file.fieldname}_${Date.now()}`,
        }, (error, result) => {
            if (error) {
                // 400 פירושו ש-Cloudinary דחה את הקובץ עצמו, למשל בגלל סוג לא מתאים
                if (error.http_code === 400) {
                    error = Object.assign(new Error("הקובץ אינו תקין, ניתן להעלות JPG, PNG או PDF"), { statusCode: 400 });
                }
                return cb(error);
            }
            cb(null, { filename: result.public_id, format: result.format, size: result.bytes });
        });

        file.stream.pipe(uploadStream);
    },

    // multer קורא לפונקציה הזו כשההעלאה נכשלה באמצע, למשל כשהקובץ גדול מדי
    _removeFile(req, file, cb) {
        deleteUploadedDocument(file).then(() => cb(null), cb);
    },
};

// 3. הגדרת מגבלת גודל (Multer) - חוסם העלאת קבצים כבדים מדי (מעל 5MB) כדי לחסוך רוחב פס.
export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB מקסימום
});

export default cloudinary;
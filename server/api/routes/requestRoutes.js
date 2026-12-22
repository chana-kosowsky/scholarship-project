import express from 'express';
import { updateDraft, submitFinalRequest, getCurrentYearDraft, getUserRequestHistory, getRequestById, getAdminRequestById, getAdminWaitingRequests, updateRequestStatus, uploadDocument, deleteDraft, getMyDocumentLink, getAdminDocumentLink } from '../controllers/requestController.js';
import { adminOnly, auth } from '../middlewares/authMiddlaware.js'
import { validateFormats } from '../middlewares/requestMiddlawere.js'; // בודק שהנתונים תקינים
import { upload } from '../config/cloudinary.js';

const router = express.Router();

/**import 
 * מסלול לשמירת טיוטה
 * הסדר קריטי: 
 * 1. קודם בודקים Token (auth)
 * 2. אם תקין, בודקים פורמט נתונים (validateFormats)
 * 3. אם הכל תקין, עוברים לשמור ב-DB (updateDraft)
 */
router.put('/update-draft', auth, validateFormats, updateDraft);

/**
 * מסלול להגשה סופית
 * כאן אנחנו לא צריכים validateFormats כי הנתונים כבר ב-DB,
 * הקונטרולר עצמו יקרא לפונקציית ה-Helper שבודקת אם הכל מלא.
 */
router.post('/submit-final', auth, submitFinalRequest);

router.get('/history', auth, getUserRequestHistory);

router.get('/my-request/:year', auth, getCurrentYearDraft);

router.patch('/:id/status', auth, adminOnly, updateRequestStatus);
//טיפול בקבצים
router.post('/upload', auth, upload.single('file'), uploadDocument);
router.get('/my-request/:year/documents/:fieldName', auth, getMyDocumentLink);


//נתיבים למנהל
router.get('/admin/waiting', auth, adminOnly, getAdminWaitingRequests);
router.get('/admin/request/:id', auth, adminOnly, getAdminRequestById);
router.get('/admin/request/:id/documents/:fieldName', auth, adminOnly, getAdminDocumentLink);

router.delete('/:requestId', auth, deleteDraft);

router.get('/:id', auth, getRequestById);



export default router;
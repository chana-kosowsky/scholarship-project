import api from './api';
import { CURRENT_ACADEMIC_YEAR } from '../utils/dateUtils';

/**
 * requestService - שירות ניהול בקשות המלגה.
 * מרכז את כל הקריאות ל-API בנושאי טפסים, היסטוריה, קבצים וממשק מנהל.
 */

// --- פעולות משתמש (סטודנט) ---

/** עדכון טיוטה קיימת או יצירת חדשה לשנה הנוכחית */
export const updateDraft = async (data) => {
    const response = await api.put('/requests/update-draft', {
        ...data,
        academicYear: CURRENT_ACADEMIC_YEAR
    });
    return response.data;
};

/** הגשה סופית של הבקשה (שינוי סטטוס מטיוטה ל'ממתין') */
export const submitFinal = async (academicYear) => {
    const response = await api.post('/requests/submit-final', { academicYear });
    return response.data;
};

/** שליפת הבקשה הנוכחית של הסטודנט עבור השנה הפעילה */
export const fetchMyRequest = async () => {
    const response = await api.get(`/requests/my-request/${CURRENT_ACADEMIC_YEAR}`);
    return response.data;
};
/** שליפת כל היסטוריית הבקשות של המשתמש המחובר */
export const getUserHistory = async () => {
    const response = await api.get('/requests/history');
    return response.data;
};
/** שליפת פרטי בקשה ספציפית לפי ה-ID שלה */
export const getRequestById = async (id) => {
    const response = await api.get(`/requests/${id}`);
    return response.data;
};
/** מחיקת טיוטה מהמערכת */
export const deleteRequest = async (requestId) => {
    const response = await api.delete(`/requests/${requestId}`);
    return response.data;
};
// --- טיפול בקבצים ומסמכים ---

/** * העלאת קובץ לשרת.
 * משתמש ב-FormData לשליחת קובץ בינארי (Multipart) יחד עם שדות טקסט.
 */
export const uploadFile = async (fieldName, file, academicYear) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fieldName', fieldName);
    formData.append('academicYear', academicYear);

    const response = await api.post('/requests/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

/** קישור זמני לצפייה במסמך של המשתמש המחובר */
export const getMyDocumentLink = async (fieldName) => {
    const response = await api.get(`/requests/my-request/${CURRENT_ACADEMIC_YEAR}/documents/${fieldName}`);
    return response.data.url;
};

// --- פעולות מנהל (Admin) ---
/** קישור זמני לצפייה במסמך של בקשה כלשהי */
export const getAdminDocumentLink = async (requestId, fieldName) => {
    const response = await api.get(`/requests/admin/request/${requestId}/documents/${fieldName}`);
    return response.data.url;
};
export const getAdminWaitingRequests = async (filters = {}) => {
    /** שליפת רשימת הבקשות הממתינות לאישור, כולל תמיכה בסינונים ומיונים(Query Params) */
    const params = new URLSearchParams(filters).toString();
    const response = await api.get(`/requests/admin/waiting?${params}`);
    return response.data;
};
/** עדכון סטטוס בקשה (אישור/דחייה) על ידי המנהל */
export const updateRequestStatus = async (id, status) => {
    const response = await api.patch(`/requests/${id}/status`, { status });
    return response.data;
};
/** צפייה בפרטי בקשה מלאים דרך ממשק הניהול */
export const getAdminRequestById = async (id) => {
    const response = await api.get(`/requests/admin/request/${id}`);
    return response.data;
};



// ייצוא אובייקט השירות לשימוש נוח ברחבי האפליקציה (למשל ב-Redux Slices)
const requestService = {
    updateDraft,
    submitFinal,
    fetchMyRequest,
    getUserHistory,
    getRequestById,
    getAdminWaitingRequests,
    updateRequestStatus,
    getAdminRequestById,
    uploadFile,
    deleteRequest

};





export default requestService;
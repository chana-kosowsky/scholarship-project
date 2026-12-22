import api from './api';

/**
 * userService - שירות ניהול משתמשים ואבטחה.
 * אחראי על כל הקשר עם השרת בנושאי רישום, התחברות וניהול הסשן (Session).
 */

/**
 * התחברות משתמש למערכת.
 * @param {Object} credentials - פרטי גישה (ת"ז וסיסמה).
 * @returns {Promise<Object>} - נתוני המשתמש שהוחזרו מהשרת.
 */
export const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return response.data; // השרת מחזיר אובייקט הכולל את נתוני המשתמש
};

/**
* רישום משתמש חדש במערכת המלגות.
* @param {Object} userData - פרטי המשתמש המלאים מהטופס.
*/
export const register = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
};

/**
 * התנתקות מהמערכת וניקוי ה-Session בשרת.
 */
export const logout = async () => {
    const response = await api.post("/auth/logout");
    return response.data;
};

/**
 * שליפת נתוני המשתמש המחובר כעת.
 * פונקציה זו קריטית לשמירה על מצב המשתמש (Persistence) לאחר ריענון הדף.
 */
export const getCurrentUser = async () => {
    const response = await api.get('/auth/me');
    return response.data;
};

// ייצוא אובייקט כברירת מחדל לשמירה על גמישות בייבוא
const userService = {
    login,
    register,
    logout,
    getCurrentUser
};

export default userService;
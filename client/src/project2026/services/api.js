import axios from 'axios';
import Swal from 'sweetalert2';

/**
 * הגדרת מופע (Instance) מותאם אישית של Axios.
 * ריכוז הגדרות התקשורת מונע חזרתיות בקוד ומאפשר שינוי מהיר של כתובת השרת.
 */
const api = axios.create({
    baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
    withCredentials: true,  // מאפשר שליחת עוגיות
    // הגדרת פורמט שליחת הנתונים כברירת מחדל
    headers: {
        'Content-Type': 'application/json'
    }
});

/**
 * Interceptor לטיפול גלובלי בתגובות מהשרת
 */
api.interceptors.response.use(
    // הצלחה: מחזירים את התגובה כמו שהיא
    (response) => response,

    // שגיאה: מטפלים לפי סוג הקוד
    async (error) => {
        const status = error.response ? error.response.status : null;
        const message = error.response?.data?.message || 'קרתה שגיאה בתקשורת עם השרת';
        const originalRequest = error.config;
        switch (status) {
            
            case 401:
                // בכניסה, 401 פירושו פרטים שגויים ולא טוקן שפג, ולכן אין מה לחדש.
                // גם אם בקשת ה-refresh עצמה נכשלה - לעצור מיד ולזרוק שגיאה
                if (['/auth/login', '/auth/refresh'].some(path => originalRequest.url.includes(path))) {
                    return Promise.reject(error);
                }

                // אם כבר ניסינו פעם אחת עבור הבקשה הזו - לעצור
                if (originalRequest._retry) {
                    return Promise.reject(error);
                }

                originalRequest._retry = true;

                try {
                    await api.post('/auth/refresh');
                    return api(originalRequest);
                } catch (refreshError) {
                    // כאן הקסם: אם ה-refresh נכשל, אנחנו פשוט מחזירים שגיאה רגילה.
                    // ה-AppInitializer יראה שיש שגיאה ויפסיק להציג "טוען...".
                    return Promise.reject(refreshError);
                }
            case 403:
                /**
                  * Forbidden: למשתמש אין הרשאות מתאימות.
                 */
                Swal.fire({
                    title: 'אין הרשאה',
                    text: 'אין לך הרשאות לביצוע פעולה זו.',
                    icon: 'error',
                    confirmButtonText: 'הבנתי'
                });
                break;

            case 400:
                /**
                  * Bad Request: שגיאת ולידציה או בקשה לא תקינה.
                  * בדרך כלל מטופל מקומית בתוך הטופס (React Hook Form/Redux), 
                  * לכן נרשום רק לוג לצורכי דיבאגינג.
                  */
                console.error('Validation Error:', message);
                break;

            case 429:
                Swal.fire({
                    title: 'יותר מדי ניסיונות',
                    text: 'נסה שוב בעוד 15 דקות.',
                    icon: 'warning',
                    confirmButtonText: 'הבנתי'
                });
                break;
            case 500:
                /**
                 * Internal Server Error: שגיאה בלוגיקה של ה-Backend.
                 * מודיעים למשתמש שהתקלה אינה אצלו אלא במערכת.
                 */
                Swal.fire({
                    title: 'שגיאת שרת',
                    text: 'משהו השתבש בצד שלנו, אנחנו מנסים לתקן.',
                    icon: 'error',
                    confirmButtonText: 'סגור'
                });
                break;

            default:
                /**
                 * טיפול בשגיאות רשת כלליות (Network Error).
                 * קורה כאשר השרת למטה או שאין חיבור אינטרנט.
                 */
                if (!error.response) {
                    Swal.fire({
                        title: 'בעיית חיבור',
                        text: 'לא ניתן ליצור קשר עם השרת. בדקו את האינטרנט.',
                        icon: 'warning',
                        confirmButtonText: 'נסה שוב'
                    });
                }
        }

        // חשוב מאוד! מחזירים Promise.reject כדי שהשגיאה תמשיך ל-catch ב-Redux או ב-Hook
        return Promise.reject(error);
    }
);

export default api;
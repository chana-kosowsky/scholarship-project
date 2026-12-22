import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCurrentDraftAsync } from "../redux/requestSlice";
import { getCurrentUserAsync } from "../redux/userSlice";
import '../styles/appInitializer.css'
/**
 * AppInitializer - רכיב אתחול מערכתי.
 * רכיב זה אחראי על סנכרון נתוני המשתמש והבקשות מול השרת בטעינה הראשונית (Refresh).
 * הוא מונע הצגה של חלקי ממשק ריקים עד שהמידע מה-API מוזן לסטייט.
 */
export const AppInitializer = ({ children }) => {
    const dispatch = useDispatch();
    // שליפת סטטוסים של טעינה ומשתמש מתוך ה-Slices
   const { currentUser, loading: userLoading } = useSelector(state => state.user);
  

   /**
     * Effect 1: בדיקת התחברות (Authentication).
     * מנסה לשחזר את פרטי המשתמש מהעוגייה המאובטחת (JWT) שנמצאת בדפדפן.
     */
    useEffect(() => {
       dispatch(getCurrentUserAsync());
    }, [dispatch]);

/**
     * Effect 2: שליפת מידע תלוי משתמש.
     * רק לאחר שווידאנו שיש משתמש מחובר, אנו פונים לשרת להביא את הטיוטה
     * שלו עבור שנת הלימודים הנוכחית.
     */
    useEffect(() => {
            if (currentUser) {
            dispatch(fetchCurrentDraftAsync());
        }
    }, [currentUser, dispatch]);
    /**
     * לוגיקת ה-Loading:
     * האפליקציה תציג מסך טעינה בשני מקרים:
     * 1. בתחילת הדרך, כשעדיין לא ידוע אם המשתמש מחובר (userLoading).
     * 2. כשיש משתמש, אך הטיוטה שלו עדיין בתהליך שליפה מהשרת (!isDraftReady).
     */
  // מניעת לולאה: אם אנחנו בדף כניסה, אל תציג מסך טעינה ואל תחסום את הילדים
    if (window.location.pathname.includes('/signIn')) {
        return children;
    }

    // הצגת טעינה רק כשיש סיבה אמיתית לחכות
    if (userLoading) {
        return <div className="loading-screen"><p>טוען נתונים... </p></div>;
    }

    return children;
};
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { LayOut } from './form/LayOut';
import { clearViewedRequest, copyHistoryToCurrent, fetchRequestByIdAsync, updateDraftAsync } from '../../redux/requestSlice';
import "../../styles/history.css";
import { ViewSkeleton } from './SkeletonLoaders';

/**
 * RequestView - קומפוננטת תצוגת בקשת עבר ושחזור נתונים.
 * קומפוננטה זו משמשת כ"גשר" בין היסטוריית הבקשות לבין טופס הבקשה הנוכחי.
 */
export const RequestView = () => {
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    // שליפת הנתונים הספציפיים שהמשתמש בחר לצפות בהם מהסטייט הגלובלי
    const historyData = useSelector(state => state.request.viewedHistoryRequest);
    const loading = useSelector(state => state.request.loading);

/**
     * ניהול מחזור החיים של הצפייה:
     * 1. בטעינה: אם המשתמש רענן את הדף, נמשוך מחדש את נתוני הבקשה מהשרת לפי ה-ID ב-URL.
     * 2. ביציאה (Unmount): ננקה את האובייקט ViewedRequest כדי שלא "ייזכר" לצפייה הבאה.
     */
    useEffect(() => {
        // אם אין נתונים בסטייט (למשל אחרי רענון), נמשוך אותם לפי ה-ID
        if (!historyData && id) {
            dispatch(fetchRequestByIdAsync(id));
        }

        // ניקוי כשהקומפוננטה נסגרת (Unmount)
        return () => {
            dispatch(clearViewedRequest());
        };
    }, [id, dispatch]);

    /**
     * handleCopy - לוגיקת "העתק-הדבק" בין שנים.
     * פונקציה זו לוקחת נתונים היסטוריים ומזריקה אותם לתוך הטיוטה הנוכחית (Draft).
     * זהו ה-Feature המרכזי שחוסך למשתמש מילוי טפסים חוזר בכל שנה.
     */
    const handleCopy = async() => {
        if (window.confirm(`להעתיק את נתוני ${historyData.academicYear} לטיוטה הנוכחית?`)) {
            //// 1. עדכון הסטייט המקומי ב-Redux כדי שהטופס יתעדכן ויזואלית מיד
            dispatch(copyHistoryToCurrent());
           try {
            // 2. סנכרון מול השרת - שמירת הנתונים המועתקים כטיוטה החדשה של המשתמש
            await dispatch(updateDraftAsync({
                personal: historyData.personal,
                family: historyData.family,
                school: historyData.school,
                bank: historyData.bank,
            })).unwrap();
            // 3. מעבר לטופס הבקשה הפעיל כדי להמשיך עריכה
            navigate('/request');
        } catch (err) {
            alert('שגיאה בהעתקה, נסה שוב');
        }
    }
};
 if (loading || !historyData) return <ViewSkeleton />;
    return (
        <div className="view-page-wrapper">
    {/* סרגל עליון דק ומקצועי */}
    <nav className="top-sticky-bar">
        <div className="bar-content">
            <div className="right-side">
                <button onClick={() => navigate('/history')} className="icon-back-btn">
                    <span className="icon"></span>
                    חזרה לרשימה
                </button>
                <div className="vertical-divider"></div>
                <h1 className="view-status-title">
                    צפייה בבקשה משנת <strong>{historyData.academicYear}</strong>
                </h1>
            </div>

            <div className="left-side">
                <button onClick={handleCopy} className="copy-action-button">
                    📋 העתק לטיוטה הנוכחית
                </button>
            </div>
        </div>
    </nav>

    {/* שימוש חוזר ב-LayOut:
                אנחנו משתמשים באותו קומפוננטת טופס של הבקשה הרגילה,
                אך מעבירים לה את הפרופ isReadOnly={true}.
                זה מונע מהמשתמש לשנות נתוני עבר (Immutable Data).
            */}
    <main className="form-viewport">
        <LayOut isReadOnly={true} data={historyData} />
    </main>
</div>
    )};
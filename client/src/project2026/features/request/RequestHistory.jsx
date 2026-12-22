import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUserHistoryAsync, setCurrentRequest } from '../../redux/requestSlice';
import { useNavigate } from 'react-router-dom';
import { CURRENT_ACADEMIC_YEAR } from '../../utils/dateUtils';
import "../../styles/history.css";
import { HistorySkeleton } from './SkeletonLoaders';
/**
 * RequestHistory - דף ניהול וארכיון בקשות המשתמש.
 * הקומפוננטה אחראית על שליפת כלל הבקשות של המשתמש וחלוקתן לקטגוריות לוגיות:
 * 1. טיוטה פעילה (השנה הנוכחית).
 * 2. היסטוריית הגשות (בקשות שנשלחו לטיפול).
 * 3. טיוטות שפג תוקפן (משנים קודמות).
 */
export const RequestHistory = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    // שליפת רשימת הבקשות וסטטוס הטעינה מה-Global State
    const { userRequests, loading } = useSelector(state => state.request);

    /**
     * בטעינת הקומפוננטה, מתבצעת פנייה לשרת לשליפת כל ההיסטוריה של המשתמש המחובר.
     */
    useEffect(() => {
        dispatch(fetchUserHistoryAsync());
    }, [dispatch]);

    /**
     * handleViewRequest - ניתוב חכם לפי סוג הבקשה:
     * - אם זו טיוטה מהשנה הנוכחית: המשתמש מועבר למסך העריכה הפעיל.
     * - בכל מקרה אחר (בקשה סגורה או ישנה): המשתמש מועבר למסך צפייה בלבד (ReadOnly).
     */
    const handleViewRequest = (req) => {
        const isEditableDraft = req.status === 'draft' && req.academicYear === CURRENT_ACADEMIC_YEAR;
        if (isEditableDraft) {
            dispatch(setCurrentRequest(req));
            navigate('/request');
        } else {
            navigate(`/request/view/${req._id}`);
        }
    };

   /**
     * לוגיקת פיצול הנתונים (Data Splitting):
     *  כדי לאפשר תצוגה נקייה ומאורגנת למשתמש.
     */
    // א. טיוטה פעילה: הבקשה היחידה שהמשתמש יכול להמשיך לערוך כרגע.
    const activeDraft = userRequests.filter(
        req => req.status === 'draft' && req.academicYear === CURRENT_ACADEMIC_YEAR
    );
    // ב. היסטוריה: כל מה שכבר נשלח (בין אם אושר, נדחה או בטיפול).
    const history = userRequests.filter(
        req => req.status !== 'draft'
    );
    // ג. טיוטות שפגו: בקשות שהתחילו בשנה שעברה אך מעולם לא הוגשו.
    const expiredDrafts = userRequests.filter(
        req => req.status === 'draft' && req.academicYear < CURRENT_ACADEMIC_YEAR
    );

    
        return (
            <div className="min-h-screen bg-slate-50 px-4 py-10" dir="rtl">
                <div className="max-w-3xl mx-auto">
    
                    {/* ── Page Header ── */}
                    <div className="flex items-start justify-between flex-row-reverse flex-wrap gap-4 mb-10">
                        <div className="text-right">
                            <h2 className="text-2xl font-black text-slate-900 mb-1">מרכז הבקשות שלי</h2>
                            <p className="text-sm text-slate-400 font-medium">
                                {userRequests.length > 0
                                    ? `${userRequests.length} בקשות בסך הכל`
                                    : 'טרם הוגשו בקשות'}
                            </p>
                        </div>
                        <span className="history-page-badge">📁 ארכיון בקשות</span>
                    </div>
    
           {loading ? (
                              <HistorySkeleton cards={3} />
                          ) : userRequests.length === 0 ? (
                              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm text-center py-20 px-8">
                                  <div className="text-5xl mb-4">📭</div>
                                  <p className="text-slate-600 font-bold text-base mb-6">לא נמצאו בקשות במערכת.</p>
                                  <button onClick={() => navigate('/request')} className="history-primary-btn">
                                      הגש בקשה חדשה ←
                                  </button>
                              </div>
                          ) : (
                              <div className="flex flex-col gap-8">
          
                                  {activeDraft.length > 0 && (
                                      <section>
                                          <div className="flex items-center flex-row-reverse gap-3 mb-4">
                                              <span className="history-section-label history-section-label--accent">
                                                  ✏️ טיוטה פעילה — {CURRENT_ACADEMIC_YEAR}
                                              </span>
                                              <span className="history-count-badge">{activeDraft.length}</span>
                                              <div className="flex-1 h-px bg-blue-100" />
                                          </div>
                                          <div className="flex flex-col gap-3">
                                              {activeDraft.map(req => (
                                                  <RequestCard key={req._id} req={req} onAction={handleViewRequest} />
                                              ))}
                                          </div>
                                      </section>
                                  )}
                            {/* חלק ב': היסטוריה */}
                            <section>
                                <div className="flex items-center flex-row-reverse gap-3 mb-4">
                                    <span className="history-section-label">📋 היסטוריית בקשות</span>
                                    <span className="history-count-badge">{history.length}</span>
                                    <div className="flex-1 h-px bg-slate-100" />
                                </div>
                                {history.length > 0 ? (
                                    <div className="flex flex-col gap-3">
                                        {history.map(req => (
                                            <RequestCard key={req._id} req={req} onAction={handleViewRequest} />
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-slate-400 text-sm font-semibold text-right py-4">
                                        אין בקשות קודמות לצפייה.
                                    </p>
                                )}
                            </section>
    
                            {/* חלק ג': טיוטות שפגו */}
                            {expiredDrafts.length > 0 && (
                                <section>
                                    <div className="flex items-center flex-row-reverse gap-3 mb-4">
                                        <span className="history-section-label">
                                            🕐 טיוטות שפג תוקפן ({expiredDrafts.map(r => r.academicYear).join(', ')})
                                        </span>
                                        <span className="history-count-badge">{expiredDrafts.length}</span>
                                        <div className="flex-1 h-px bg-slate-100" />
                                    </div>
                                    <div className="flex flex-col gap-3">
                                        {expiredDrafts.map(req => (
                                            <RequestCard key={req._id} req={req} onAction={handleViewRequest} />
                                        ))}
                                    </div>
                                </section>
                            )}
    
                        </div>
                    )}
                </div>
            </div>
        );
    };
    
    // ─── Request Card ─────────────────────────────────────────────────────────────
    const RequestCard = ({ req, onAction }) => {
        const getStatusLabel = (status) => {
            switch (status) {
                case 'draft':    return 'טיוטה';
                case 'waiting':  return 'בטיפול';
                case 'approved': return 'אושר';
                case 'rejected': return 'נדחה';
                default:         return status;
            }
        };
    
        const isEditable = req.status === 'draft' && req.academicYear === CURRENT_ACADEMIC_YEAR;
        const isExpired  = req.status === 'draft' && req.academicYear < CURRENT_ACADEMIC_YEAR;
    
        return (
            <div className={`history-card ${isExpired ? 'history-card--expired' : ''}`} dir="rtl">
    
                {/* פס צבעוני בצד ימין */}
                {!isExpired && <div className={`history-card-accent history-card-accent--${req.status}`} />}
    
                <div className="flex items-center justify-between gap-4 px-6 py-5">
    
                    {/* בועת שנה + פרטים */}
                    <div className="flex items-center gap-4 flex-row-reverse flex-1 min-w-0">
                        <div className={`history-year-bubble ${isExpired ? 'history-year-bubble--expired' : ''}`}>
                            <span className="history-year-label">שנה</span>
                            <span className="history-year-number">{String(req.academicYear).slice(-2)}</span>
                        </div>
                        <div className="text-right">
                            <h3 className="text-sm font-bold text-slate-800 mb-1.5">
                                בקשת מלגה לשנת {req.academicYear}
                            </h3>
                            <span className={`history-chip history-chip--${isExpired ? 'expired' : req.status}`}>
                                {isExpired ? 'טיוטה שפגה' : getStatusLabel(req.status)}
                            </span>
                        </div>
                    </div>
    
                    {/* כפתור פעולה */}
                    <button
                        className={`history-card-btn history-card-btn--${isEditable ? 'edit' : isExpired ? 'expired' : 'view'}`}
                        onClick={() => onAction(req)}
                       
                    >
                        {isEditable ? 'המשך עריכה' : 'צפייה בפרטים'}
                    </button>
                </div>
            </div>
        );
    };
    
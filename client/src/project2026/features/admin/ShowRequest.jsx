import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAdminWaitingAsync } from "../../redux/requestSlice";
import { RequestDetails } from "./RequestDetails";
import "../../styles/admin.css";
import { TableSkeleton } from '../request/SkeletonLoaders';

/**
 * ShowRequest - דף ניהול בקשות מלגה (פאנל מנהל).
 * מאפשר סינון, מיון וצפייה בבקשות הממתינות לאישור.
 */
export const ShowRequest = () => {
  const dispatch = useDispatch();
  const { allRequests, loading, error } = useSelector(state => state.request);
  // מצב פנימי לניהול פילטרים ומיון
  const [filters, setFilters] = useState({
    tz: '', city: '', minIncome: '', minBrothers: '',
    sortBy: 'date', sortOrder: 'asc',
  });
  const isFirstRender = useRef(true);
  // טעינה ראשונית של הנתונים
  useEffect(() => {
    dispatch(fetchAdminWaitingAsync());
  }, [dispatch]);

  /** * Effect להפעלה אוטומטית של מיון.
    * בכל פעם שהמשתמש משנה את סדר המיון ב-Select, נשלחת קריאה מעודכנת לשרת.
    */
useEffect(() => {
    if (isFirstRender.current) {
        isFirstRender.current = false;
        return; // מדלג בטעינה הראשונה — ה-useEffect הראשון כבר דאג לזה
    }
    handleFilter();
}, [filters.sortBy, filters.sortOrder]);

  /** ביצוע סינון: שליחת פרמטרי חיפוש ל-API (Server-side Filtering) */
  const handleFilter = () => {
    const activeFilters = Object.fromEntries(
      Object.entries(filters).filter(([_, v]) => v !== '')
    );
    dispatch(fetchAdminWaitingAsync(activeFilters));
  };

  /** איפוס כל הפילטרים וחזרה לרשימה המלאה */
  const handleReset = () => {
    setFilters({ tz: '', city: '', minIncome: '', minBrothers: '', sortBy: 'date', sortOrder: 'asc' });
    dispatch(fetchAdminWaitingAsync({}));
  };
  const setFilter = (key, val) => setFilters(p => ({ ...p, [key]: val }));
  // if (loading) return (
  //   <div className="admin-page">
  //     <div className="admin-spinner-wrap"><div className="admin-spinner" /></div>
  //   </div>
  // );

  if (error) return (
    <div className="admin-page">
      <div className="admin-error">⚠ שגיאה בטעינת הנתונים: {error.message || error}</div>
    </div>
  );

  return (
    <div className="admin-page" dir="rtl">

      {/* ── כותרת עמוד ── */}
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">ניהול בקשות מלגה</h1>
          <p className="admin-page-subtitle">
            {allRequests?.length
              ? `${allRequests.length} בקשות ממתינות לטיפול`
              : 'אין בקשות ממתינות כרגע'}
          </p>
        </div>
        <div className="admin-title-badge">🗂 פאנל מנהל</div>
      </div>

      {/* ── פאנל סינון ── */}
      <div className="filter-panel">
        <div className="filter-panel-title">🔍 סינון ומיון</div>
        <div className="filter-grid">

          <div className="filter-field">
            <label className="filter-label">תעודת זהות</label>
            <input className="filter-input" placeholder="000000000"
              value={filters.tz} onChange={e => setFilter('tz', e.target.value)} />
          </div>

          <div className="filter-field">
            <label className="filter-label">עיר</label>
            <input className="filter-input" placeholder="תל אביב..."
              value={filters.city} onChange={e => setFilter('city', e.target.value)} />
          </div>

          <div className="filter-field">
            <label className="filter-label">תשלום שנתי מינימלי</label>
            <input className="filter-input" type="number" placeholder="10,000 ₪"
              value={filters.minIncome} onChange={e => setFilter('minIncome', e.target.value)} />
          </div>

          <div className="filter-field">
            <label className="filter-label">מספר ילדים מינימלי</label>
            <input className="filter-input" type="number" placeholder="2"
              value={filters.minBrothers} onChange={e => setFilter('minBrothers', e.target.value)} />
          </div>

          <div className="filter-field">
            <label className="filter-label">מיין לפי</label>
            <select className="filter-input" value={filters.sortBy}
              onChange={e => setFilter('sortBy', e.target.value)}>
              <option value="date">תאריך הגשה</option>
              <option value="income">שכר שנתי</option>
              <option value="brothers">מספר ילדים</option>
            </select>
          </div>

          <div className="filter-field">
            <label className="filter-label">סדר מיון</label>
            <select className="filter-input" value={filters.sortOrder}
              onChange={e => setFilter('sortOrder', e.target.value)}>
              <option value="asc">עולה ↑</option>
              <option value="desc">יורד ↓</option>
            </select>
          </div>

          <div className="filter-field filter-actions">
            <label className="filter-label">&nbsp;</label>
            <div className="filter-btns-row">
              <button className="filter-btn primary" onClick={handleFilter}>🔍 סנן</button>
              <button className="filter-btn secondary" onClick={handleReset}>איפוס</button>
            </div>
          </div>

        </div>
      </div>

      {/* ── טבלה / Empty ── */}
      {!loading && !allRequests?.length ? (
             <div className="admin-empty">
               <div className="admin-empty-icon">📭</div>
               <p>אין בקשות הממתינות לאישור כרגע</p>
             </div>
           ) : (
             <div className="admin-table-wrap">
               <table className="admin-table">
                 <thead>
                   <tr>
                     <th style={{ width: 44 }} />
                     <th>תעודת זהות</th>
                     <th>שם פרטי</th>
                     <th>שם משפחה</th>
                     <th>מגמה</th>
                     <th>סטטוס</th>
                     <th>פעולות</th>
                   </tr>
                 </thead>
                 <tbody>
                                      {loading
                     ? <TableSkeleton rows={5} />
                     : allRequests.map(req => <RequestDetails key={req._id} row={req} />)
                   }
                 </tbody>
               </table>
             </div>
           )}
     
         </div>
       );
     };
     
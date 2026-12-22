import { useSelector, useDispatch } from "react-redux";
import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { CURRENT_ACADEMIC_YEAR } from "../../utils/dateUtils";
import { fetchUserHistoryAsync } from "../../redux/requestSlice";
import "../../styles//status.css";

// ─── Status Config ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  approved:  { icon: "✅", text: "אושרה סופית",      cls: "approved"  },
  rejected:  { icon: "❌", text: "נדחתה",             cls: "rejected"  },
  submitted: { icon: "🔍", text: "הוגשה - בבדיקה",   cls: "submitted" },
  draft:     { icon: "📝", text: "טיוטה (טרם הוגש)", cls: "draft"     },
  waiting:   { icon: "⏳", text: "בטיפול ועדה",       cls: "waiting"   },
};

// ─── Status Component ─────────────────────────────────────────────────────────
export const Status = () => {
  const dispatch = useDispatch();
  const [showAppeal, setShowAppeal] = useState(false);
  const [appealText, setAppealText] = useState("");

  // ── Redux (לוגיקה מקורית שמורה) ──────────────────────────────────────────
  const { userRequests, loading } = useSelector(state => state.request);
  const currentUser  = useSelector(state => state.user.currentUser);
  const activeDraft  = useSelector(state => state.request.currentRequest);

  // נטען מחדש בכל כניסה לדף, כדי להציג את החלטת המנהל העדכנית
  useEffect(() => {
    dispatch(fetchUserHistoryAsync());
  }, [dispatch]);

  const currentRequest = userRequests.find(req => req.academicYear === CURRENT_ACADEMIC_YEAR);

  // ── Appeal (לוגיקה מקורית שמורה) ─────────────────────────────────────────
  const handleSubmitAppeal = () => {
    if (!appealText) return;
    Swal.fire({
      icon: "success",
      title: "הערעור נשלח בהצלחה!",
      text: "צוות המלגות יבחן את פנייתך שנית.",
      confirmButtonText: "סגור",
    }).then(() => { setAppealText(""); setShowAppeal(false); });
  };

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="status-page">
        <div className="status-state-wrap">
          <div className="status-loading-spinner" />
        </div>
      </div>
    );
  }

  // ── Empty state ───────────────────────────────────────────────────────────
  if (!currentRequest || !currentUser) {
    return (
      <div className="status-page">
        <div className="status-state-wrap">
          <div className="status-empty-card">
            <div className="status-empty-icon">📭</div>
            <div className="status-empty-title">לא נמצאה בקשה פעילה</div>
            <p className="status-empty-desc">
              לא נמצאה בקשה לשנת {CURRENT_ACADEMIC_YEAR}.<br />
              ניתן להגיש בקשה חדשה דרך עמוד "הגשת בקשה".
            </p>
          </div>
        </div>
      </div>
    );
  }

  const statusKey = currentRequest.status || "waiting";
  const { icon, text, cls } = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.waiting;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="status-page">
      <div style={{ maxWidth: 580, margin: "0 auto" }}>

        {/* כותרת */}
        <div className="status-page-title">
          📊 סטטוס בקשת המלגה שלך
          <span className="status-year-badge">שנת {CURRENT_ACADEMIC_YEAR}</span>
        </div>

        {/* כרטיס ראשי */}
        <div className="status-card">
          <div className={`status-top-bar ${cls}`} />

          <div className="status-card-body">

            {/* שורת סטטוס + תאריך עדכון */}
            <div className="status-header-row">
              <span className={`status-badge ${cls}`}>
                <span className="status-badge-icon">{icon}</span>
                {text}
              </span>
              <span className="status-updated">
                עדכון אחרון:{" "}
                {new Date(currentRequest.updatedAt).toLocaleDateString("he-IL")}
              </span>
            </div>

            {/* פרטי הבקשה */}
            <div className="status-section-title">פרטי הבקשה</div>
            <div className="status-info-grid">
              <div className="status-info-item">
                <div className="status-info-label">שם מגיש</div>
                <div className="status-info-value">
                  {currentUser.firstName} {currentUser.lastName}
                </div>
              </div>
              <div className="status-info-item">
                <div className="status-info-label">מגמה</div>
                <div className="status-info-value">
                  {activeDraft?.school?.megama || "לא צוין"}
                </div>
              </div>
              <div className="status-info-item">
                <div className="status-info-label">שנת לימודים</div>
                <div className="status-info-value">{CURRENT_ACADEMIC_YEAR}</div>
              </div>
              <div className="status-info-item">
                <div className="status-info-label">תעודת זהות</div>
                <div className="status-info-value">{currentUser.tz}</div>
              </div>
            </div>

            {/* בלוק דחייה + ערעור */}
            {currentRequest.status === "rejected" && (
              <div className="rejection-box">
                <div className="rejection-title">
                  ❌ דבר הוועדה
                </div>
                <div className="rejection-reason">
                  {currentRequest.rejectionReason || "לא צוינה סיבה ספציפית"}
                </div>

                {!showAppeal ? (
                  <button className="appeal-btn" onClick={() => setShowAppeal(true)}>
                    הגש ערעור על ההחלטה
                  </button>
                ) : (
                  <div>
                    <textarea
                      className="appeal-textarea"
                      placeholder="פרט כאן את סיבות הערעור שלך..."
                      value={appealText}
                      onChange={(e) => setAppealText(e.target.value)}
                    />
                    <button
                      className="appeal-submit-btn"
                      onClick={handleSubmitAppeal}
                      disabled={!appealText}
                    >
                      שלח ערעור
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* בלוק טיוטה */}
            {currentRequest.status === "draft" && (
              <div className="draft-box">
                ⚠️ הבקשה שמורה כטיוטה ועדיין לא הוגשה לבדיקה.
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

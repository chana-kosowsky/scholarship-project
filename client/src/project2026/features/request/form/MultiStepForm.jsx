import React, { useEffect, useState } from "react";
import { useCallback } from 'react';
import { useDispatch, useSelector } from "react-redux";
import { deleteDraftAsync, updateDraftAsync } from "../../../redux/requestSlice";
import { CURRENT_ACADEMIC_YEAR } from "../../../utils/dateUtils";
import "../../../styles/request.css";
import { useParams } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
/**
 * MultiStepForm - מנוע ניהול הטופס הרב-שלבי.
 * רכיב זה אחראי על:
 * 1. ניהול הצעדים (Steps) והתקדמות המשתמש.
 * 2. וולידציה חוסמת - מניעת מעבר לשלב הבא אם השלב הנוכחי לא תקין.
 * 3. סנכרון אוטומטי לשרת (Auto-save) במעבר בין שלבים.
 * 4. ניהול הרשאות צפייה/עריכה (IsLocked) בהתאם לסטטוס הבקשה.
 */
export const MultiStepForm = (props) => {
  const { isGuest } = props;
  const { id } = useParams();
  const isViewMode = !!id;
  //הפיכת הילדים למערך
  const children = React.Children.toArray(props.children);
  const steps = children.length;
  const [currentStep, setCurrentStep] = useState(0);
  const [stepsValidity, setStepsValidity] = useState({});

  const dispatch = useDispatch();
  const currentRequest = useSelector(state => state.request.currentRequest);
  const viewedHistoryRequest = useSelector(state => state.request.viewedHistoryRequest);
  const dataToShow = isViewMode ? viewedHistoryRequest : currentRequest;



  const stepsMapping = ["personal", "family", "school", "bank", "summary"];
  //לוגיקת נעילה
  const isExpired = !isViewMode && currentRequest?.status === 'draft' && currentRequest?.academicYear < CURRENT_ACADEMIC_YEAR;

  const isLocked = isViewMode || (currentRequest?.status !== 'draft') || isExpired || isGuest;

  /**
     * updateStepValidity - פונקציה המוזרקת לכל שלב.
     * משתמשת ב-useCallback כדי למנוע לולאות רינדור אינסופיות.
     */
  const updateStepValidity = useCallback((index, isValid) => {
    setStepsValidity((prev) => {
      // אם הערך לא באמת השתנה, אל תעשה כלום (זה מה שמונע את הלולאה האינסופית!)
      if (prev[index] === isValid) return prev;
      return { ...prev, [index]: isValid };
    });
  }, []);

  const canGoNext = stepsValidity[currentStep] !== false;
  const canGoPrev = currentStep > 0;

  /**
    * syncWithServer - שמירת הנתונים בשרת.
    * מופעלת בכל פעם שהמשתמש לוחץ על "הבא" או מנסה לרענן את הדף.
    */
  
  const syncWithServer = useCallback( async(index) => {
    if (isLocked || isViewMode) return;
    const categoryName = stepsMapping[index];
    const categoryData = currentRequest?.[categoryName];
    if (categoryName && categoryName !== "summary" && categoryData) {
     try {
        // ה-unwrap וה-toast חייבים להיות כאן בפנים
        await dispatch(updateDraftAsync({ [categoryName]: categoryData })).unwrap();
        toast.success('נשמר ✓');
      } catch (error) {
        console.error("שגיאה בשמירה:", error);
        toast.error('שגיאה בשמירה');
      }
    }
  }, [isLocked, isViewMode, currentRequest, dispatch, stepsMapping]);


  const next = () => {
    if (!canGoNext) return;
    syncWithServer(currentStep); // שמירה בשרת
    if (currentStep < steps - 1) setCurrentStep(currentStep + 1);
  };

  const prev = () => {
    if (!canGoPrev) return;
    setCurrentStep(currentStep - 1); // בחזרה אחורה רק משנים שלב (המידע כבר ברידקס)
  };
  useEffect(() => {
    const handleBeforeUnload = () => {
      // כשמשתמש מנסה לרענן או לסגור, אנחנו "דוחפים" שמירה אחרונה
      syncWithServer(currentStep);
    };
    //שמירת המידע של השלב הנוכחי בשרת לפני סגירת הדפדפן
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [currentStep, syncWithServer]); // מאזין לשינויים כדי שהשמירה תהיה מעודכנת

  // חישוב רוחב פס ההתקדמות
  const progressWidth = (currentStep / (steps - 1)) * 100;
  //טיפול במחיקת הטיוטה

  const handleDeleteDraft = () => {
    Swal.fire({
      title: 'האם את בטוחה?',
      text: "כל הנתונים שהזנת בטיוטה הנוכחית יימחקו לצמיתות!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'כן, מחק טיוטה',
      cancelButtonText: 'ביטול',
      reverseButtons: true // מתאים לעברית (אישור מימין)
    }).then((result) => {
      if (result.isConfirmed) {
        // שולחים למחיקה רק אם יש ID לבקשה
        if (currentRequest?._id) {
          dispatch(deleteDraftAsync(currentRequest._id));
        }
      }
    });
  };


  return (
    <div className="multi-step-form">
      {/* באנר נעילה דינמי */}
      {isLocked && !isExpired && (
        <div className={`locked-banner ${isGuest ? "guest-mode" : ""}`}>
          <span className="lock-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-file-lock">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <rect x="9" y="11" width="6" height="6" rx="1"></rect>
              <path d="M12 11v-1a2 2 0 1 1 4 0v1"></path>
            </svg>
          </span>
          <div className="locked-text">
            {isGuest ? (
              <>
                <strong>מצב תצוגה בלבד</strong>
                <p>כדי למלא ולהגיש בקשה, עליך להתחבר למערכת.</p>
              </>
            ) : isViewMode ? (
              <div className="locked-text">
                {dataToShow?.academicYear < CURRENT_ACADEMIC_YEAR ? (
                  <>
                    <strong>צפייה בבקשת עבר</strong>
                    <p>בקשה זו משנת {dataToShow?.academicYear} ואינה ניתנת לעריכה.</p>
                  </>
                ) : (
                  <>
                    <strong>הבקשה נעולה</strong>
                    <p>הבקשה לשנת {dataToShow?.academicYear} כבר הוגשה ואינה ניתנת לשינוי.</p>
                  </>
                )}
              </div>
            ) : (
              <>
                <strong>הטופס נעול לצפייה בלבד</strong>
                <p>
                  הבקשה הוגשה בסטטוס:
                  {currentRequest?.status === 'waiting' ? ' ממתין לאישור' :
                    currentRequest?.status === 'approved' ? ' אושרה' :
                      currentRequest?.status === 'rejected' ? ' נדחתה' : ` ${currentRequest?.status}`}
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* באנר פקיעת תוקף נשאר נפרד כי הוא התראה קריטית יותר */}
      {isExpired && (
        <div className="locked-banner expired">
          <span>⚠️</span>
          <div className="locked-text">
            <strong>הטיוטה פגה</strong>
            <p>טיוטה זו משנת {currentRequest.academicYear} אינה רלוונטית לשנת הלימודים הנוכחית.</p>
          </div>
        </div>
      )}
      <div className="step-indicator">

        {/* פס התקדמות ויזואלי */}
        <div
          className="progress-line"
          style={{
            width: `calc(${progressWidth}% - ${currentStep === steps - 1 ? '40px' : '20px'})`,
            right: '20px',    /* העוגן בצד ימין */
            left: 'auto'      /* ביטול הצמדה לשמאל */
          }}
        />

        {children.map((x, i) => (
          <button
            key={i}
            className={`step-btn ${i === currentStep ? "active" : ""} ${i < currentStep ? "completed" : ""}`}
            onClick={() => {
              if (isLocked) {
                setCurrentStep(i);
              }
              else if (stepsValidity[currentStep] !== false) {
                syncWithServer(currentStep);
                setCurrentStep(i);
              }
            }}
            disabled={!isLocked && stepsValidity[currentStep] === false && i > currentStep}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="step-content">
        {React.cloneElement(children[currentStep], {
          key: `${isViewMode ? 'view' : 'edit'}-${currentStep}-${dataToShow?._id ?? 'empty'}`,
          stepIndex: currentStep,
          onValidate: updateStepValidity,
          isLocked: isLocked,
          data: dataToShow
        })}
      </div>

      {!isLocked && !isViewMode && currentRequest?.academicYear === CURRENT_ACADEMIC_YEAR && (
        <button
          type="button"
          className="nav-btn delete-draft-btn"
          onClick={handleDeleteDraft}
        >
          🗑️ איפוס ומחיקת טיוטה
        </button>
      )}

      <div className="step-navigation">
        <button className="nav-btn prev-btn" onClick={prev} disabled={!canGoPrev}>
          קודם
        </button>
        <button className="nav-btn next-btn" onClick={next} disabled={!canGoNext || currentStep === steps - 1}>
          {currentStep === steps - 2 ? "לסיכום" : "הבא"}
        </button>
      </div>
    </div>
  );
};
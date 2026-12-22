import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loginAsync } from "../../redux/userSlice";
import { useNavigate, NavLink } from "react-router-dom";
import Swal from "sweetalert2";
import { fetchCurrentDraftAsync } from "../../redux/requestSlice";
import "../../styles/auth.css";
import { PasswordToggle } from "./PasswordToggle";

// ─── Logo Icon ───────────────────────────────────────────────────────────────
const PaperPlaneIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13" />
    <path d="M22 2L15 22L11 13L2 9L22 2Z" />
  </svg>
);

// ─── SignIn Component ─────────────────────────────────────────────────────────

/**
 * SignIn Component - מסך הכניסה המעודכן.
 * כולל לוגיקת אימות, ניהול שגיאות וניווט אוטומטי למשתמשים מחוברים.
 */
export const SignIn = () => {
  const [signUser, setSignUser] = useState({ tz: "", password: "" });
  const [errors, setErrors] = useState({ tz: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const currentUser = useSelector(state => state.user.currentUser);

  // 2. אפקט שמאזין לשינוי במשתמש ומנווט אוטומטית
  useEffect(() => {
    if (currentUser) {
      // replace: true מונע חזרה לדף הכניסה בלחיצה על "אחורה" בדפדפן
      navigate("/home", { replace: true });
    }
  }, [currentUser, navigate]);
  /**
   * טיפול בשליחת הטופס (Submission Logic).
   */
  const checkUser = async (e) => {
    e.preventDefault();

    let newErrors = {};
    if (!signUser.tz) newErrors.tz = "תעודת זהות חובה";
    if (!signUser.password) newErrors.password = "סיסמה חובה";
    setErrors(newErrors);

    if (newErrors.tz || newErrors.password) return;

    try {
      const user = await dispatch(
        loginAsync({ tz: signUser.tz, password: signUser.password })
      ).unwrap();

      dispatch(fetchCurrentDraftAsync());

      Swal.fire({
        title: "ברוך שובך!",
        text: `שלום ${user.firstName}, מעביר אותך ...`,
        icon: "success",
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
      }).then(() => navigate("/home"));

    } catch (errorMessage) {
      Swal.fire({
        title: "שגיאת התחברות",
        text: errorMessage || "תעודת זהות או סיסמה שגויים",
        icon: "error",
        confirmButtonText: "נסה שוב",
      });
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="auth-wrapper">
      <div className="auth-card">

        {/* לוגו */}
        <div className="auth-header">
          <div className="auth-logo-row">
            <div className="auth-logo-icon"><PaperPlaneIcon /></div>
            <span className="auth-logo-name">ScholarStep</span>
          </div>
          <h2 className="auth-title">ברוך הבא</h2>
          <p className="auth-subtitle">הזן את פרטיך כדי להיכנס למערכת</p>
        </div>

        {/* טופס */}
        <form onSubmit={checkUser} noValidate>

          {/* תעודת זהות */}
          <div className="field-wrapper">
            <input
              id="tz"
              type="text"
              placeholder=" "
              className={errors.tz ? "input-error" : ""}
              onChange={(e) => {
                setSignUser({ ...signUser, tz: e.target.value });
                setErrors({ ...errors, tz: "" });
              }}
              autoComplete="off"
            />
            <label htmlFor="tz">תעודת זהות</label>
            {errors.tz && <p className="error-message">⚠ {errors.tz}</p>}
          </div>

          {/* סיסמה */}
          <div className="field-wrapper">
            <input
              id="userPassword"
              type={showPassword ? "text" : "password"}
              placeholder=" "
              className={errors.password ? "input-error" : ""}
              onChange={(e) => {
                setSignUser({ ...signUser, password: e.target.value });
                setErrors({ ...errors, password: "" });
              }}
              autoComplete="current-password"
            />
            <label htmlFor="userPassword">סיסמה</label>
            <PasswordToggle visible={showPassword} onToggle={() => setShowPassword(v => !v)} />
            {errors.password && <p className="error-message">⚠ {errors.password}</p>}
          </div>

          <button type="submit" className="auth-submit-btn">
            כניסה למערכת ←
          </button>
        </form>

        {/* קישור להרשמה */}
        <p className="auth-footer">
          עדיין אין לך חשבון?{" "}
          <NavLink to="/signUp" className="auth-footer-link">
            הרשמה עכשיו
          </NavLink>
        </p>
      </div>
    </div>
  );
};

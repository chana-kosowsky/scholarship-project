import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { registerAsync } from "../../redux/userSlice";
import { useNavigate, NavLink } from "react-router-dom";
import Swal from "sweetalert2";
import "../../styles/auth.css";
import { useFormValidation } from "../../hooks/useFormValidation";
import { rules } from "../../utils/validationRules";
import { PasswordToggle } from "./PasswordToggle";

// ─── Logo Icon ───────────────────────────────────────────────────────────────
const PaperPlaneIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13" />
    <path d="M22 2L15 22L11 13L2 9L22 2Z" />
  </svg>
);

/**
 * Single Field - רכיב שדה קלט גנרי
 * שופר כדי לתמוך ברשימת הצעות (datalist) עבור השלמה אוטומטית
 */
const Field = ({ type = "text", label, value, error, onChange, onBlur, autoComplete, suggestions = [] }) => {
  // יצירת מזהה ייחודי לרשימה כדי לקשר בין ה-input ל-datalist
  const listId = `list-${label.replace(/\s+/g, '')}`;
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="field-wrapper">
      <input
        type={isPassword && showPassword ? "text" : type}
        placeholder=" "
        value={value}
        className={error ? "input-error" : ""}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete={autoComplete}
        // הוספת הקישור לרשימה
        list={suggestions.length > 0 ? listId : undefined}
      />
      <label>{label}</label>
      {isPassword && (
        <PasswordToggle visible={showPassword} onToggle={() => setShowPassword(v => !v)} />
      )}

      {/* יצירת רשימת האפשרויות שהדפדפן מציג למשתמש */}
      {suggestions.length > 0 && (
        <datalist id={listId}>
          {suggestions.map((s, i) => (
            <option key={i} value={s} />
          ))}
        </datalist>
      )}

      {error && <p className="error-message">⚠ {error}</p>}
    </div>
  );
};

// ─── SignUp Component ─────────────────────────────────────────────────────────
/**
 * SignUp - קומפוננטת רישום משתמש חדש.
 * מנהלת טופס הכולל וולידציה בזמן אמת (onBlur) ושליחת הנתונים לשרת.
 */

export const SignUp = () => {
  const [logUser, setLogUser] = useState({
    tz: "", firstName: "", lastName: "", email: "", password: "",
  });
  const { errors, validateField } = useFormValidation(rules, 0, () => { });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const currentUser = useSelector(state => state.user.currentUser);
  //רשימת דומינים נפוצים להצעה
  const domains = ["gmail.com", "outlook.com", "yahoo.com", "hotmail.com", "icloud.com"];
  const [emailSuggestions, setEmailSuggestions] = useState([]);
  // 2. ניווט אוטומטי ברגע שיש משתמש
  useEffect(() => {
    if (currentUser) {
      navigate("/home", { replace: true });
    }
  }, [currentUser, navigate]);

  /**
     * handleEmailChange - ניהול השלמה אוטומטית למייל
     * פונקציה זו בונה הצעות המבוססות על מה שהמשתמש הקליד לפני ואחרי ה-@
     */
  const handleEmailChange = (e) => {
    const val = e.target.value;
    setLogUser({ ...logUser, email: val });

    if (val.includes("@")) {
      const [username, domainPart] = val.split("@");
      // מציע השלמות שמתחילות במה שהמשתמש הקליד בחלק של הדומיין
      const matches = domains
        .filter(d => d.startsWith(domainPart))
        .map(d => `${username}@${d}`);
      setEmailSuggestions(matches);
    } else {
      setEmailSuggestions([]);
    }
  };

  const handleBlur = (name, value) => validateField(name, value);

  // Submit 
  const checkUser = async (e) => {
    e.preventDefault();
    const fieldResults = Object.keys(logUser).map(key =>
      validateField(key, logUser[key])
    );

    const isFormValid = fieldResults.every(isValid => isValid === true);

    if (!isFormValid) {
      return; // ה-Hook כבר יציג את הודעות השגיאה ב-UI
    }
    try {
      await dispatch(registerAsync(logUser)).unwrap();
        Swal.fire({
        icon: "success",
        title: "נרשמת בהצלחה!",
        text: "המערכת קלטה את פרטיך!",
        timer: 1500,
        showConfirmButton: false,
      });


    } catch (errorMessage) {
      Swal.fire({
        icon: "error",
        title: "אופס...",
        text: errorMessage || "שגיאה בחיבור לשרת",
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
          <h2 className="auth-title">יצירת חשבון</h2>
          <p className="auth-subtitle">מלא את הפרטים וקבל גישה מלאה למערכת</p>
        </div>

        {/* טופס */}
        <form onSubmit={checkUser} noValidate>
          <Field
            label="תעודת זהות"
            value={logUser.tz}
            error={errors.tz}
            onChange={(e) => setLogUser({ ...logUser, tz: e.target.value })}
            onBlur={(e) => handleBlur("tz", e.target.value)}
            autoComplete="off"
          />
          <Field
            label="שם פרטי"
            value={logUser.firstName}
            error={errors.firstName}
            onChange={(e) => setLogUser({ ...logUser, firstName: e.target.value })}
            onBlur={(e) => handleBlur("firstName", e.target.value)}
          />
          <Field
            label="שם משפחה"
            value={logUser.lastName}
            error={errors.lastName}
            onChange={(e) => setLogUser({ ...logUser, lastName: e.target.value })}
            onBlur={(e) => handleBlur("lastName", e.target.value)}
          />
          <Field
            type="email"
            label="אימייל"
            value={logUser.email}
            error={errors.email}
            onChange={handleEmailChange}
            onBlur={(e) => handleBlur("email", e.target.value)}
            autoComplete="email"
            suggestions={emailSuggestions}
          />
          <Field
            type="password"
            label="סיסמה"
            value={logUser.password}
            error={errors.password}
            onChange={(e) => setLogUser({ ...logUser, password: e.target.value })}
            onBlur={(e) => handleBlur("password", e.target.value)}
            autoComplete="new-password"
          />

          <button type="submit" className="auth-submit-btn">
            הרשמה ←
          </button>
        </form>

        {/* קישור לכניסה */}
        <p className="auth-footer">
          כבר יש לך חשבון?{" "}
          <NavLink to="/signIn" className="auth-footer-link">
            כניסה למערכת
          </NavLink>
        </p>
      </div>
    </div>
  );
};

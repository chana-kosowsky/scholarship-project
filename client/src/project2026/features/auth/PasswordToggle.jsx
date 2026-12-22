import { Eye, EyeOff } from "lucide-react";

/** כפתור עין להצגה ולהסתרה של הסיסמה בתוך שדה הקלט */
export const PasswordToggle = ({ visible, onToggle }) => (
  <button
    type="button"
    className="password-toggle"
    onClick={onToggle}
    aria-label={visible ? "הסתרת הסיסמה" : "הצגת הסיסמה"}
  >
    {visible ? <EyeOff size={20} /> : <Eye size={20} />}
  </button>
);

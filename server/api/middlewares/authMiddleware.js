
import jwt from "jsonwebtoken";
import rateLimit from 'express-rate-limit';
/**
 * Authentication & Authorization Middlewares
 * שכבת הגנה המאמתת את זהות המשתמש ובודקת הרשאות גישה (RBAC).
 */

export const auth = (req, res, next) => {
    // 1. שליפת הטוקן מהעוגיות  
    const token = req.cookies.accessToken;

    // 2. בדיקה אם קיים טוקן
    if (!token) {
        return res.status(401).json({ message: "אין הרשאה, אנא התחבר למערכת" });
    }

    try {
        // 3. אימות הטוקן באמצעות המפתח הסודי
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 4. הוספת פרטי המשתמש (מ.ז ותפקיד) לאובייקט הבקשה
        req.user = decoded; 
        
        next(); // מעבר לפונקציה הבאה (הקונטרולר)
  } catch (err) {
        return res.status(401).json({ message: "הטוקן אינו תקין או פג תוקף" })
    }
};

// בדיקת ספרת הביקורת של תעודת זהות
const isValidIsraeliID = (id) => {
    let strID = String(id).trim();
    if (strID.length > 9 || isNaN(strID)) return false;
    strID = strID.padStart(9, '0');
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        let num = Number(strID[i]) * ((i % 2) + 1);
        sum += num > 9 ? num - 9 : num;
    }
    return sum % 10 === 0;
};

// מידלוואר חדש להרשמה בלבד
export const validateRegister = (req, res, next) => {
    const { tz, email, firstName, lastName } = req.body;
    const errors = [];

    if (!isValidIsraeliID(tz)) {
        errors.push("מספר תעודת הזהות אינו תקין");
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        errors.push("כתובת אימייל אינה תקינה");
    }
    if (!firstName || firstName.length < 2) {
        errors.push("שם פרטי לא תקין");
    }

    if (errors.length > 0) {
        return res.status(400).json({ message: "שגיאת הרשמה", errors });
    }
    next();
};

// מידלוואר אופציונלי לבדיקה אם המשתמש הוא מנהל (עבור דף צפייה בבקשות)
export const adminOnly = (req, res, next) => {
    // התפקיד נשמר בשדה role של המשתמש
    if (req.user && req.user.role === 'admin') { 

     return next();
    }
    const error = new Error('גישה נדחתה: דרושה הרשאת מנהל');
    error.statusCode = 403;
    next(error);
};
//הגבלת ניסיונות כניסה
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { message: "יותר מדי ניסיונות. נסה שוב בעוד 15 דקות." },
    standardHeaders: true,
    legacyHeaders: false,
})
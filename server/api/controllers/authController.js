import User from '../models/User.js'; // ייבוא שכבת ה-Model
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { normalizeTz } from '../utils/normalizeTz.js';

// ─── פונקציית עזר: יצירת שתי עוגיות ────────────────────────────────────────
// מרוכזת כאן כדי שלא נחזור על אותו קוד ב-register וב-login
const setAuthCookies = (res, userId, userRole) => {
    // accessToken — חי 15 דקות, נשלח בכל בקשה
    const accessToken = jwt.sign(
        { id: userId, role: userRole },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
    );
    // refreshToken — חי 7 ימים, נשלח רק ל-/auth/refresh
    const refreshToken = jwt.sign(
        { id: userId, role: userRole },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
    );

    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: false,      
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000              // 15 דקות במילישניות
    });
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000    // 7 ימים במילישניות
    });
};

//הרשמה
export const register = async (req, res,next) => {
     try {
        const { firstName, lastName,email, password } = req.body;
        const tz = normalizeTz(req.body.tz);

        // בדיקה אם המשתמש קיים
        const existingUser = await User.findOne({ tz });
        if (existingUser) return res.status(400).json({ message: "משתמש כבר קיים" });

        // הצפנת סיסמה
        const hashedPassword = await bcrypt.hash(password, 10);

        // שמירה ב-DB
        const newUser = new User({ tz, firstName, lastName,email, password: hashedPassword });
        await newUser.save();

        // יצירת טוקן
       setAuthCookies(res, newUser._id, newUser.role);

           res.status(201).json({
            user: {
                id: newUser._id,
                tz, firstName, lastName, email,
                role: newUser.role
            }
        });
    } catch (err) {
        next(err);
    }
};

//התחברות
export const login = async (req, res,next) => {
   try{
        const { password } = req.body;
        const tz = normalizeTz(req.body.tz);

        // חיפוש משתמש
        const user = await User.findOne({ tz });
        if (!user) {
            return res.status(401).json({ message: 'תעודת זהות או סיסמה שגויים' });
        }

        // בדיקת סיסמה
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'סיסמה שגויה' });
        }
         setAuthCookies(res, user._id, user.role);

            return res.json({
            message: 'התחברת בהצלחה',
            user: {
                id: user._id,
                tz: user.tz,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        next(err);
    }
};


export const logout = (req, res) => {
    // מחיקת העוגייה על ידי שליחת עוגייה חדשה שתאריך התפוגה שלה הוא "עכשיו"
     res.clearCookie('accessToken', { httpOnly: true, secure: false, sameSite: 'lax' });
    res.clearCookie('refreshToken', { httpOnly: true, secure: false, sameSite: 'lax' });
    // ─────────────────────────────────────────────────────────────────────────
    res.status(200).json({ message: "נותקת בהצלחה" });
};


// ─── חידוש טוקן (חדש לגמרי) ─────────────────────────────────────────────────
/**
 * refresh - מחדש את ה-accessToken באמצעות ה-refreshToken.
 * נקרא אוטומטית מה-interceptor בקליינט כשמגיע 401.
 * המשתמש לא מרגיש כלום — הכל קורה ברקע.
 */
export const refresh = (req, res, next) => {
    try {
        const token = req.cookies.refreshToken;

        if (!token) {
            return res.status(401).json({ message: "אין טוקן רענון" });
        }

        // אימות ה-refreshToken עם המפתח הנפרד שלו
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

        // יצירת accessToken חדש
        const newAccessToken = jwt.sign(
            { id: decoded.id, role: decoded.role },
            process.env.JWT_SECRET,
            { expiresIn: '15m' }
        );

        res.cookie('accessToken', newAccessToken, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 15 * 60 * 1000
        });

        res.status(200).json({ message: "טוקן חודש בהצלחה" });
    } catch (err) {
        // refreshToken פג תוקף או לא תקין — המשתמש חייב להתחבר מחדש
      return res.status(401).json({ message: "נא להתחבר מחדש" });
    }
};


/**
 * שליפת המשתמש הנוכחי על סמך הטוקן שבעוגייה/Header.
 */
export const getCurrentUser = async (req, res,next) => {
  try {
        // req.user הוזרק על ידי ה-auth middleware
        const user = await User.findById(req.user.id).select('firstName lastName email tz role');
        
        
        if (!user) {
            return res.status(404).json({ message: "המשתמש לא נמצא במערכת" });
        }

        res.status(200).json({ user });
     } catch (err) {
        next(err);
     }
};
import Request from '../models/Request.js';
import User from '../models/User.js';
import { deleteUploadedDocument, getDocumentRef, getTemporaryDocumentUrl } from '../config/cloudinary.js';
import { getMissingFields } from '../utils/checkCompleteness.js';
import { getCurrentAcademicYear } from '../utils/dateHelper.js';
/**
 * 1. עדכון או יצירת טיוטה (Draft)
 * הפונקציה הזו רצה בכל פעם שהמשתמש עובר שלב ב-React.
 */
export const updateDraft = async (req, res,next) => {
    try {
        const { personal, family, school, bank, academicYear } = req.body;
        const userId = req.user.id; // מגיע מה-authMiddleware

        if (!academicYear) {
         return res.status(400).json({ message: "חובה לציין שנה אקדמית" });
}

        // מחפשים בקשה קיימת של המשתמש לשנה הנוכחית
        let request = await Request.findOne({ userId, academicYear });

        // אם הבקשה כבר הוגשה, אסור לעדכן אותה יותר
        if (request && request.status !== 'draft') {
            return res.status(400).json({ message: "לא ניתן לעדכן בקשה שכבר הוגשה" });
        }

let initialPersonal = {};
        if (!request) {
            const user = await User.findById(userId);
            if (user) {
                initialPersonal = {
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email, // כאן המייל נכנס לראשונה!
                    tz: user.tz   // כאן תעודת הזהות (tz) נכנסת!
                };
            }
        }
        // הפיכת המסמך הקיים לאובייקט JS נקי (אם הוא קיים)
        const existingData = request ? request.toObject() : {};

        // הכנת הנתונים לעדכון בעזרת Spread Operator (המיזוג החכם)
        const updateData = {
            userId,
            academicYear,
            status: 'draft',
            // אנחנו שומרים על מה שהיה ב-DB ומעדכנים רק את מה שהגיע מה-Body
            personal: { ...initialPersonal,...(existingData?.personal || {}), ...personal },
            family: { ...(existingData?.family || {}), ...family },
            school: { ...(existingData?.school || {}), ...school },
            bank: { ...(existingData?.bank || {}), ...bank }
        };

        // עדכון או יצירה (upsert)
        const updatedRequest = await Request.findOneAndUpdate(
            { userId, academicYear },
            updateData,
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        res.status(200).json({ 
            message: "הטיוטה עודכנה בהצלחה", 
            request: updatedRequest 
        });
   } catch (err) {
        next(err);
    }
};

/**
 * 2. הגשה סופית (Submit)
 * הפונקציה הזו רצה רק כשהמשתמש לוחץ על "שלח" ב-Details.
 */
export const submitFinalRequest = async (req, res,next) => {
    try{
        const { academicYear } = req.body;
        const userId = req.user.id;
        if (!academicYear) {
    return res.status(400).json({ message: "חובה לציין שנה אקדמית" });
}

        // משיכת הטיוטה מה-DB
        const request = await Request.findOne({ userId, academicYear });

        if (!request) {
            return res.status(404).json({ message: "לא נמצאה טיוטה להגשה" });
        }

        if (request.status !== 'draft') {
            return res.status(400).json({ message: "הבקשה כבר הוגשה בעבר" });
        }

        // שימוש בפונקציית העזר החיצונית לבדיקת שלמות
        const missingFields = getMissingFields(request.toObject());

        if (missingFields.length > 0) {
            return res.status(400).json({ 
                message: "לא ניתן להגיש: חסרים שדות חובה בטופס", 
                missingFields // רשימת השדות החסרים בשביל ה-UI
            });
        }

        // אם הכל תקין - משנים סטטוס ומבצעים שמירה סופית
        request.status = 'waiting';
        await request.save();

        res.status(200).json({ 
            message: "הבקשה הוגשה בהצלחה והיא ממתינה לאישור", 
            request 
        });
        } catch (err) {
        next(err);
    }
    
};





/**
 * מביא את טיוטת הבקשה של המשתמש לשנה האקדמית המבוקשת.
 * אם לא קיימת טיוטה, יוצר אובייקט ראשוני עם נתוני הפרופיל של המשתמש.
 */
export const getCurrentYearDraft = async (req, res,next) => {
     try {
        const userId = req.user.id;
        const academicYear = parseInt(req.params.year);

        // 1. ניסיון למצוא טיוטה קיימת ב-DB
        const existingDraft = await Request.findOne({ userId, academicYear }).lean();;

        if (existingDraft) {
            return res.status(200).json(existingDraft);
        }

        // 2. אם אין טיוטה - שליפת נתוני המשתמש למילוי אוטומטי (Pre-fill)
        const userProfile = await User.findById(userId).lean();
        
        if (!userProfile) {
            return res.status(404).json({ message: "משתמש לא נמצא במערכת" });
        }

        // 3. החזרת אובייקט במבנה הסכמה (ללא שמירה ב-DB עדיין)
        const initialDraftData = {
            academicYear,
            userId,
            status: 'draft',
            personal: {
                firstName: userProfile.firstName,
                lastName: userProfile.lastName,
                tz: userProfile.tz,
                email: userProfile.email
            },
            family: {}, 
            school: {},
            bank: {}
        };

        return res.status(200).json(initialDraftData);
     } catch (err) {
        next(err);
    }   
    
};

/**
 *  שליפת היסטוריה "רזה" - המרה לגרסה מהירה
 * שונה: הוספנו .select כדי להחזיר רק מה שצריך לרשימה
 */
export const getUserRequestHistory = async (req, res,next) => {
    try {
        const userId = req.user.id; // מגיע מה-Auth Middleware

        // מוצאים את כל הבקשות של המשתמש וממיינים לפי שנה (מהחדש לישן)
        const history = await Request.find({ userId })
            .select('_id academicYear status updatedAt') 
            .sort({ academicYear: -1 });

       res.status(200).json(history);
     } catch (err) {
        next(err);
    }
};


/**
 * 2. פונקציה חדשה: שליפת בקשה ספציפית לפי ID
 * נחוץ עבור: צפייה בבקשת עבר בטאב נפרד / העתקה
 */
export const getRequestById = async (req, res,next) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // מוודאים שהבקשה שייכת למשתמש שמבקש אותה
        const request = await Request.findOne({ _id: id, userId });
        if (!request) {
            return res.status(404).json({ message:" אין לך בקשה בשנה זו" });
        }

        res.status(200).json(request);
   } catch (err) {
        next(err);
    }
};


/**
 * שליפת רשימת בקשות למנהל (רזה)
 * מציגה רק סטטוס "waiting" (ממתין) - ללא טיוטות וללא מאושרים
 */
export const getAdminWaitingRequests = async (req, res, next) => {
    try {
        const { tz, city, minIncome, minBrothers, sortBy, sortOrder } = req.query;
        let query = { status: 'waiting' };

        // סינונים קיימים
        if (tz) query['personal.tz'] = tz;
        if (city) query['personal.city'] = city;
        if (minIncome) query['school.annualPayment'] = { $gte: Number(minIncome) };
        if (minBrothers) query['family.numChild'] = { $gte: Number(minBrothers) };

        // הגדרת המיון
        let sortObj = {};
        if (sortBy) {
            // ממפה את השמות מהקליאנט לשדות ב-DB
            const sortMapping = {
                date: 'createdAt',
                income: 'school.annualPayment',
                brothers: 'family.numChild'
            };
            const field = sortMapping[sortBy] || 'createdAt';
            sortObj[field] = sortOrder === 'desc' ? -1 : 1;
        } else {
            sortObj = { createdAt: 1 }; // ברירת מחדל
        }

        const requests = await Request.find(query)
            .select('personal.tz personal.firstName personal.lastName school.megama status createdAt')
            .sort(sortObj);

        res.status(200).json(requests);
    } catch (err) {
        next(err);
    }
};

/**
 * שליפת בקשה מלאה עבור המנהל
 * מאפשרת למנהל לראות כל בקשה במערכת לפי ה-ID שלה
 */
export const getAdminRequestById = async (req, res,next) => {
    try {
        const { id } = req.params;
        
        // כאן אנחנו לא מסננים לפי userId כי המנהל צריך גישה לכולם
        const request = await Request.findById(id);

        if (!request) {
            return res.status(404).json({ message: "הבקשה לא נמצאה" });
        }

        res.status(200).json(request);
     } catch (err) {
        next(err);
    }
};

//עדכון סטטוס
export const updateRequestStatus = async (req, res,next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: "סטטוס לא תקין" });
        }

        const request = await Request.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );

        if (!request) {
            return res.status(404).json({ message: "הבקשה לא נמצאה" });
        }

        res.status(200).json(request);
   } catch (err) {
        next(err);
    }
};

//טיפול בקבצים
const DOCUMENT_FIELDS = ['studentId', 'fatherId', 'motherId', 'studyProof', 'bankProof'];

export const uploadDocument = async (req, res, next) => {
    try {
        const { fieldName } = req.body;
        const academicYear = Number(req.body.academicYear); // ב-FormData כל ערך מגיע כמחרוזת
        const userId = req.user.id;

        if (!Number.isInteger(academicYear) || academicYear <= 0)
            return res.status(400).json({ message: "חובה לציין שנה אקדמית תקינה" });

        if (!DOCUMENT_FIELDS.includes(fieldName))
            return res.status(400).json({ message: "שדה לא חוקי" });

        if (!req.file)
            return res.status(400).json({ message: "לא נשלח קובץ" });

        const documentRef = getDocumentRef(req.file);

        const user = await User.findById(userId).lean();
        if (!user)
            return res.status(404).json({ message: "משתמש לא נמצא במערכת" });

        // הקובץ הראשון מועלה לפני שנשמרה טיוטה, ולכן יוצרים אותה כאן אם אינה קיימת
        await Request.findOneAndUpdate(
            { userId, academicYear },
            {
                $setOnInsert: {
                    status: 'draft',
                    personal: {
                        firstName: user.firstName,
                        lastName: user.lastName,
                        email: user.email,
                        tz: user.tz
                    }
                }
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        // המסמך נשמר רק אם הבקשה עדיין טיוטה
        const updatedRequest = await Request.findOneAndUpdate(
            { userId, academicYear, status: 'draft' },
            { $set: { [`documents.${fieldName}`]: documentRef } },
            { new: true }
        );

        if (!updatedRequest) {
            // הקובץ כבר הועלה לענן, ולכן מוחקים אותו כדי שלא יישאר שם מסמך אישי מיותר
            try {
                await deleteUploadedDocument(req.file);
            } catch (cleanupError) {
                console.error("מחיקת הקובץ מהענן נכשלה:", cleanupError.message);
            }
            return res.status(400).json({ message: "לא ניתן לעדכן מסמכים בבקשה שכבר הוגשה" });
        }

        res.status(200).json({ document: documentRef });
    } catch (err) {
        next(err);
    }
};

const sendDocumentLink = async (filter, fieldName, res) => {
    if (!DOCUMENT_FIELDS.includes(fieldName))
        return res.status(400).json({ message: "שדה לא חוקי" });

    const request = await Request.findOne(filter).select('documents').lean();
    const documentRef = request?.documents?.[fieldName];
    if (!documentRef)
        return res.status(404).json({ message: "המסמך לא נמצא" });

    res.set('Cache-Control', 'no-store');
    res.status(200).json({ url: getTemporaryDocumentUrl(documentRef) });
};

/** קישור זמני למסמך של המשתמש המחובר בלבד */
export const getMyDocumentLink = async (req, res, next) => {
    try {
        const { year, fieldName } = req.params;
        await sendDocumentLink({ userId: req.user.id, academicYear: Number(year) }, fieldName, res);
    } catch (err) {
        next(err);
    }
};

/** קישור זמני למסמך בכל בקשה, למנהל בלבד */
export const getAdminDocumentLink = async (req, res, next) => {
    try {
        const { id, fieldName } = req.params;
        await sendDocumentLink({ _id: id }, fieldName, res);
    } catch (err) {
        next(err);
    }
};

//מחיקת טיוטה
// עדכון ל-Controller בשרת
export const deleteDraft = async (req, res, next) => {
    try {
        const { requestId } = req.params;
      const currentYear = getCurrentAcademicYear();
        const userId = req.user.id;

        // מוודאים שהבקשה שייכת למשתמש שמבקש למחוק אותה
        const request = await Request.findOne({ _id: requestId, userId });

        if (!request) {
            const error = new Error("הבקשה לא נמצאה");
            error.statusCode = 404;
            return next(error);
        }

        // הגבלה: מחיקה ידנית תתאפשר רק לשנה הנוכחית
        if (request.academicYear !== currentYear) {
            const error = new Error("ניתן למחוק ידנית רק טיוטות מהשנה הנוכחית");
            error.statusCode = 400;
            return next(error);
        }

        if (request.status !== 'draft') {
            const error = new Error("לא ניתן למחוק בקשה שכבר הוגשה");
            error.statusCode = 400;
            return next(error);
        }

        // התנאים חוזרים כאן כדי שלא תימחק בקשה שהוגשה בין הבדיקה למחיקה
        const deleted = await Request.findOneAndDelete({ _id: requestId, userId, status: 'draft' });

        if (!deleted) {
            const error = new Error("לא ניתן למחוק את הבקשה, ייתכן שכבר הוגשה");
            error.statusCode = 409;
            return next(error);
        }

        res.status(200).json({ success: true, message: "הטיוטה נמחקה" });
    } catch (error) {
        next(error);
    }
};
/**
 * getMissingFields - בודק האם בקשת המלגה מוכנה להגשה סופית.
 * הפונקציה סורקת את כל קטגוריות המידע והמסמכים ומוודאת שאין ערכים ריקים בשדות חובה.
 * * @param {Object} request - אובייקט הבקשה הגולמי (לאחר toObject() או lean()).
 * @returns {Array} - מערך של מחרוזות המציינות את הנתיב לשדות החסרים (למשל: ["bank.accountNumber"]).
 */

export const getMissingFields = (request) => {
    const missing = [];
    
    // רשימת כל שדות החובה לפי קטגוריה
    const REQUIRED_FIELDS = {
        personal: ["tz", "firstName", "lastName", "birthDate", "address", "city","zipCode", "email"],
        family: ["fatherName", "motherName", "numChild", "over19"],
        school: ["megama", "annualPayment", "numYears"],
        bank: ["accountHolderName", "bankName", "bankBranch", "accountNumber"],
       documents: ["studentId", "fatherId", "motherId", "bankProof", "studyProof"]
    };
//  מעבר על כל קטגוריה וביצוע בדיקה מעמיקה לכל שדה
    for (let category in REQUIRED_FIELDS) {
        REQUIRED_FIELDS[category].forEach(field => {
            const value = request[category]?.[field];
            
            let isFieldMissing = false;
            // בדיקת קיום בסיסית (null או undefined)
           if (value === undefined || value === null) {
                isFieldMissing = true;
                // בדיקת מחרוזת ריקה (כולל מחיקת רווחים)
            } else if (typeof value === 'string' && value.trim() === "") {
                isFieldMissing = true;
                // בדיקת מספרים (מוודא שזה לא NaN)
            } else if (typeof value === 'number' && isNaN(value)) {
                isFieldMissing = true;
            } 
            // בדיקה חדשה: אם זה תאריך, וודא שהוא תקין (לא NaN)
            else if (value instanceof Date && isNaN(value.getTime())) {
                isFieldMissing = true;
            }
            // ---------------------------------------------------

            if (isFieldMissing) {
                missing.push(`${category}.${field}`);
            }
        });
    }

    return missing;
};
// middleware/validateRequest.js

const nameRegex = /^[a-zA-Zא-ת\s]{2,}$/;



export const validateFormats = (req, res, next) => {
    // הוספנו את school ל-destructuring
    const { family, school, bank } = req.body;
    const errors = [];

    // פונקציית עזר לבדיקת שמות
    const checkName = (name, fieldName) => {
        if (name && !nameRegex.test(name)) {
            errors.push(`${fieldName} חייב להכיל לפחות 2 אותיות ללא תווים מיוחדים`);
        }
    };

    // בדיקות שמות
    checkName(family?.fatherName, "שם אב");
    checkName(family?.motherName, "שם אם");
    checkName(bank?.accountHolderName, "שם בעל החשבון");

    // --- טיפול ב-SCHOOL ---
    if (school) {
        if (school.annualPayment !== undefined && (isNaN(school.annualPayment) || school.annualPayment < 0)) {
            errors.push("תשלום שנתי חייב להיות מספר חיובי");
        }
        if (school.numYears !== undefined && (isNaN(school.numYears) || school.numYears < 1)) {
            errors.push("מספר שנות לימוד חייב להיות לפחות 1");
        }
        if (school.megama && school.megama.length < 2) {
            errors.push("שם המגמה קצר מדי");
        }
    }

    // --- טיפול ב-FAMILY (מספרים) ---
    if (family) {
        if (family.numChild !== undefined && (isNaN(family.numChild) || family.numChild < 0)) {
            errors.push("מספר ילדים לא יכול להיות שלילי");
        }
        if (family.over19 !== undefined && (isNaN(family.over19) || family.over19 < 0)) {
            errors.push("מספר ילדים מעל 19 לא יכול להיות שלילי");
        }
    }

    // בדיקת מספר חשבון בנק
    if (bank?.accountNumber && !/^\d+$/.test(bank.accountNumber)) {
        errors.push("מספר חשבון בנק חייב להכיל ספרות בלבד");
    }

    // אם יש שגיאות - עוצרים כאן
    if (errors.length > 0) {
        return res.status(400).json({ 
            message: "חלק מהנתונים שהזנת אינם תקינים", 
            errors 
        });
    }

    next(); // הכל תקין
};


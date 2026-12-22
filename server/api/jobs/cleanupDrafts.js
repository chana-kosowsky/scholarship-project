import Request from '../models/Request.js';
import { getCurrentAcademicYear } from '../utils/dateHelper.js';

/**
 * cleanupExpiredDrafts - מנגנון ניקוי אוטומטי לטיוטות פגות תוקף.
 * הפונקציה מוחקת לצמיתות בקשות שנשארו במצב 'draft' (טיוטה) 
 * ושייכות לשנים אקדמיות מיושנות (לפני יותר משנתיים).
 */
export const cleanupExpiredDrafts = async () => {
    try {
        const twoYearsAgo = getCurrentAcademicYear() - 2;

        const result = await Request.deleteMany({
            status: 'draft',
            academicYear: { $lt: twoYearsAgo }
        });

        console.log(`Cleanup: נמחקו ${result.deletedCount} טיוטות ישנות`);
    } catch (err) {
        // כישלון בניקוי לא צריך להפיל את השרת, הניקוי ירוץ שוב למחרת
        console.error("Cleanup: ניקוי הטיוטות נכשל:", err.message);
    }
};
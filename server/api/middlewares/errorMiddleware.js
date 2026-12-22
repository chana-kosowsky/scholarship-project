export const errorHandler = (err, req, res, next) => {
    console.error("--- Error Log ---");
    console.error(err.stack);

    // שגיאות ולידציה של Mongoose (למשל חסר שדה חובה)
    if (err.name === 'ValidationError') {
        return res.status(400).json({ 
            message: "נתונים לא תקינים", 
            details: Object.values(err.errors).map(e => e.message) 
        });
    }

    // שגיאת ID לא תקין (CastError)
    if (err.name === 'CastError') {
        return res.status(400).json({ message: "מזהה לא חוקי (Invalid ID)" });
    }

    // קובץ שחורג מהגודל המותר (Multer)
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: "הקובץ גדול מדי, הגודל המרבי הוא 5MB" });
    }

    // שגיאה כללית
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        message: err.message || "שגיאת שרת פנימית",
    });
};

import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';
import authRoutes from './api/routes/authRoutes.js';
import requestRoutes from './api/routes/requestRoutes.js';
import cookieParser from 'cookie-parser';
import { errorHandler } from './api/middlewares/errorMiddleware.js';
import { cleanupExpiredDrafts } from './api/jobs/cleanupDrafts.js';
dotenv.config();

const ONE_DAY = 1000 * 60 * 60 * 24;

const app = express();
app.use(cors({
    origin: 'http://localhost:3000', // הכתובת המדויקת של ה-React שלך
    credentials: true                // מאפשר קבלה ושליחה של עוגיות
}));
app.use(cookieParser())

// Middleware - מאפשר לשרת לקרוא מידע שנשלח בפורמט JSON
app.use(express.json());
// חיבור ה-Routes: כל מה שמתחיל ב-/api/auth יעבור ל-authRoutes
app.get('/test', (req, res) => res.send("השרת חי וקיים!"));
app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use(errorHandler);


// חיבור ל-MongoDB והפעלת השרת
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ MongoDB Connected");
        //לא רץ בפיתוח
       if (process.env.NODE_ENV === 'production') {
            // setInterval תומך בעד כ-24.8 ימים, ולכן מנקים בעליית השרת ואז פעם ביום
            cleanupExpiredDrafts();
            setInterval(cleanupExpiredDrafts, ONE_DAY);
        }
        app.listen(5000, () => console.log("🚀 Server running on port 5000"));
    })
    .catch(err => console.error("❌ Connection error:", err));
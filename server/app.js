
import 'dotenv/config'; // חייב להיות ראשון, כדי שההגדרות יהיו זמינות לכל הקבצים
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import authRoutes from './api/routes/authRoutes.js';
import requestRoutes from './api/routes/requestRoutes.js';
import cookieParser from 'cookie-parser';
import { errorHandler } from './api/middlewares/errorMiddleware.js';
import { cleanupExpiredDrafts } from './api/jobs/cleanupDrafts.js';

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

const missingEnv = (names) => names.filter(name => !process.env[name]);

const missingRequired = missingEnv(['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET']);
if (missingRequired.length > 0) {
    console.error(`❌ חסרים ערכים בקובץ .env: ${missingRequired.join(', ')}`);
    process.exit(1);
}

const missingCloudinary = missingEnv(['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']);
if (missingCloudinary.length > 0) {
    console.warn(`⚠️ העלאת מסמכים לא תעבוד, חסרים ערכים בקובץ .env: ${missingCloudinary.join(', ')}`);
}

const ONE_DAY = 1000 * 60 * 60 * 24;

const app = express();
app.use(cors({
    origin: CLIENT_URL,              // הכתובת המדויקת של האתר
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
        app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
    })
    .catch(err => console.error("❌ Connection error:", err));
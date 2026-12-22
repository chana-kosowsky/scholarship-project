import express from 'express';
import { register,login,logout, getCurrentUser, refresh
    
 } from '../controllers/authController.js'; // ייבוא שכבת ה-Controller
import { auth, authLimiter, validateRegister } from '../middlewares/authMiddlaware.js';

const router = express.Router();

// נתיב להרשמה (POST)
router.post('/register',authLimiter,validateRegister, register);
router.post('/login',authLimiter,login);
router.post('/logout', logout);
router.get('/me', auth, getCurrentUser);
router.post('/refresh', refresh);

export default router;
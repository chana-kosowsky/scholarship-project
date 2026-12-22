import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import userService, { getCurrentUser, login, register } from "../services/userService";

/**
 * --- Async Thunks ---
 */

// 1. התחברות
export const loginAsync = createAsyncThunk(
    'user/login',
    async (credentials, thunkAPI) => {
        try {
            const data = await login(credentials);
            return data.user; // מחזירים את המשתמש ל-fulfilled
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data?.message || "פרטי התחברות שגויים");
        }
    }
);

// 2. הרשמה
export const registerAsync = createAsyncThunk(
    'user/register',
    async (userData, thunkAPI) => {
        try {
            const data = await register(userData);
            return data.user;
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data?.message || "שגיאה ברישום");
        }
    }
);

// 3. שחזור משתמש קיים (Persistence)
export const getCurrentUserAsync = createAsyncThunk(
    'user/getCurrentUser',
    async (_, thunkAPI) => {
        try {
            const data = await getCurrentUser();
            return data.user;
        } catch (error) {
            return thunkAPI.rejectWithValue("Unauthorized");
        }
    }
);

const initialState = {
    currentUser: null,
    isLoggedIn: false,
    loading: true, // עד שבדיקת ההתחברות הראשונה מסתיימת, כדי שדפים לא יוצגו בלי משתמש
    error: null
};

const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        setCurrent: (state, action) => {
            state.currentUser = action.payload;
            state.isLoggedIn = !!action.payload;
        },
        logout: (state) => {
            state.currentUser = null;
            state.isLoggedIn = false;
            state.loading = false;
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Login
            .addCase(loginAsync.pending, (state) => { state.loading = true; state.error = null; })
            .addCase(loginAsync.fulfilled, (state, action) => {
                state.currentUser = action.payload;
                state.isLoggedIn = true;
                state.loading = false;
            })
            .addCase(loginAsync.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Register
            .addCase(registerAsync.fulfilled, (state, action) => {
                state.currentUser = action.payload;
                state.isLoggedIn = true;
                state.loading = false;
            })
            .addCase(registerAsync.pending, (state) => {
                state.loading = true; state.error = null;
            })
            .addCase(registerAsync.rejected, (state, action) => {
                state.loading = false; state.error = action.payload;
            })
            // Get Current User
            .addCase(getCurrentUserAsync.fulfilled, (state, action) => {
                state.currentUser = action.payload;
                state.isLoggedIn = true;
                state.loading = false;
            })
            .addCase(getCurrentUserAsync.rejected, (state) => {
                state.loading = false;
            });
    }
});

export const { setCurrent, logout } = userSlice.actions;
export default userSlice.reducer;
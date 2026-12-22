import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
    updateDraft,
    submitFinal,
    fetchMyRequest,
    getUserHistory,
    getRequestById,
    getAdminWaitingRequests,
    updateRequestStatus,
    getAdminRequestById,
    uploadFile,
    deleteRequest
} from "../services/requestService";
import { CURRENT_ACADEMIC_YEAR } from '../utils/dateUtils';


/**
 * --- Async Thunks (פעולות אסינכרוניות) ---
 * כל Thunk מייצג אינטראקציה עם השרת ומנהל את שלבי הבקשה (Pending, Fulfilled, Rejected).
 */

// עדכון או יצירת טיוטה עבור השנה הנוכחית
export const updateDraftAsync = createAsyncThunk(
    'request/updateDraft',
    async (draftData, thunkAPI) => {
        try {
            const response = await updateDraft(draftData);
            return response; // הנתונים שיחזרו מהשרת
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response.data);
        }
    }
);

// שליפת טיוטה קיימת למשתמש המחובר (קורה בטעינת דף הבקשה)
export const fetchCurrentDraftAsync = createAsyncThunk(
    'request/fetchCurrent',
    async (_, thunkAPI) => {
        try {
            // ה-Service כבר יודע את השנה, אז לא צריך להעביר פרמטר
            const response = await fetchMyRequest();
            return response; // הנתונים מהשרת (הטיוטה או הפרטים האישיים)
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response.data);
        }
    }
);

// "הגשת הבקשה באופן סופי - הופכת טיוטה לבקשה "בטיפול
export const submitFinalAsync = createAsyncThunk(
    'request/submitFinal',
    async (_, thunkAPI) => {
        try {
            // לקיחת השנה מהסטייט הקיים ב-Redux כדי להבטיח עקביות
            const { academicYear } = thunkAPI.getState().request.currentRequest;
            const response = await submitFinal(academicYear);
            return response;
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data || "שגיאה בהגשת הבקשה");
        }
    }
);

// העלאת מסמך וקבלת המזהה שלו מהשרת
export const uploadDocumentAsync = createAsyncThunk(
    'request/uploadDocument',
    async ({ fieldName, file, academicYear }, thunkAPI) => {
        try {
            const response = await uploadFile(fieldName, file, academicYear);
            return { fieldName, document: response.document };
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data || "שגיאה בהעלאה");
        }
    }
);
// שליפת היסטוריית בקשות המשתמש 
export const fetchUserHistoryAsync = createAsyncThunk(
    'request/fetchHistory',
    async (_, { rejectWithValue }) => {
        try {
            const data = await getUserHistory();
            return data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || "שגיאה בטעינת היסטוריה");
        }
    }
);

// 2. שליפת בקשה ספציפית לפי ID 
export const fetchRequestByIdAsync = createAsyncThunk(
    'request/fetchById',
    async (id, thunkAPI) => {
        try {
            const response = await getRequestById(id); // וודאי שקיים ב-Service
            return response;
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data || "שגיאה בשליפת הבקשה");
        }
    }
);



// שליפת רשימת הממתינים למנהל
export const fetchAdminWaitingAsync = createAsyncThunk(
    'request/fetchAdminWaiting',
    async (filters, thunkAPI) => {
        try {
            return await getAdminWaitingRequests(filters);
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data || "שגיאה בטעינת בקשות");
        }
    }
);

// עדכון סטטוס (אישור/דחייה)
export const updateStatusAsync = createAsyncThunk(
    'request/updateStatus',
    async ({ id, status }, thunkAPI) => {
        try {
            return await updateRequestStatus(id, status);
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data || "שגיאה בעדכון הסטטוס");
        }
    }
);

//שליפת בקשה לפי שם משתמש לצפיה למנהל
export const fetchAdminRequestByIdAsync = createAsyncThunk(
    'request/fetchAdminById',
    async (id, thunkAPI) => {
        try {
            return await getAdminRequestById(id);
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data || "שגיאה");
        }
    }
);



// פעולה למחיקת טיוטה
export const deleteDraftAsync = createAsyncThunk(
    'request/deleteDraft',
    async (requestId, thunkAPI) => {
        try {
            await deleteRequest(requestId); // הקריאה ל-Service שהכנו
            return requestId;
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response?.data || "שגיאה במחיקת הטיוטה");
        }
    }
);
/**
 * --- Initial State (מצב התחלתי) ---
 */
const initialState = {
    currentRequest: {
        personal: {},
        family: {},
        school: {},
        bank: {},
        documents: {},
        status: "draft",
        academicYear: CURRENT_ACADEMIC_YEAR
    },
    isDraftReady: false,// חיווי לסיום טעינת הנתונים מהשרת
    viewedHistoryRequest: null, // בקשה מלאה לצפייה בלבד
    userRequests: [],// רשימת בקשות המשתמש
    allRequests: [],// רשימה לממשק מנהל
    loading: false,
    error: null
};

const requestSlice = createSlice({
    name: 'request',
    initialState,
    reducers: {
        // עדכון שדות בסטייט המקומי לפני השמירה בשרת (Optimistic UI)
        updateLocalDetails: (state, action) => {
            const { category, data } = action.payload;
            if (state.currentRequest) {
                state.currentRequest[category] = {
                    ...state.currentRequest[category],
                    ...data
                };
            }
        },
        // הגדרת הבקשה הנוכחית (למשל לצורך עריכת טיוטה קיימת)
        setCurrentRequest: (state, action) => {
            state.currentRequest = action.payload;
            state.viewedHistoryRequest = null;
        },
        /** * עדכון הישות הנצפית מההיסטוריה.
     * פונקציה זו מאחסנת נתונים של בקשת עבר בסטייט נפרד (viewedHistoryRequest),
     * ובכך מאפשרת למשתמש לצפות בפרטי בקשות ישנות מבלי לדרוס את הטיוטה הנוכחית שעליה הוא עובד.
     */
        setViewedHistoryRequest: (state, action) => {
            state.viewedHistoryRequest = action.payload;
        },
        // ניקוי נתוני צפייה בעת יציאה מדף פרטי בקשה
        clearViewedRequest: (state) => {
            state.viewedHistoryRequest = null;
        },
        // פונקציית העתקה: לוקחת נתוני עבר ומזריקה אותם לטיוטה הנוכחית
        copyHistoryToCurrent: (state) => {

            if (state.viewedHistoryRequest) {
                const oldData = state.viewedHistoryRequest;

                state.currentRequest = {
                    ...state.currentRequest, // שומרים על ה-ID הקיים של 2026

                    // העתקה מפורשת של כל אובייקט פנימי (Deep Copy)
                    personal: oldData.personal ? { ...oldData.personal } : state.currentRequest.personal,
                    family: oldData.family ? { ...oldData.family } : state.currentRequest.family,
                    school: oldData.school ? { ...oldData.school } : state.currentRequest.school,
                    bank: oldData.bank ? { ...oldData.bank } : state.currentRequest.bank,

                    status: 'draft',
                    academicYear: CURRENT_ACADEMIC_YEAR
                };


            }
        },
    },

    extraReducers: (builder) => {
        builder
            // איפוס סטייט בעת התנתקות (Logout)
            .addCase('user/logout', () => {

                // מחזירים את כל הסטייט של הבקשות למצב ההתחלתי שלו
                return initialState
            })
            /** טיפול בבקשות אסינכרוניות (Lifecycle) **/
            // טעינת טיוטה
            .addCase(updateDraftAsync.pending, (state) => {
                state.loading = true;
            })
            .addCase(updateDraftAsync.fulfilled, (state, action) => {
                state.loading = false;
                // השרת מחזיר את הבקשה המעודכנת, נשמור אותה בסטייט
                state.currentRequest = action.payload.request;
            })
            .addCase(updateDraftAsync.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // טיפול בהגשה סופית
            .addCase(submitFinalAsync.fulfilled, (state, action) => {
                state.loading = false;
                state.currentRequest = action.payload.request;
            })
            .addCase(submitFinalAsync.pending, (state) => {
                state.loading = true;
            })
            // טעינת טיוטה נוכחית
            .addCase(fetchCurrentDraftAsync.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchCurrentDraftAsync.fulfilled, (state, action) => {
                state.loading = false;
                state.isDraftReady = true
                // עדכון הסטייט בנתונים שהגיעו מהשרת 
                state.currentRequest = action.payload;

            })
            .addCase(fetchCurrentDraftAsync.rejected, (state, action) => {
                state.loading = false;
                state.isDraftReady = true;
                state.error = action.payload;
            })
            // טיפול בשליפת ההיסטוריה
            .addCase(fetchUserHistoryAsync.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchUserHistoryAsync.fulfilled, (state, action) => {
                state.loading = false;
                state.userRequests = action.payload; // שומרים את המערך שחזר מהשרת
            })
            .addCase(fetchUserHistoryAsync.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // שליפה לפי ID (צפייה בבקשת עבר)
            .addCase(fetchRequestByIdAsync.pending, (state) => {
                state.loading = true;
                state.viewedHistoryRequest = null; // איפוס לפני טעינה חדשה
            })
            .addCase(fetchRequestByIdAsync.fulfilled, (state, action) => {
                state.loading = false;
                state.viewedHistoryRequest = action.payload;
            })
            .addCase(fetchRequestByIdAsync.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            //שליפת ממתינים למנהל
            .addCase(fetchAdminWaitingAsync.fulfilled, (state, action) => {
                state.loading = false;
                state.allRequests = action.payload; // מעדכן את הרשימה שהמנהל רואה
            })  //עדכון סטטוס
            .addCase(updateStatusAsync.fulfilled, (state, action) => {
                state.loading = false;
                const updatedRequest = action.payload;
                // אם הבקשה טופלה (אושרה/נדחתה), היא מוסרת מהרשימה של המנהל
                state.allRequests = state.allRequests.filter(r => r._id !== updatedRequest._id);
            })
            //העלאת קבצים
            .addCase(uploadDocumentAsync.fulfilled, (state, action) => {
                const { fieldName, document } = action.payload;
                if (!state.currentRequest) {
                    state.currentRequest = {};
                }

                // אם אובייקט documents לא קיים - ניצור אותו
                if (!state.currentRequest.documents) {
                    state.currentRequest.documents = {};
                }
                state.currentRequest.documents[fieldName] = document;
            })
            //מחיקת טיוטה
            .addCase(deleteDraftAsync.fulfilled, (state) => {
                state.loading = false;
                // איפוס הטיוטה הנוכחית למצב התחלתי
                state.currentRequest = initialState.currentRequest;
                state.isDraftReady = true;
            })
            .addCase(deleteDraftAsync.rejected, (state, action) => {
                state.loading = false; // שחרור ה"תקיעה"
                state.error = action.payload;
            })
            // תחילת פעולה חדשה מנקה שגיאה ישנה, כדי שלא תישאר על המסך
            .addMatcher(
                (action) => action.type.startsWith('request/') && action.type.endsWith('/pending'),
                (state) => {
                    state.error = null;
                }
            )
            // טיפול כללי בשגיאות, רק של פעולות הבקשות (ולא של בדיקת ההתחברות)
            .addMatcher(
                (action) => action.type.startsWith('request/') && action.type.endsWith('/rejected'),
                (state, action) => {
                    state.loading = false;
                    state.error = action.payload;
                }
            )
    }

});

export const {
    updateLocalDetails,
    setCurrentRequest,
    setViewedHistoryRequest,
    clearViewedRequest,
    copyHistoryToCurrent,
} = requestSlice.actions;

export default requestSlice.reducer;


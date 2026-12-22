import { useDispatch, useSelector } from 'react-redux';
import { uploadDocumentAsync } from '../../../redux/requestSlice';
import { CURRENT_ACADEMIC_YEAR } from "../../../utils/dateUtils";
import { useState } from 'react';
import Swal from 'sweetalert2';
import { getMyDocumentLink } from '../../../services/requestService';
import { openDocument } from '../../../utils/openDocument';

/**
 * FileUpload - קומפוננטה גנרית להעלאת מסמכים.
 * הרכיב מנהל את כל מחזור החיים של הקובץ: בחירה, העלאה לשרת, והצגת סטטוס שמירה.
 * * @param {string} fieldName - שם השדה ב-DB (למשל: 'bankProof', 'fatherId').
 * @param {string} label - הטקסט שיוצג למשתמש מעל השדה.
 * @param {boolean} disabled - האם האפשרות להעלאה חסומה (למשל בסטטוס 'צפייה בלבד').
 */
export const FileUpload = ({ fieldName, label, disabled }) => {
    const dispatch = useDispatch();
    
   /**
     * Selector חכם: שליפת המזהה של הקובץ הספציפי מתוך אובייקט ה-documents בסטייט.
     * אם קיים מזהה, המערכת תדע להציג חיווי "קובץ שמור".
     */
    const savedDocument = useSelector(state => state.request.currentRequest.documents?.[fieldName]);
    const [isUploading, setIsUploading] = useState(false);
    /**
     * handleChange - טיפול בבחירת קובץ.
     * ברגע שהמשתמש בוחר קובץ, נשלח Thunk אסינכרוני המבצע:
     * 1. יצירת FormData.
     * 2. העלאה לשרת.
     * 3. עדכון המזהה שחזר בתוך הסטייט של הבקשה הנוכחית.
     */
    const handleChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            Swal.fire({ icon: 'error', title: 'הקובץ לא הועלה', text: 'הקובץ גדול מדי, הגודל המרבי הוא 5MB' });
            return;
        }

        setIsUploading(true);
        try {
            await dispatch(uploadDocumentAsync({ fieldName, file, academicYear: CURRENT_ACADEMIC_YEAR })).unwrap();
        } catch (error) {
            Swal.fire({ icon: 'error', title: 'הקובץ לא הועלה', text: error.message || error });
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="file-upload-field">
            {label && <label>{label}</label>}
            
            {/* תצוגת סטטוס קובץ קיים */}
            {savedDocument && (
                <div className="existing-file-status">
                    <span className="success-icon">✅</span>
                    <span className="status-text">קובץ שמור במערכת</span>
                    <button type="button" className="view-link" onClick={() => openDocument(() => getMyDocumentLink(fieldName))}>
                        צפייה בקובץ
                    </button>
                </div>
            )}

            <div className="input-wrapper">
                <input 
                    type="file" 
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleChange}
                    disabled={disabled} 
                />
                {savedDocument && !disabled && (
                    <small className="replace-note">ניתן לבחור קובץ חדש כדי להחליף את הקיים</small>
                )}
            </div>

            {isUploading  && <div className="uploading-spinner">⏳ מעלה קובץ...</div>}
        </div>
    );
};
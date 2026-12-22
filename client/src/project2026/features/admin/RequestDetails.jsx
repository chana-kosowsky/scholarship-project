import { useState } from "react";
import { useDispatch } from "react-redux";
import { updateStatusAsync, fetchAdminRequestByIdAsync } from "../../redux/requestSlice";
import Swal from 'sweetalert2';
import { getAdminDocumentLink } from "../../services/requestService";
import { openDocument } from "../../utils/openDocument";
// CSS מייובא מ-ShowRequest (admin.css)


/** קונפיגורציה ויזואלית לסטטוסים השונים במערכת */
const STATUS_CONFIG = {
  waiting: { icon: "⏳", text: "ממתין", cls: "waiting" },
  approved: { icon: "✅", text: "אושר", cls: "approved" },
  rejected: { icon: "❌", text: "נדחה", cls: "rejected" },
  draft: { icon: "📝", text: "טיוטה", cls: "draft" },
  submitted: { icon: "📤", text: "הוגש", cls: "submitted" },
};


/** המסמכים המצורפים לבקשה והשם שמוצג לכל אחד */
const DOCUMENT_LABELS = {
  studentId: "ת.ז סטודנט",
  fatherId: "ת.ז אב",
  motherId: "ת.ז אם",
  studyProof: "אישור לימודים",
  bankProof: "אישור בנק",
};

/** רכיב עזר להצגת זוג תווית-ערך בצורה אחידה */
const DetailItem = ({ label, value }) => (
  <div className="details-item">
    <div className="details-item-label">{label}</div>
    <div className="details-item-value">{value || "—"}</div>
  </div>
);

// ─── RequestDetails ───────────────────────────────────────────────────────────
export const RequestDetails = ({ row }) => {
  const [open, setOpen] = useState(false);
  const [fullData, setFullData] = useState(null);
  const [loadingFull, setLoadingFull] = useState(false);
  const dispatch = useDispatch();

  /** * טיפול בפתיחת שורת הפרטים.
   * משתמש בלוגיקת Lazy Loading: המידע המלא נמשך מהשרת רק בפתיחה הראשונה.
   */
  const handleOpen = async () => {
    const next = !open;
    setOpen(next);
    if (next && !fullData) {
      setLoadingFull(true);
      try {
        const result = await dispatch(fetchAdminRequestByIdAsync(row._id)).unwrap();
        setFullData(result);
      } catch (e) {
        console.error("שגיאה בטעינת פרטים:", e);
      } finally {
        setLoadingFull(false);
      }
    }
  };

  /** * עדכון סטטוס בקשה (אישור/דחייה).
   * כולל חלון אישור (SweetAlert2) למניעת טעויות אנוש.
   */
  const handleStatusUpdate = (newStatus) => {
    const isApprove = newStatus === "approved";
    Swal.fire({
      title: isApprove ? 'אישור בקשה' : 'דחיית בקשה',
      text: `האם אתה בטוח שברצונך ${isApprove ? "לאשר" : "לדחות"} את הבקשה של ${row.personal?.firstName}?`,
      icon: isApprove ? 'question' : 'warning',
      showCancelButton: true,
      confirmButtonColor: isApprove ? '#16a34a' : '#dc2626',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: isApprove ? 'כן, אשר' : 'כן, דחה',
      cancelButtonText: 'ביטול',
      reverseButtons: true,
    }).then( async result => {
      if (result.isConfirmed) {
        try{
          await dispatch(updateStatusAsync({ id: row._id, status: newStatus })).unwrap();
        Swal.fire({ title: isApprove ? 'אושר!' : 'נדחה!', icon: 'success', timer: 1500, showConfirmButton: false });
        }
        catch{
          Swal.fire({ title: 'שגיאה', icon: 'error'})
        }
      }
    });
  };

  const data = fullData || row;
  const statusKey = row.status || "waiting";
  const { icon, text, cls } = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.waiting;

  return (
    <>
      {/* ── שורה ראשית ── */}
      <tr>
        <td>
          <button
            className={`expand-btn${open ? " open" : ""}`}
            onClick={handleOpen}
            aria-label="הצג פרטים"
          >
            {open ? "▲" : "▼"}
          </button>
        </td>
        <td>{row.personal?.tz}</td>
        <td>{row.personal?.firstName}</td>
        <td>{row.personal?.lastName}</td>
        <td>{row.school?.megama || "—"}</td>
        <td>
          <span className={`table-status-chip ${cls}`}>
            {icon} {text}
          </span>
        </td>
        <td>
          <div className="action-btns-wrap">
            <button className="action-btn approve" onClick={() => handleStatusUpdate("approved")}>
              ✓ אשר
            </button>
            <button className="action-btn reject" onClick={() => handleStatusUpdate("rejected")}>
              ✕ דחה
            </button>
          </div>
        </td>
      </tr>

      {/* ── שורת פרטים מורחבת ── */}
      {open && (
        <tr className="details-row">
          <td colSpan={7}>
            <div className="details-inner">
              {loadingFull ? (
                <div className="admin-spinner-wrap"><div className="admin-spinner" /></div>
              ) : (
                <>
                  {/* פרטים אישיים */}
                  <div className="details-section-title">פרטים אישיים</div>
                  <div className="details-grid">
                    <DetailItem label="שם מלא" value={`${data.personal?.firstName ?? ''} ${data.personal?.lastName ?? ''}`} />
                    <DetailItem label='ת"ז' value={data.personal?.tz} />
                    <DetailItem label='דוא"ל' value={data.personal?.email} />
                    <DetailItem label="עיר" value={data.personal?.city} />
                    <DetailItem label="כתובת" value={data.personal?.address} />
                    <DetailItem label="תאריך לידה" value={data.personal?.birthDate?.slice(0, 10)} />
                  </div>

                  {/* משפחה */}
                  <div className="details-section-title">פרטי משפחה</div>
                  <div className="details-grid">
                    <DetailItem label="שם האב" value={data.family?.fatherName} />
                    <DetailItem label="שם האם" value={data.family?.motherName} />
                    <DetailItem label="מספר ילדים" value={data.family?.numChild} />
                    <DetailItem label="ילדים מעל 19" value={data.family?.over19} />
                  </div>

                  {/* לימודים */}
                  <div className="details-section-title">לימודים</div>
                  <div className="details-grid">
                    <DetailItem label="מגמה" value={data.school?.megama} />
                    <DetailItem label="תשלום שנתי" value={data.school?.annualPayment ? `${data.school.annualPayment} ₪` : null} />
                    <DetailItem label="שנות לימוד" value={data.school?.numYears} />
                  </div>

                  {/* בנק */}
                  <div className="details-section-title">פרטי בנק</div>
                  <div className="details-grid">
                    <DetailItem label="שם בעל חשבון" value={data.bank?.accountHolderName} />
                    <DetailItem label="שם בנק" value={data.bank?.bankName} />
                    <DetailItem label="סניף" value={data.bank?.bankBranch} />
                    <DetailItem label="מספר חשבון" value={data.bank?.accountNumber} />
                  </div>

                  {/* מסמכים */}
                  {data.documents && Object.values(data.documents).some(Boolean) && (
                    <>
                      <div className="details-section-title">מסמכים מצורפים</div>
                      <div className="details-docs-row">
                        {Object.entries(DOCUMENT_LABELS).map(([fieldName, label]) => data.documents[fieldName] && (
                          <button key={fieldName} type="button" className="details-doc-link"
                            onClick={() => openDocument(() => getAdminDocumentLink(row._id, fieldName))}>
                            📄 {label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

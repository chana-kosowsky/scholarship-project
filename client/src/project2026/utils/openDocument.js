import Swal from 'sweetalert2';

/**
 * פותח מסמך בלשונית חדשה, בעזרת קישור זמני שמתקבל מהשרת.
 * הלשונית נפתחת מיד בלחיצה, לפני הפנייה לשרת, כדי שהדפדפן לא יחסום אותה.
 * @param {Function} fetchLink - פונקציה אסינכרונית שמחזירה את הקישור.
 */
export const openDocument = async (fetchLink) => {
    const tab = window.open('', '_blank');
    if (!tab) {
        Swal.fire({ icon: 'warning', title: 'החלון נחסם', text: 'יש לאשר חלונות קופצים בדפדפן כדי לצפות במסמך.' });
        return;
    }
    tab.opener = null;

    try {
        tab.location.replace(await fetchLink());
    } catch (error) {
        tab.close();
        Swal.fire({ icon: 'error', title: 'לא ניתן לפתוח את המסמך', text: error.response?.data?.message || 'נסו שוב.' });
    }
};

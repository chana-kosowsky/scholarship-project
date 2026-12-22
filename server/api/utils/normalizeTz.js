/**
 * מביא תעודת זהות לצורה אחידה: בלי רווחים ועם אפסים מובילים, 9 ספרות.
 * ערך ריק נשאר ריק, כדי שבדיקות שדה החובה ימשיכו לעבוד.
 */
export const normalizeTz = (tz) => {
    const value = String(tz ?? '').trim();
    return value && value.padStart(9, '0');
};

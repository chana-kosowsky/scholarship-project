import { NavLink } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
  GraduationCap,
  Home,
  LogIn,
  UserPlus,
  FileText,
  History,
  ClipboardList,
  LayoutDashboard,
} from 'lucide-react'
import { Logout } from '../features/auth/Logout'
import '../styles/nav.css'

// ─── Logo Icon (מטוס נייר SVG פנימי) ────────────────────────────────────────
const PaperPlaneIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13" />
    <path d="M22 2L15 22L11 13L2 9L22 2Z" />
  </svg>
)

// ─── Greeting initials avatar ────────────────────────────────────────────────
const getInitial = (name) => name ? name.charAt(0).toUpperCase() : '?'

// ─── Nav Component ───────────────────────────────────────────────────────────
export const Nav = () => {
  const currentUser = useSelector(state => state.user.currentUser)

  return (
    <nav className="scholar-nav" dir="rtl">
      <div className="nav-inner">

        {/* ── Logo ── */}
        <NavLink to="/home" className="nav-logo">
          <div className="logo-icon-wrap">
            <PaperPlaneIcon />
          </div>
          <div className="logo-text-wrap">
            <span className="logo-name">ScholarStep</span>
            <span className="logo-tagline">הצעד הבא לתואר</span>
          </div>
        </NavLink>

        {/* ── Navigation Links ── */}
        <div className="nav-links">

          {/* תמיד מוצגים */}
          <NavLink to="/home" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Home /> בית
          </NavLink>

          <NavLink to="request" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <FileText /> הגשת בקשה
          </NavLink>

          {/* מחובר — קישורים נוספים */}
          {currentUser && (
            <>
              <NavLink to="history" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <History /> היסטוריית בקשות
              </NavLink>

              <NavLink to="status" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <ClipboardList /> סטטוס בקשה
              </NavLink>

              {/* מנהל בלבד */}
              {currentUser.role === 'admin' && (
                <NavLink to="showRequest" className={({ isActive }) => `nav-link admin-link${isActive ? ' active' : ''}`}>
                  <LayoutDashboard /> ניהול בקשות
                </NavLink>
              )}
            </>
          )}

          {/* לא מחובר */}
          {!currentUser && (
            <>
              <NavLink to="signUp" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <UserPlus /> הרשמה
              </NavLink>

              <NavLink to="signIn" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <LogIn /> כניסה
              </NavLink>
            </>
          )}
        </div>

        {/* ── Right side: Greeting + Logout ── */}
        <div className="nav-right">

          {currentUser ? (
            <>
              {/* שלום + אווטר */}
              <div className="nav-greeting">
                <div className="greeting-avatar">
                  {getInitial(currentUser.firstName)}
                </div>
              </div>

              <div className="nav-divider" />

              {/* כפתור יציאה */}
              <Logout className="logout-btn" />
            </>
          ) : (
            /* לא מחובר — אין greeting */
            <div className="nav-greeting" style={{ background: 'transparent', border: 'none' }}>
              <GraduationCap size={20} color="#94a3b8" />
              <span className="greeting-text" style={{ color: '#94a3b8', fontWeight: 500 }}>
                ברוך הבא
              </span>
            </div>
          )}
        </div>

      </div>
    </nav>
  )
}

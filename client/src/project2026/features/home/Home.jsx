import React from "react";
import { NavLink } from "react-router-dom";

import "../../styles/home.css";
import HeroIllustration from "../../styles/HeroIllustration.jsx";

// ─── Feature Card ────────────────────────────────────────────────────────────
const FeatureCard = ({ icon, title, description, delay }) => (
  <div className={`feature-card fade-in-up ${delay}`}>
    <div className="feature-icon-wrap">{icon}</div>
    <h4 className="feature-title">{title}</h4>
    <p className="feature-desc">{description}</p>
  </div>
);

// ─── University Logos Strip ──────────────────────────────────────────────────
const UniversityLogos = () => {
  const universities = [
    { src: "/pics/u1.jpg", alt: "אוניברסיטת תל אביב" },
    { src: "/pics/u2.jpg", alt: "האוניברסיטה העברית" },
    { src: "/pics/u3.jpg", alt: "הטכניון" },
    { src: "/pics/u4.jpg", alt: "אוניברסיטת בר-אילן" },
    { src: "/pics/u5.jpg", alt: "אוניברסיטת חיפה" },
    { src: "/pics/u6.jpg", alt: "אוניברסיטת בן-גוריון" },
  ];

  return (
    <div className="logos-grid">
      {universities.map((u, i) => (
        <div key={i} className="logo-item">
          <img
            src={u.src}
            alt={u.alt}
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextSibling.style.display = "flex";
            }}
          />
          <div className="logo-placeholder" style={{ display: "none" }}>
            {u.alt}
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Home Page ───────────────────────────────────────────────────────────────
export const Home = () => {
  return (
    <div dir="rtl" className="scholar-home min-h-screen">

      {/* ══════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════ */}
      <section className="hero-section">
        <div className="hero-blob-1" />
        <div className="hero-blob-2" />

        <div className="max-w-6xl mx-auto px-6 py-16 w-full">
          <div className="flex flex-row-reverse items-center gap-12 flex-wrap lg:flex-nowrap">

            {/* טקסט — ימין */}
            <div className="flex-1 min-w-[280px] text-right">

              <div className="hero-badge fade-in-up">
                <span className="hero-badge-pill">מערכת ניהול מלגות חכמה</span>
                <span style={{ fontSize: "20px" }}>🎓</span>
              </div>

              <h1 className="hero-title fade-in-up delay-1">
                המסלול שלך לתואר{" "}
                <span className="hero-title-accent">מתחיל כאן</span>
              </h1>

              <p className="hero-desc fade-in-up delay-2">
                הדרך למלגה מעולם לא הייתה פשוטה יותר. המערכת החכמה לניהול
                והגשת הבקשות שלך — כדי שתוכל להתרכז במה שחשוב, הלימודים שלך.
              </p>

              {/* סטטיסטיקות */}
              <div className="stats-row fade-in-up delay-2">
                <div className="stat-item">
                  <div className="stat-number">5</div>
                  <div className="stat-label">שלבים להגשה</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">100%</div>
                  <div className="stat-label">הגשה מקוונת</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">24/6</div>
                  <div className="stat-label">צפייה בסטטוס</div>
                </div>
              </div>

              {/* כפתורים */}
              <div className="btn-group fade-in-up delay-3">
                <NavLink to="/request" className="primary-btn">
                  הגשת בקשה למלגה ←
                </NavLink>
                <NavLink to="/signIn" className="secondary-btn">
                  כניסה למערכת
                </NavLink>
              </div>
            </div>

            {/* איור — שמאל */}
            <div className="flex-1 min-w-[280px] flex justify-center fade-in-left delay-2">
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          FEATURES SECTION
      ══════════════════════════════════════ */}
      <section className="py-20 px-6" style={{ background: "#f8fafc" }}>
        <div className="max-w-5xl mx-auto">

          <div className="text-center mb-12 fade-in-up">
            <p style={{ color: "#2563eb", fontSize: "12px", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "8px" }}>
              ✦ למה ScholarStep ✦
            </p>
            <h2 style={{ fontSize: "clamp(1.6rem, 3vw, 2rem)", fontWeight: 900, color: "#0f172a", marginBottom: "12px" }}>
              למה להגיש בקשה דרכנו?
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "380px", margin: "0 auto", lineHeight: 1.7 }}>
              פלטפורמה שנבנתה סביב הצרכים שלך, עם כלים שחוסכים זמן ומפחיתים סטרס.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard icon="⚡" title="תהליך פשוט ומהיר" description="מילוי טפסים ידידותי, מינימום בירוקרטיה. מגישים בפחות מ-10 דקות." delay="delay-1" />
            <FeatureCard icon="🔒" title="אבטחת מידע מלאה" description="המסמכים האישיים שלך נשמרים באחסון פרטי ונפתחים רק בקישור זמני." delay="delay-2" />
            <FeatureCard icon="📂" title="כל המסמכים במקום אחד" description="כל המסמכים של הבקשה מרוכזים במקום אחד, ונשמרים בטיוטה עד ההגשה." delay="delay-3" />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          LOGOS STRIP
      ══════════════════════════════════════ */}
      <section className="logos-strip">
        <div className="max-w-5xl mx-auto">
          <p className="logos-strip-title">
            לסטודנטים מכל המוסדות האקדמיים בישראל
          </p>
          <UniversityLogos />
        </div>
      </section>

      {/* ══════════════════════════════════════
          CTA BANNER
      ══════════════════════════════════════ */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="cta-banner fade-in-up">
            <p className="cta-eyebrow">🎓 מוכנים להתחיל?</p>
            <h3 className="cta-title">הצעד הבא לתואר שלך</h3>
            <p className="cta-desc">
              הירשם עכשיו ובדוק אם אתה זכאי למלגה. התהליך פשוט, מהיר ובחינם לחלוטין.
            </p>
            <NavLink to="/request" className="cta-btn">
              בדוק זכאות עכשיו ←
            </NavLink>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;

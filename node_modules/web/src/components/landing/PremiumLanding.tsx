import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import HeroSection from "./PremiumHeroSection";
import ApproachSection from "./ApproachSection";
import CapabilitiesSection from "./CapabilitiesSection";
import WorkflowSection from "./WorkflowSection";
import ShowcaseSection from "./ShowcaseSection";
import ReassuranceSection from "./ReassuranceSection";
import FinalSection from "./FinalSection";
import "./premium-landing.css";

const Brand = () => <BrandLogo className="cg-brand-logo" />;

const PremiumLanding = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(".cg-reveal");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("cg-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("cg-visible"); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return <main className="cg-page" id="top">
    <a className="cg-skip" href="#main-content">Skip to content</a>
    <header className="cg-header"><div className="cg-header-inner">
      <a href="#top" aria-label="ClassGrid home"><Brand /></a>
      <nav className={menuOpen ? "cg-nav cg-nav-open" : "cg-nav"} aria-label="Main navigation">
        <a href="#approach" onClick={() => setMenuOpen(false)}>Approach</a><a href="#capabilities" onClick={() => setMenuOpen(false)}>Platform</a><a href="#workflow" onClick={() => setMenuOpen(false)}>How it works</a>
      </nav>
      <div className="cg-header-actions"><Link className="cg-login" to="/auth/login">Sign in</Link><Link className="cg-header-cta" to="/auth/login">Enter workspace <ArrowRight size={15} /></Link></div>
      <button type="button" className="cg-menu-button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
    </div></header>
    <div id="main-content"><HeroSection /><ApproachSection /><CapabilitiesSection /><WorkflowSection /><ShowcaseSection /><ReassuranceSection /><FinalSection /></div>
    <footer className="cg-footer"><div className="cg-section-inner cg-footer-inner"><a href="#top" aria-label="ClassGrid home"><Brand /></a><p>Thoughtful structure for the school day.</p><nav aria-label="Footer navigation"><a href="#approach">Approach</a><a href="#capabilities">Platform</a><a href="#workflow">How it works</a><Link to="/auth/login">Sign in</Link></nav><span>© {new Date().getFullYear()} ClassGrid</span></div></footer>
  </main>;
};

export default PremiumLanding;


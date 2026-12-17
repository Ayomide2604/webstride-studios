import AdminLink from "./AdminLink";
const explore = [
  ["bx-home", "Home", "/"],
  ["bx-layout", "Services", "/services"],
  ["bx-purchase-tag", "Pricing", "/pricing"],
  ["bx-briefcase", "Work", "/work"],
  ["bx-user", "About", "/about"],
  ["bx-news", "Blog", "/blog"],
  ["bx-envelope", "Contact", "/contact"],
] as const;

const plans = [
  ["bx-rocket", "Starter — $49/mo", "/pricing"],
  ["bx-trending-up", "Growth — $99/mo", "/pricing"],
  ["bx-badge-check", "Pro — $149/mo", "/pricing"],
  ["bx-wallet", "Flat fee — $499", "/pricing"],
] as const;

const socials = [
  ["bxl-instagram", "Webstride Studios on Instagram", "https://www.instagram.com/webstridestudiosca"],
  ["bxl-facebook", "Webstride Studios on Facebook", "https://www.facebook.com/people/WebStride-Studios/61576289017101/"],
  ["bxl-google", "Webstride Studios on Google", "https://www.google.com/maps/search/Webstride+Studios+Edmonton"],
] as const;

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="row g-4 g-lg-5">
          <div className="col-lg-4">
            <a href="/" aria-label="Webstride Studios home" className="d-inline-block mb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/img/logo.svg" width={170} height={56} loading="lazy" alt="Webstride Studios logo" className="footer-logo logo-light-variant" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/img/logo-light.svg" width={170} height={56} loading="lazy" alt="Webstride Studios logo" className="footer-logo logo-dark-variant" />
            </a>
            <p className="text-body-secondary mb-3">
              Modern websites for Edmonton local businesses — trades, salons, clinics and
              more. Plans from $49/month or a $499 flat fee.
            </p>
            <p className="footer-founder mb-3">
              <i className="bx bx-map-pin me-2" aria-hidden="true"></i>
              Edmonton, Alberta
            </p>
            <div className="d-flex gap-2">
              {socials.map(([icon, label, href]) => (
                <a key={label} href={href} className="social-btn" aria-label={label} title={label}>
                  <i className={`bx ${icon}`} aria-hidden="true"></i>
                </a>
              ))}
            </div>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <h3 className="footer-heading">Explore</h3>
            <ul className="footer-links">
              {explore.map(([icon, label, href]) => (
                <li key={label}>
                  <a href={href}>
                    <i className={`bx ${icon}`} aria-hidden="true"></i>
                    {label}
                  </a>
                </li>
              ))}
              <li><AdminLink className="" /></li>
            </ul>
          </div>

          <div className="col-6 col-md-4 col-lg-3">
            <h3 className="footer-heading">Plans</h3>
            <ul className="footer-links">
              {plans.map(([icon, label, href]) => (
                <li key={label}>
                  <a href={href}>
                    <i className={`bx ${icon}`} aria-hidden="true"></i>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-md-4 col-lg-3">
            <h3 className="footer-heading">Contact</h3>
            <ul className="footer-links footer-contact">
              <li>
                <a href="mailto:info@webstridestudios.ca">
                  <i className="bx bx-envelope" aria-hidden="true"></i>
                  info@webstridestudios.ca
                </a>
              </li>
              <li>
                <a href="tel:+14376855676">
                  <i className="bx bx-phone" aria-hidden="true"></i>
                  437-685-5676
                </a>
              </li>
              <li>
                <span>
                  <i className="bx bx-map-pin" aria-hidden="true"></i>
                  Edmonton, Alberta, Canada
                </span>
              </li>
              <li>
                <span>
                  <i className="bx bx-time" aria-hidden="true"></i>
                  Replies within 1 business day
                </span>
              </li>
            </ul>
            <a href="/contact" className="btn btn-primary btn-sm mt-2">
              <i className="bx bx-rocket me-1" aria-hidden="true"></i>
              Get a free quote
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="mb-0">
            © {new Date().getFullYear()} Webstride Studios. All rights reserved.
          </p>
          <p className="mb-0">
            <i className="bx bx-map-pin me-1" aria-hidden="true"></i>
            Built in Edmonton for local businesses
          </p>
        </div>
      </div>
          <div className="mobile-cta-bar" role="navigation" aria-label="Quick actions">
        <a href="/contact" className="mobile-cta-primary">Start your website</a>
        <a href="tel:+14376855676" className="mobile-cta-secondary" aria-label="Call 437-685-5676"><i className="bx bx-phone" aria-hidden="true"></i>Call</a>
        <a href="https://wa.me/14376855676" className="mobile-cta-secondary" aria-label="WhatsApp Webstride Studios" target="_blank" rel="noreferrer"><i className="bx bxl-whatsapp" aria-hidden="true"></i>WhatsApp</a>
      </div>
    </footer>
  );
}

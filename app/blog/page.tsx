import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import { posts, formatDate } from "../lib/posts";

export const metadata: Metadata = {
  title: "Small Business Website Advice for Local Businesses in Canada",
  alternates: { canonical: "/blog" },
  description:
    "Practical advice for local businesses across Canada on websites, Google, and getting more customers online — from the Webstride Studios team.",
};

export default function BlogIndex() {
  return (
    <>
      <SiteHeader active="blog" />
      <main>
        <section className="hero-gradient blog-hero">
          <div className="container">
            <span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3">
              <i className="bx bx-news me-1" aria-hidden="true"></i>
              The Webstride blog
            </span>
            <h1 className="display-5 fw-bold mb-3">
              Straightforward advice for <span className="text-primary">local businesses across Canada</span>
            </h1>
            <p className="fs-lg text-body-secondary mb-0 blog-hero-lead">
              Websites, Google, pricing, and getting found by nearby customers — explained
              plainly by the Webstride Studios team. No jargon, no hype.
            </p>
          </div>
        </section>

        <section className="container pb-5">
          <div className="row g-4">
            {posts.map((post) => (
              <div className="col-md-6 col-lg-4" key={post.slug}>
                <article className="card blog-card h-100 border-0 shadow-sm">
                  <a href={`/blog/${post.slug}`} className="blog-card-media" aria-label={post.title}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={post.photo} alt={post.photoAlt} loading="lazy" />
                    <span className="badge bg-primary blog-card-category">
                      <i className={`bx ${post.icon} me-1`} aria-hidden="true"></i>
                      {post.category}
                    </span>
                  </a>
                  <div className="card-body p-4 d-flex flex-column">
                    <p className="blog-meta mb-2">
                      <i className="bx bx-calendar me-1" aria-hidden="true"></i>
                      {formatDate(post.date)}
                      <span className="mx-2" aria-hidden="true">·</span>
                      <i className="bx bx-time me-1" aria-hidden="true"></i>
                      {post.readTime}
                    </p>
                    <h2 className="h5">
                      <a href={`/blog/${post.slug}`} className="blog-card-title">
                        {post.title}
                      </a>
                    </h2>
                    <p className="text-body-secondary">{post.excerpt}</p>
                    <a href={`/blog/${post.slug}`} className="blog-read-more mt-auto">
                      Read article
                      <i className="bx bx-right-arrow-alt ms-1" aria-hidden="true"></i>
                    </a>
                  </div>
                </article>
              </div>
            ))}
          </div>

          <div className="blog-cta mt-5">
            <div className="row align-items-center g-3">
              <div className="col-lg-8">
                <h2 className="h4 mb-1">
                  <i className="bx bx-rocket me-2" aria-hidden="true"></i>
                  Thinking about a website for your business?
                </h2>
                <p className="mb-0">
                  Plans from $49/month or a $499 flat fee — hosting and updates handled for you.
                </p>
              </div>
              <div className="col-lg-4 text-lg-end">
                <a href="/contact" className="btn btn-light btn-lg fw-bold">
                  Get a free quote
                  <i className="bx bx-right-arrow-alt ms-1" aria-hidden="true"></i>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

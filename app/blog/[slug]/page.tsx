import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import { posts, getPost, formatDate } from "../../lib/posts";

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Post not found — Webstride Studios" };
  return {
    title: `${post.title} — Webstride Studios Blog`,
    description: post.excerpt,
    authors: [{ name: post.author }],
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.date,
      authors: [post.author],
    },
  };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const related = posts.filter((p) => p.slug !== post.slug);

  return (
    <>
      <SiteHeader active="blog" />
      <main>
        <article>
          <section className="hero-gradient blog-hero">
            <div className="container">
              <div className="row justify-content-center">
                <div className="col-lg-9">
                  <a href="/blog" className="blog-back">
                    <i className="bx bx-left-arrow-alt me-1" aria-hidden="true"></i>
                    All articles
                  </a>
                  <div className="pt-3 pb-2">
                    <span className="badge bg-primary bg-opacity-10 text-primary fs-sm">
                      <i className={`bx ${post.icon} me-1`} aria-hidden="true"></i>
                      {post.category}
                    </span>
                  </div>
                  <h1 className="display-6 fw-bold mb-3">{post.title}</h1>
                  <p className="fs-lg text-body-secondary">{post.excerpt}</p>
                  <p className="blog-meta mb-0">
                    <i className="bx bx-user me-1" aria-hidden="true"></i>
                    {post.author}, Webstride Studios
                    <span className="mx-2" aria-hidden="true">·</span>
                    <i className="bx bx-calendar me-1" aria-hidden="true"></i>
                    {formatDate(post.date)}
                    <span className="mx-2" aria-hidden="true">·</span>
                    <i className="bx bx-time me-1" aria-hidden="true"></i>
                    {post.readTime}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="container pb-5">
            <div className="row justify-content-center">
              <div className="col-lg-9">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.photo}
                  alt={post.photoAlt}
                  className="blog-hero-photo shadow-sm"
                />
                <div className="blog-article">
                  {post.sections.map((section, i) => (
                    <div key={i}>
                      {section.heading && <h2>{section.heading}</h2>}
                      {section.bullets && (
                        <ul className="check-list">
                          {section.bullets.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                      )}
                      {section.paragraphs?.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
                    </div>
                  ))}
                </div>

                <div className="blog-author card border-0 shadow-sm">
                  <div className="card-body p-4 d-flex gap-3 align-items-start">
                    <div className="service-icon flex-shrink-0">
                      <i className="bx bx-user" aria-hidden="true"></i>
                    </div>
                    <div>
                      <h2 className="h6 mb-1">Written by Webstride Studios</h2>
                      <p className="text-body-secondary mb-2">
                        Webstride Studios is a web design studio based in Edmonton, serving businesses across Canada. We build
                        websites for trades, salons, clinics, and other local businesses across Canada —
                        plans from $49/month or a $499 flat fee.
                      </p>
                      <a href="/contact" className="blog-read-more">
                        Talk to us
                        <i className="bx bx-right-arrow-alt ms-1" aria-hidden="true"></i>
                      </a>
                    </div>
                  </div>
                </div>

                <div className="blog-cta mt-4">
                  <div className="row align-items-center g-3">
                    <div className="col-lg-8">
                      <h2 className="h4 mb-1">
                        <i className="bx bx-rocket me-2" aria-hidden="true"></i>
                        Ready for a website that brings in customers?
                      </h2>
                      <p className="mb-0">
                        Starter $49/month · Growth $99/month · Pro $149/month · or $499 flat.
                      </p>
                    </div>
                    <div className="col-lg-4 text-lg-end">
                      <a href="/pricing" className="btn btn-light btn-lg fw-bold">
                        See plans
                        <i className="bx bx-right-arrow-alt ms-1" aria-hidden="true"></i>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </article>

        {related.length > 0 && (
          <section className="container pb-5">
            <h2 className="h3 pb-3">
              <i className="bx bx-book-open me-2 text-primary" aria-hidden="true"></i>
              Keep reading
            </h2>
            <div className="row g-4">
              {related.map((p) => (
                <div className="col-md-6" key={p.slug}>
                  <article className="card blog-card h-100 border-0 shadow-sm">
                    <div className="card-body p-4 d-flex flex-column">
                      <p className="blog-meta mb-2">
                        <i className={`bx ${p.icon} me-1`} aria-hidden="true"></i>
                        {p.category}
                        <span className="mx-2" aria-hidden="true">·</span>
                        <i className="bx bx-time me-1" aria-hidden="true"></i>
                        {p.readTime}
                      </p>
                      <h3 className="h5">
                        <a href={`/blog/${p.slug}`} className="blog-card-title">
                          {p.title}
                        </a>
                      </h3>
                      <p className="text-body-secondary">{p.excerpt}</p>
                      <a href={`/blog/${p.slug}`} className="blog-read-more mt-auto">
                        Read article
                        <i className="bx bx-right-arrow-alt ms-1" aria-hidden="true"></i>
                      </a>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

// Blog posts as local data — no CMS yet.
// To add a post: copy an object below, give it a unique slug, write the
// sections, and it automatically appears on /blog and at /blog/<slug>.
// Later this file can be swapped for Supabase or a CMS without changing
// the page components (keep the same Post shape).

export type PostSection = {
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  icon: string; // Boxicons class, e.g. "bx-globe"
  date: string; // ISO date, e.g. "2026-12-14"
  readTime: string;
  author: string;
  photo: string;
  photoAlt: string;
  sections: PostSection[];
};

export const posts: Post[] = [
  {
    slug: "does-your-edmonton-business-need-a-website-2026",
    title: "Does your Edmonton business need a website in 2026?",
    excerpt:
      "If customers can't find your hours, services, and phone number in ten seconds, they're calling the next business on Google. Here's the honest case for a website — and when you can skip one.",
    category: "Getting started",
    icon: "bx-globe",
    date: "2026-12-14",
    readTime: "4 min read",
    author: "Webstride Studios team",
    photo: "/assets/img/photos/trades.webp",
    photoAlt: "A tradesperson at work on a job in Edmonton",
    sections: [
      {
        paragraphs: [
          "Short answer: if you want new customers who don't already know you, yes. Most people looking for a plumber, a barber, a physio clinic, or a café in Edmonton start the same way — they search Google, glance at a few results, and call the business that looks trustworthy and easy to reach.",
          "If your business doesn't show up in that moment, or shows up with no clear services, hours, or phone number, the customer doesn't wait. They tap the next result. A website is what makes sure that tap lands on you.",
        ],
      },
      {
        heading: "What a website actually does for a local business",
        bullets: [
          "Shows up on Google when nearby customers search for what you do",
          "Answers the basics instantly: services, prices or price ranges, hours, location, and reviews",
          "Makes calling effortless with tap-to-call buttons and directions",
          "Lets customers request a quote or book online while you're busy working",
          "Looks professional when someone checks you out before trusting you with their home, hair, or health",
        ],
        paragraphs: [
          "None of that requires a complicated site. For most local businesses, five clear pages — home, services, about, reviews or gallery, and contact — do the job better than a flashy site nobody can navigate on a phone.",
        ],
      },
      {
        heading: "When you might not need one (yet)",
        paragraphs: [
          "If you're fully booked from word of mouth and turning work away, a website can wait. Same if you're testing a side hustle for a month before committing. But the moment you want steadier enquiries, want to hire, or want customers to find you without you posting on social media every day, a website starts paying for itself.",
          "One booked job a month covers a basic site many times over for most trades and clinics. For a salon or café, a handful of new regulars does the same.",
        ],
      },
      {
        heading: "What it costs with Webstride Studios",
        paragraphs: [
          "We build websites for local businesses across Canada on simple monthly plans — Starter at $49/month, Growth at $99/month, and Pro at $149/month — or a $499 flat fee if you'd rather pay once. Hosting, SSL, and updates are handled for you on the monthly plans, so there's nothing technical on your plate.",
          "Not sure which fits? Tell us about your business and we'll reply with honest next steps and a quote — no pressure, and we'll tell you plainly if a website isn't worth it for you yet.",
        ],
      },
    ],
  },
  {
    slug: "website-vs-facebook-page",
    title: "Website vs. Facebook page: what actually brings customers?",
    excerpt:
      "A Facebook page is free and familiar — so why pay for a website? The two do different jobs. Here's how they compare, and how to use both without doubling your work.",
    category: "Marketing basics",
    icon: "bx-group",
    date: "2026-12-10",
    readTime: "4 min read",
    author: "Webstride Studios team",
    photo: "/assets/img/photos/salon.jpg",
    photoAlt: "A hair stylist working with a client in a bright Edmonton salon",
    sections: [
      {
        paragraphs: [
          "\"I already have a Facebook page\" is the most common thing we hear from Edmonton business owners — and it's a fair point. A page is free, your regulars already follow you, and posting a photo takes a minute. So what does a website add?",
          "The short version: Facebook is great for people who already know you. A website is how new customers find you, check you out, and contact you. They solve different problems.",
        ],
      },
      {
        heading: "Where Facebook falls short",
        bullets: [
          "New customers search Google, not Facebook, when they need a service now",
          "Your posts only reach a fraction of your followers unless you pay for ads",
          "Hours, services, and prices get buried under old posts",
          "You don't own the page — rules, reach, and even access can change overnight",
          "No online booking, quote forms, or tap-to-call layout designed for your business",
        ],
      },
      {
        heading: "What a website does better",
        paragraphs: [
          "A website is your home base. It shows up in Google searches and maps, puts your services, reviews, hours, and phone number in front of a customer in seconds, and lets them book or request a quote without messaging back and forth. It also looks more established — when someone is choosing between two businesses, the one with a proper website usually feels like the safer bet.",
          "And unlike a social page, it's yours. Your domain, your content, your customer enquiries landing straight in your inbox.",
        ],
      },
      {
        heading: "Use both — without extra work",
        paragraphs: [
          "You don't have to choose. Keep posting on Facebook and Instagram for your regulars, and let your website catch everyone searching Google. Link each one to the other, keep your hours consistent, and you're covered from both directions.",
          "Webstride Studios plans start at $49/month (Growth $99, Pro $149), or $499 flat if you prefer to pay once — including help getting your Google Business Profile pointing at your new site. Send us a message and we'll show you what your business could look like online.",
        ],
      },
    ],
  },
  {
    slug: "how-much-does-a-small-business-website-cost-edmonton",
    title: "How much does a small business website cost in Edmonton?",
    excerpt:
      "Quotes for a local business website range from free to $10,000+. Here's what actually drives the price, what to watch out for, and what a fair price looks like in 2026.",
    category: "Pricing",
    icon: "bx-wallet",
    date: "2026-12-06",
    readTime: "5 min read",
    author: "Webstride Studios team",
    photo: "/assets/img/photos/studio.jpg",
    photoAlt: "Website design work on a laptop at a tidy desk",
    sections: [
      {
        paragraphs: [
          "Ask three Edmonton web designers what a website costs and you might hear $499, $3,500, and $10,000. They're not necessarily ripping you off — they're quoting different things. Here's how to tell what you're actually paying for.",
        ],
      },
      {
        heading: "The three ways people charge",
        bullets: [
          "DIY builders (Wix, Squarespace): roughly $20–$40/month, but you design, write, and maintain everything yourself",
          "Freelancers and small studios: often $1,000–$5,000 one-time, plus hosting and updates on top",
          "Agencies: $5,000–$15,000+, worth it for large or custom projects, overkill for most local businesses",
          "Monthly plans: a smaller monthly fee that bundles design, hosting, and updates — easier on cash flow",
        ],
      },
      {
        heading: "What actually drives the price",
        paragraphs: [
          "Page count matters less than features. A five-page site with services, photos, and a contact form is straightforward. Online booking, e-commerce, custom integrations, and copywriting from scratch all add time — and cost. So does fixing a site that was built badly the first time.",
          "Watch out for quotes that don't mention hosting, domain renewal, SSL, or updates. A cheap build with expensive surprise add-ons isn't cheap. Whatever you choose, get the full first-year cost in writing before work starts.",
        ],
      },
      {
        heading: "What Webstride Studios charges",
        paragraphs: [
          "We keep it simple: Starter $49/month, Growth $99/month (our most popular — it adds booking or quote forms and Google Business Profile help), and Pro $149/month for e-commerce and advanced features. Prefer to pay once? A starter website is a $499 flat fee. Monthly plans include hosting, SSL, and updates, so there are no surprise bills.",
          "Exact scope and terms are always confirmed in a written quote before any work begins. If you'd like a number for your business, send us a few details — we'll reply with next steps and an honest quote.",
        ],
      },
    ],
  },
];

export function getPost(slug: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

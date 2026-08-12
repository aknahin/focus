// Default blocklist for Focus. Two categories: "social" and "adult".
// NOTE: YouTube is intentionally NOT included.

export const CATEGORY_LABELS = {
  social: "Social Media",
  adult: "Adult",
};

const SOCIAL = [
  "facebook.com",
  "instagram.com",
  "twitter.com",
  "x.com",
  "reddit.com",
  "tiktok.com",
  "snapchat.com",
  "pinterest.com",
  "tumblr.com",
  "threads.net",
  "9gag.com",
  "linkedin.com",
  "vk.com",
  "weibo.com",
];

const ADULT = [
  "pornhub.com",
  "xvideos.com",
  "xnxx.com",
  "xhamster.com",
  "redtube.com",
  "youporn.com",
  "onlyfans.com",
  "chaturbate.com",
  "brazzers.com",
  "adultfriendfinder.com",
];

// Each entry: { domain, category, enabled }
export function defaultBlocklist() {
  return [
    ...SOCIAL.map((domain) => ({ domain, category: "social", enabled: true })),
    ...ADULT.map((domain) => ({ domain, category: "adult", enabled: true })),
  ];
}

export function defaultCategories() {
  return { social: true, adult: true };
}

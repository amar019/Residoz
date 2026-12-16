import React from "react";

export const SITE_URL = "https://residoz.in";
const SITE_NAME = "Residoz";
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: "website" | "article" | "place";
  ogImage?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

/**
 * Per-route SEO metadata component leveraging React 19 native head hoisting.
 * Injects title, meta description, robots directive, canonical link, Open Graph,
 * Twitter Card tags, and optional JSON-LD structured data.
 */
export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description,
  canonicalPath,
  ogType = "website",
  ogImage,
  noindex = false,
  jsonLd,
}) => {
  const canonicalUrl = canonicalPath
    ? `${SITE_URL}${canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`}`
    : undefined;
  const resolvedImage = ogImage || DEFAULT_OG_IMAGE;

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta
        name="robots"
        content={noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}
      />
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      <meta property="og:image" content={resolvedImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={resolvedImage} />

      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
    </>
  );
};

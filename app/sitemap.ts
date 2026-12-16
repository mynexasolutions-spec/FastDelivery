import type { MetadataRoute } from "next";
import { supabaseAdmin } from "@/lib/supabase";
import { CATEGORIES, ALL_PRODUCTS } from "@/data/mockData";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/category`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  // Fetch dynamic categories from Supabase (fallback to mockData if unavailable)
  let categoryEntries: MetadataRoute.Sitemap = [];
  try {
    const { data: dbCategories, error } = await supabaseAdmin
      .from("categories")
      .select("slug, updated_at, created_at");

    if (!error && Array.isArray(dbCategories) && dbCategories.length > 0) {
      categoryEntries = dbCategories
        .filter((cat) => cat?.slug)
        .map((cat) => ({
          url: `${siteUrl}/category/${encodeURIComponent(String(cat.slug))}`,
          lastModified: cat.updated_at
            ? new Date(cat.updated_at)
            : cat.created_at
              ? new Date(cat.created_at)
              : now,
          changeFrequency: "weekly" as const,
          priority: 0.8,
        }));
    }
  } catch {
    // Fallback below
  }

  if (categoryEntries.length === 0) {
    categoryEntries = CATEGORIES.map((cat) => ({
      url: `${siteUrl}/category/${encodeURIComponent(cat.slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  }

  // Fetch dynamic products from Supabase (fallback to mockData if unavailable)
  let productEntries: MetadataRoute.Sitemap = [];
  try {
    const { data: dbProducts, error } = await supabaseAdmin
      .from("products")
      .select("id, updated_at, created_at");

    if (!error && Array.isArray(dbProducts) && dbProducts.length > 0) {
      productEntries = dbProducts
        .filter((prod) => prod?.id)
        .map((prod) => ({
          url: `${siteUrl}/product/${encodeURIComponent(String(prod.id))}`,
          lastModified: prod.updated_at
            ? new Date(prod.updated_at)
            : prod.created_at
              ? new Date(prod.created_at)
              : now,
          changeFrequency: "weekly" as const,
          priority: 0.7,
        }));
    }
  } catch {
    // Fallback below
  }

  if (productEntries.length === 0) {
    productEntries = ALL_PRODUCTS.map((prod) => ({
      url: `${siteUrl}/product/${encodeURIComponent(prod.id)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  }

  return [...staticRoutes, ...categoryEntries, ...productEntries];
}

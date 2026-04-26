import { createClient } from '@supabase/supabase-js';

// Initialize Supabase Client
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Define your live website URL here
const EXTERNAL_DATA_URL = 'https://www.managementbaba.com';

function generateSiteMap(vendors) {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        <url>
            <loc>${EXTERNAL_DATA_URL}</loc>
            <changefreq>daily</changefreq>
            <priority>1.0</priority>
        </url>

        ${vendors.map(({ slug, created_at }) => {
            // FIXED: Using 'created_at' to prevent missing column errors
            const safeDate = created_at ? new Date(created_at).toISOString() : new Date().toISOString();
            return `
        <url>
            <loc>${EXTERNAL_DATA_URL}/vendor/${slug}</loc>
            <lastmod>${safeDate}</lastmod>
            <changefreq>weekly</changefreq>
            <priority>0.8</priority>
        </url>`;
        }).join('')}
    </urlset>`;
}

export default function SiteMap() {
    // getServerSideProps will do the heavy lifting
    return null;
}

export async function getServerSideProps({ res }) {
    try {
        // 1. FIXED: Fetch 'created_at' instead of 'updated_at' to prevent database crashes
        const { data: vendors, error } = await supabase
            .from('vendors')
            .select('slug, created_at, status')
            .eq('status', 'approved');

        if (error) {
            console.error("Supabase Database Error:", error.message);
            throw error;
        }

        // --- NEW: SERVER TERMINAL DEBUGGING LOGS ---
        console.log("Total Approved Vendors Found:", vendors?.length);

        // 2. Filter securely
        const validVendors = (vendors || []).filter(v => v.slug && v.slug.trim() !== '');
        console.log("Vendors with valid URLs (slugs):", validVendors?.length);

        // 3. Generate the XML sitemap
        const sitemap = generateSiteMap(validVendors);

        // 4. Send the XML
        res.setHeader('Content-Type', 'text/xml');
        res.write(sitemap);
        res.end();

        return {
            props: {},
        };
    } catch (error) {
        console.error("Sitemap Generation Error:", error);
        // Fallback to a basic sitemap if DB fails
        res.setHeader('Content-Type', 'text/xml');
        res.write(generateSiteMap([]));
        res.end();
        return { props: {} };
    }
}
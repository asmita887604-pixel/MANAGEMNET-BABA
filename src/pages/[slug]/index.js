import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function RootSlugRedirect() {
    const router = useRouter();
    const { slug } = router.query;

    useEffect(() => {
        if (slug) {
            // Instantly redirects /vendor-name to /vendor/vendor-name
            router.replace(`/vendor/${slug}`);
        }
    }, [slug, router]);

    // Renders a blank screen for a split second before the redirect fires
    return null; 
}
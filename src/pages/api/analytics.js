import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
    // 1. RECORD EVENT (Daily Bucket)
    if (req.method === 'POST') {
        const { vendorId, eventType } = req.body;
        if (!vendorId || !eventType) return res.status(400).json({ success: false });

        const validEvents = ['page_view', 'shortlist_add', 'share'];
        if (!validEvents.includes(eventType)) return res.status(400).json({ success: false });

        const today = new Date().toISOString().split('T')[0]; // Gets YYYY-MM-DD

        // Fetch today's row
        const { data: existingRow } = await supabase
            .from('vendor_analytics_daily')
            .select('*')
            .eq('vendor_id', vendorId)
            .eq('date', today)
            .single();

        if (existingRow) {
            // Update today's row (+1)
            const updatePayload = {};
            updatePayload[eventType] = (existingRow[eventType] || 0) + 1;

            await supabase.from('vendor_analytics_daily')
                .update(updatePayload)
                .eq('id', existingRow.id);
        } else {
            // First hit of the day! Create the row.
            const insertPayload = { vendor_id: vendorId, date: today, page_view: 0, shortlist_add: 0, share: 0 };
            insertPayload[eventType] = 1;

            await supabase.from('vendor_analytics_daily').insert([insertPayload]);
        }

        return res.status(200).json({ success: true });
    } 
    
    // 2. FETCH STATS (Returns all history for graphing)
    else if (req.method === 'GET') {
        const { vendorId } = req.query;
        if (!vendorId) return res.status(400).json({ success: false });

        // Fetch the last 365 days of data for this vendor
        const { data, error } = await supabase
            .from('vendor_analytics_daily')
            .select('date, page_view, shortlist_add, share')
            .eq('vendor_id', vendorId)
            .order('date', { ascending: true })
            .limit(365);

        if (error) return res.status(500).json({ success: false, error: error.message });

        return res.status(200).json({ success: true, rawData: data || [] });
    }
}
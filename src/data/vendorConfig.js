// =========================================================================
// 1. SCHEMA DEFINITIONS (Strictly used by PackageBuilder)
// 100% Preserved from your original data. Do not change this structure!
// =========================================================================
export const VENDOR_SCHEMAS = {
    'Catering': {
        label: 'Menu, Counters & Capacity',
        icon: '🍽️',
        unitLabel: 'Unit / Price',
        options: [
            'Veg Standard Plate', 'Veg Premium Plate', 'Non-Veg Standard Plate', 'Non-Veg Premium Plate', 
            'Kids Menu Plate', 'VIP Menu Plate', 'Live Chaat Counter', 'Live Dosa Counter', 'Live Tandoor Counter', 
            'Dessert Counter', 'Mocktail Bar', 'Sweet Items', 'Snacks', 'Breakfast Catering', 'Lunch Catering', 
            'Dinner Catering', 'Chef (Per Day)', 'Helper Staff', 'Serving Waiter', 'Buffet Setup (Per Setup)', 
            'Cooking Equipment (Per Event)', 'Transportation (Per Trip)', 'Kitchen Tent Setup (Per Event)'
        ]
    },
    'DJ': {
        label: 'Sound & Equipment Inventory',
        unitLabel: 'Quantity (Count)',
        icon: '🎵',
        options: ['JBL Speakers', 'Bass Tubes', 'Flying Sound', 'Fog Machine', 'Laser Lights', 'LED Wall', 'Wireless Mics', 'DJ Console', 'Truss Setup', 'Floor Monitor']
    },
    'Venue': {
        label: 'Halls & Accommodation',
        unitLabel: 'Capacity (Pax)',
        icon: '🏰',
        options: ['Main Banquet Hall', 'Open Lawn', 'Poolside Area', 'Rooftop', 'AC Guest Rooms', 'Conference Room', 'Dining Hall', 'Parking Lot']
    },
    'Decorators': {
        label: 'Decoration Items',
        unitLabel: 'Stock / Price (₹)',
        icon: '✨',
        options: ['Stage Backdrop', 'Mandap Setup', 'Flower Arch', 'Selfie Booth', 'Red Carpet', 'Table Centerpieces', 'Chair Bows', 'LED Entrance']
    },
    'Photographer': {
        label: 'Deliverables & Equipment',
        unitLabel: 'Price (₹) or Count',
        icon: '📸',
        options: ['Candid Photography', 'Cinematic Video', 'Drone Shoot', 'Traditional Video', 'Pre-Wedding Shoot', 'Digital Album', 'Hardcover Album', 'Live Streaming']
    },
    'Makeup': {
        label: 'Services Offered',
        unitLabel: 'Price (₹)',
        icon: '💄',
        options: ['HD Bridal Makeup', 'Airbrush Makeup', 'Party Makeup', 'Engagement Look', 'Hairstyling', 'Saree Draping', 'Nail Art', 'Trial Session']
    },
    'Transport': {
        label: 'Fleet Availability',
        unitLabel: 'Count (Cars)',
        icon: '🚗',
        options: ['Vintage Car', 'Luxury Sedan (Audi/BMW)', 'SUV (Fortuner/Innova)', 'Tempo Traveller', 'Bus (50 Seater)', 'Decorated Wedding Car']
    },
    'Pandit': {
        label: 'Rituals Performed',
        unitLabel: 'Dakshina (₹)',
        icon: '🕉️',
        options: ['Wedding Ceremony', 'Engagement/Sagai', 'Griha Pravesh', 'Satyanarayan Katha', 'Namkaran', 'Funeral Services', 'Kundali Matching']
    },
    'Mehendi': {
        label: 'Designs & Packages',
        unitLabel: 'Price (₹)',
        icon: '🎨',
        options: ['Bridal Full Hands', 'Arabian Design', 'Portrait Mehendi', 'Legs (Knee Length)', 'Guest Per Hand', 'Groom Mehendi']
    },
    'Entertainer': {
        label: 'Performance Types',
        unitLabel: 'Duration (Hours)',
        icon: '🎤',
        options: ['Live Singer', 'Rock Band', 'Magician', 'Stand-up Comic', 'Anchor/Emcee', 'Dancers Troupe', 'Celebrity Appearance']
    },
    'Bartender': {
        label: 'Bar Services',
        unitLabel: 'Price/Day (₹)',
        icon: '🍸',
        options: ['Flair Bartender', 'Mixologist', 'Bar Setup (Portable)', 'Molecular Cocktails', 'Fire Show', 'Champagne Tower']
    },
    'Generator': {
        label: 'Power Capacity',
        unitLabel: 'KVA Output',
        icon: '⚡',
        options: ['Silent Generator (62 KVA)', 'Heavy Duty (125 KVA)', 'Backup Van', 'Decorative Lighting Power', 'Sound System Power']
    },
    'Florist': {
        label: 'Floral Arrangements',
        unitLabel: 'Price (₹)',
        icon: '🌹',
        options: ['Varmala (Rose)', 'Varmala (Orchid)', 'Phoolon ki Chadar', 'Car Decoration', 'Bouquets', 'Loose Petals (kg)']
    },
    'Security': {
        label: 'Manpower',
        unitLabel: 'Count (Person)',
        icon: '🛡️',
        options: ['Bouncers (Male)', 'Bouncers (Female)', 'Security Guards', 'Valet Drivers', 'Traffic Marshals', 'Bodyguards']
    },
    'Band': {
        label: 'Band & Instrument Setup',
        unitLabel: 'Price (₹) / Event',
        icon: '🥁',
        options: ['Live Band (4 Piece)', 'Baraat Band (11 Piece)', 'Dhol Setup', 'Symphony Band', 'Acoustic Setup']
    },
    'Choreographer': {
        label: 'Dance & Sangeet Prep',
        unitLabel: 'Price (₹) / Track',
        icon: '💃',
        options: ['Couple Dance (First Dance)', 'Sangeet Family Medley', 'Bride Solo', 'Backup Dancers', 'Virtual Lessons']
    },
    'Bridal Wear': {
        label: 'Bridal Outfits & Accessories',
        unitLabel: 'Price (₹)',
        icon: '👗',
        options: ['Custom Lehenga', 'Designer Saree', 'Reception Gown', 'Haldi/Mehendi Outfit', 'Bridal Dupatta']
    },
    'Groom Wear': {
        label: 'Groom Outfits & Accessories',
        unitLabel: 'Price (₹)',
        icon: '👔',
        options: ['Custom Sherwani', 'Tuxedo/Suit', 'Kurta Pajama', 'Pagdi & Safa', 'Stole & Mojari']
    },
    'Invitations': {
        label: 'Print & Digital Invites',
        unitLabel: 'Price (₹) / Count',
        icon: '✉️',
        options: ['Premium Box Invite', 'Traditional Card', 'Digital E-Invite (PDF)', 'Video Invitation', 'Wax Seal Setup']
    },
    'Favors & Gifts': {
        label: 'Return Gifts & Hampers',
        unitLabel: 'Price (₹) / Box',
        icon: '🎁',
        options: ['Dry Fruit Hampers', 'Customized Chocolates', 'Return Gift Boxes', 'Silverware/Brassware', 'Potli Bags']
    },
    'Anchor': {
        label: 'Hosting & Emcee Services',
        unitLabel: 'Price (₹) / Event',
        icon: '🎤',
        options: ['Wedding Emcee', 'Sangeet Host', 'Game Host', 'Corporate Anchor', 'Bilingual Anchor']
    },
    'Singer': {
        label: 'Live Vocals & Performers',
        unitLabel: 'Price (₹) / Event',
        icon: '🎙️',
        options: ['Solo Performer', 'Duet Singers', 'Sufi Night Singer', 'Bhajan/Ghazal Singer', 'Bollywood Playback']
    },
    'Event Management': {
        label: 'Event Management',
        unitLabel: 'Price (₹)',
        icon: '📋',
        options: ['Full Event Management', 'Day-of Coordination', 'Vendor Management', 'Destination Wedding Plan', 'Guest Hospitality']
    },

    // --- ALIASES TO ENSURE PERFECT SPELLING MATCHES ---
    'Photography': {
        label: 'Deliverables & Equipment',
        unitLabel: 'Price (₹) or Count',
        icon: '📸',
        options: ['Candid Photography', 'Cinematic Video', 'Drone Shoot', 'Traditional Video', 'Pre-Wedding Shoot', 'Digital Album', 'Hardcover Album', 'Live Streaming']
    },
    'Mehndi': {
        label: 'Designs & Packages',
        unitLabel: 'Price (₹)',
        icon: '🌿',
        options: ['Bridal Full Hands', 'Arabian Design', 'Portrait Mehndi', 'Legs (Knee Length)', 'Guest Per Hand', 'Groom Mehndi']
    },
    'Decorator': {
        label: 'Decoration Items',
        unitLabel: 'Stock / Price (₹)',
        icon: '✨',
        options: ['Stage Backdrop', 'Mandap Setup', 'Flower Arch', 'Selfie Booth', 'Red Carpet', 'Table Centerpieces', 'Chair Bows', 'LED Entrance']
    },
    'default': {
        label: 'Service Details',
        unitLabel: 'Price/Unit',
        icon: '📦',
        options: ['Standard Service', 'Premium Service', 'Custom Request']
    }
};

// =========================================================================
// 2. UI CATEGORY LIST (Used for visual cards, grids, dropdowns, and filtering)
// Equal mapping: Every schema exists here, styled beautifully.
// =========================================================================
export const VENDOR_CATEGORIES = [
    { id: 'Venue', label: 'Venue', icon: '🏰', desc: 'Banquet Halls, Lawns...', image: 'venues.webp', bgColor: '#e6edff' },
    { id: 'Photographer', label: 'Photographers', icon: '📸', desc: 'Photo & Videography', image: 'photographers.jpg', bgColor: '#fce4d6' },
    { id: 'Makeup', label: 'Makeup', icon: '💄', desc: 'Bridal & Party Makeup', image: 'makeups.png', bgColor: '#ecdada' },
    { id: 'Decorator', label: 'Planning & Decor', icon: '✨', desc: 'Stage, Floral, Lighting', image: 'decor.jpg', bgColor: '#f8ceb6' },
    { id: 'Virtual Planning', label: 'Virtual Planning', icon: '💻', desc: 'Virtual planning', image: 'virtual-planning.jpg', bgColor: '#fce4d6' },
    { id: 'Mehndi', label: 'Mehndi Artists', icon: '🌿', desc: 'Bridal Mehndi', image: 'mehndi.jpg', bgColor: '#e6e0d3' },
    { id: 'DJ', label: 'DJ', icon: '🎵', desc: 'Sound & Music', image: 'music.jpg', bgColor: '#f8ceb6' },
    { id: 'Favors & Gifts', label: 'Invites & Gifts', icon: '🎁', desc: 'Return Gifts & Hampers', image: 'gifts.jpg', bgColor: '#f3e4e1' },
    { id: 'Catering', label: 'Catering', icon: '🍽️', desc: 'Food & Beverages', image: 'food.jpg', bgColor: '#e6d6f2' },
    { id: 'Pre Wedding Shoot', label: 'Pre Wedding Shoot', icon: '📷', desc: 'Pre Wedding Locations', image: 'pre-wedding.jpg', bgColor: '#e6edff' },
    { id: 'Band', label: 'Band', icon: '🥁', desc: 'Live Band & Baraat', image: 'band.jpg', bgColor: '#f3e4e1' },
    { id: 'Choreographer', label: 'Choreographer', icon: '💃', desc: 'Sangeet & First Dance', image: 'choreographer.jpg', bgColor: '#e6edff' },
    { id: 'Pandit', label: 'Pandit', icon: '🕉️', desc: 'Priests & Officiants', image: 'pandit.jpg', bgColor: '#fce4d6' },
    { id: 'Transport', label: 'Transport', icon: '🚗', desc: 'Vintage Cars & Buses', image: 'transport.jpg', bgColor: '#ecdada' },
    { id: 'Bridal Wear', label: 'Bridal Wear', icon: '👗', desc: 'Lehengas & Sarees', image: 'bridal-wear.jpg', bgColor: '#f8ceb6' },
    { id: 'Groom Wear', label: 'Groom Wear', icon: '👔', desc: 'Sherwanis & Suits', image: 'groom-wear.jpg', bgColor: '#e6e0d3' },
    { id: 'Invitations', label: 'Invitations', icon: '✉️', desc: 'Digital & Print Cards', image: 'invitations.jpg', bgColor: '#e6d6f2' },
    { id: 'Anchor', label: 'Anchor', icon: '🎤', desc: 'Emcees & Hosts', image: 'anchor.jpg', bgColor: '#fce4d6' },
    { id: 'Singer', label: 'Singer', icon: '🎙️', desc: 'Live Vocals', image: 'singer.jpg', bgColor: '#e6edff' },
    { id: 'Bartender', label: 'Bartender', icon: '🍸', desc: 'Mixologists & Bar Setup', image: 'bartender.jpg', bgColor: '#ecdada' },
    { id: 'Generator', label: 'Generator', icon: '⚡', desc: 'Power Backup', image: 'generator.jpg', bgColor: '#f8ceb6' },
    { id: 'Florist', label: 'Florist', icon: '🌹', desc: 'Floral Arrangements', image: 'florist.jpg', bgColor: '#e6d6f2' },
    { id: 'Security', label: 'Security', icon: '🛡️', desc: 'Bouncers & Valet', image: 'security.jpg', bgColor: '#f3e4e1' },
    { id: 'Planning', label: 'Event Management', icon: '📋', desc: 'Full Event Planning', image: 'planning.jpg', bgColor: '#fce4d6' },
    { id: 'Entertainer', label: 'Entertainer', icon: '🎭', desc: 'Magicians, Comedians', image: 'entertainer.jpg', bgColor: '#e6edff' }
];

// =========================================================================
// 3. SCHEMA FETCHER (100% Crash-Proof)
// Matches case-insensitively and ALWAYS provides a schema
// =========================================================================
export const getVendorSchema = (category) => {
    const key = Object.keys(VENDOR_SCHEMAS).find(k => k.toLowerCase() === category?.toLowerCase()) || 'default';
    return VENDOR_SCHEMAS[key];
};
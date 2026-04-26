import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import { Resend } from 'resend';
import Razorpay from 'razorpay';
import crypto from 'crypto';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const resend = new Resend(process.env.RESEND_API_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method Not Allowed' });
  const { action, payload } = req.body;

  try {
    switch (action) {
      // --- AUTH FLOWS ---
      case 'login':
        return await loginCustomer(payload, res);
      case 'sendOtp': 
        return await sendOtp(payload, res);
      case 'verifySignup':
        return await verifySignup(payload, res);
      case 'resetPassword':
        return await resetPassword(payload, res);

      // --- CART & BOOKING FLOWS (Restored) ---
      case 'addToCart':
        return await addToCart(payload, res);
      case 'getCart':
        return await getCart(payload, res);
      case 'placeBooking':
        return await placeBooking(payload, res);
      case 'getCustomerBookings':
        return await getCustomerBookings(payload, res);
      case 'removeFromCart':
        return await removeFromCart(payload, res);
      case 'placeSingleBooking':
        return await placeSingleBooking(payload, res);
       case 'getVendorStats':
          return await getVendorStats(payload, res);
      case 'placeDirectEnquiry':
        return await placeDirectEnquiry(payload, res); 

      case 'createPaymentOrder':
        return await createPaymentOrder(payload, res);
      case 'verifyPayment':
        return await verifyPayment(payload, res);

      case 'confirmPayment':
        return await confirmPayment(payload, res);

      case 'getCustomerWallet':
        return await getCustomerWallet(payload, res);

      case 'confirmPayment':
        return await confirmPayment(payload, res);

      // --- NEW: PAY VIA WALLET FUNCTON ---
      case 'payWithWallet':
        return await payWithWallet(payload, res);

      case 'getCustomerWallet':
        return await getCustomerWallet(payload, res);

      // --- NEW: AUTOMATED CANCELLATION ENGINE ---
      case 'cancelBooking':
        return await cancelBooking(payload, res);

      // --- NEW: REVIEW SYSTEM ---
      case 'submitReview':
        return await submitReview(payload, res);
      case 'getCustomerReviews':
        return await getCustomerReviews(payload, res);

      default:
        return res.status(400).json({ success: false, message: 'Invalid Action' });
    }
  } catch (error) {
    console.error("Gateway Error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

/* ==========================================================================
   AUTH LOGIC
   ========================================================================== */

async function loginCustomer(data, res) {
  const { data: customer, error } = await supabase
    .from('customers')
    .select('*')
    .eq('email', data.email)
    .single();

  if (error || !customer) return res.json({ success: false, message: 'User not found' });

  const match = await bcrypt.compare(data.password, customer.password_hash);
  if (!match) return res.json({ success: false, message: 'Invalid Password' });

  return res.json({ success: true, customer });
}

async function sendOtp(data, res) {
  const { email, type } = data;
  
  // Check existence based on type
  const { data: existingUser } = await supabase
    .from('customers')
    .select('id')
    .eq('email', email)
    .single();

  if (type === 'signup' && existingUser) {
    return res.json({ success: false, message: 'Email already registered.' });
  }
  if (type === 'forgot' && !existingUser) {
    return res.json({ success: false, message: 'Email not found.' });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); 

  await supabase.from('verification_codes').insert([{ email, code: otp, expires_at: expiresAt }]);

  try {
    await resend.emails.send({
      from: 'Management Baba <mbmail@jankavach.org>',
      to: email,
      subject: `${type === 'signup' ? 'Welcome' : 'Reset Password'} - Verification Code`,
      html: `<p>Your code is <strong>${otp}</strong></p>`
    });
    return res.json({ success: true, message: 'OTP Sent' });
  } catch (e) {
    console.log("DEV OTP:", otp);
    return res.json({ success: true, message: 'OTP Sent (Dev Mode)' });
  }
}

async function verifySignup(data, res) {
  const { data: record } = await supabase
    .from('verification_codes')
    .select('*')
    .eq('email', data.email)
    .eq('code', data.otp)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (!record) return res.json({ success: false, message: 'Invalid/Expired OTP' });

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(data.password, salt);

  const { error } = await supabase.from('customers').insert([{
    name: data.name,
    email: data.email,
    phone: data.mobile,
    password_hash: hash
  }]);

  if (error) throw error;
  await supabase.from('verification_codes').delete().eq('email', data.email);

  // --- NEW: PROCESS REFERRAL BONUS (₹200 for Whoever referred them) ---
  if (data.referralId) {
    const rType = data.referrerType || 'VENDOR';
    let { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', data.referralId).eq('user_type', rType).single();
    if (!wallet) {
        const { data: newWallet } = await supabase.from('wallets').insert([{ user_id: data.referralId, user_type: rType, balance: 0 }]).select().single();
        wallet = newWallet;
    }
      if (wallet) {
          const newBalance = parseFloat(wallet.balance) + 200;
          await supabase.from('wallets').update({ balance: newBalance }).eq('id', wallet.id);
          await supabase.from('wallet_transactions').insert([{
              wallet_id: wallet.id, amount: 200, type: 'CREDIT',
              description: `Referral Bonus (New Customer Registration: ${data.name})`
          }]);
      }
  }

  return res.json({ success: true, message: 'Account Created' });
}

async function resetPassword(data, res) {
  const { data: record } = await supabase
    .from('verification_codes')
    .select('*')
    .eq('email', data.email)
    .eq('code', data.otp)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (!record) return res.json({ success: false, message: 'Invalid/Expired OTP' });

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(data.newPassword, salt);

  await supabase.from('customers').update({ password_hash: hash }).eq('email', data.email);
  await supabase.from('verification_codes').delete().eq('email', data.email);

  return res.json({ success: true, message: 'Password Updated' });
}

/* ==========================================================================
   CART & BOOKING LOGIC (RESTORED)
   ========================================================================== */

async function addToCart(data, res) {
  const { error } = await supabase.from('cart_items').insert([{
    customer_id: data.customerId,
    vendor_id: data.vendorId,
    service_data: data.serviceItem
  }]);
  
  if (error) throw error;
  // --- NEW: TRACK SHORTLIST ANALYTICS (Daily Aggregation) ---
  try {
    const today = new Date().toISOString().split('T')[0]; // Gets YYYY-MM-DD

    const { data: existingRow } = await supabase
        .from('vendor_analytics_daily')
        .select('*')
        .eq('vendor_id', data.vendorId)
        .eq('date', today)
        .single();

    if (existingRow) {
        // Update today's row
        await supabase
            .from('vendor_analytics_daily')
            .update({ 
                shortlist_add: (existingRow.shortlist_add || 0) + 1
            })
            .eq('id', existingRow.id);
    } else {
        // Create the first row for today
        await supabase
            .from('vendor_analytics_daily')
            .insert([{ 
                vendor_id: data.vendorId, 
                date: today,
                page_view: 0, 
                shortlist_add: 1, 
                share: 0 
            }]);
    }
} catch (analyticsError) {
    console.error("Analytics Tracking Error:", analyticsError);
    // We do not throw the error here so the user's shortlist action still succeeds
}

return res.json({ success: true, message: 'Added to shortlist' });
}

async function getCart(data, res) {
  const { data: items, error } = await supabase
    .from('cart_items')
    .select('*, vendors(name, category)')
    .eq('customer_id', data.customerId);

  if (error) throw error;
  return res.json({ success: true, items });
}

async function placeBooking(data, res) {
  // 1. Fetch Cart
  const { data: cartItems } = await supabase
    .from('cart_items')
    .select('*')
    .eq('customer_id', data.customerId);

  if (!cartItems || !cartItems.length) return res.json({ success: false, message: 'Cart is empty' });

  // 2. Create Bookings
  const bookings = cartItems.map(item => ({
    customer_id: item.customer_id,
    vendor_id: item.vendor_id,
    service_details: item.service_data,
    status: 'pending',
    event_date: new Date()
  }));

  const { error } = await supabase.from('bookings').insert(bookings);
  if (error) throw error;

  // 3. Clear Cart
  await supabase.from('cart_items').delete().eq('customer_id', data.customerId);

  return res.json({ success: true, message: 'Booking Requests Sent!' });
}

async function getCustomerBookings(data, res) {
  const { data: bookings, error } = await supabase
    .from('bookings')
    .select('*, vendors(name, mobile, category, bank_details)')
    .eq('customer_id', data.customerId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return res.json({ success: true, bookings });
}

async function removeFromCart(data, res) {
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', data.itemId);

  if (error) throw error;
  return res.json({ success: true, message: 'Item removed' });
}

async function placeSingleBooking(data, res) {
  // --- FIXED: Destructure updatedServiceData to catch freshly applied coupons ---
  const { itemId, location, pincode, dates, category, price_range, description, updatedServiceData } = data;

  // 1. Fetch the specific Cart Item
  const { data: item, error: fetchError } = await supabase
    .from('cart_items')
    .select('*')
    .eq('id', itemId)
    .single();

  if (fetchError || !item) return res.json({ success: false, message: 'Item not found' });

  // 2. Safely parse the existing cart JSON
  let parsedServiceData = item.service_data || {};
  if (typeof parsedServiceData === 'string') {
      try { parsedServiceData = JSON.parse(parsedServiceData); } catch(e) {}
  }

  // --- FIXED: Merge the freshly updated data (which contains the applied coupon/new price) ---
  if (updatedServiceData) {
      let parsedUpdated = updatedServiceData;
      if (typeof parsedUpdated === 'string') {
          try { parsedUpdated = JSON.parse(parsedUpdated); } catch(e) {}
      }
      // Merge the newly calculated price and details (overwrites the old database price)
      parsedServiceData = { ...parsedServiceData, ...parsedUpdated };
  }

  // Inject the user's manual inputs into the JSON
  parsedServiceData.location = location || '';
  parsedServiceData.pincode = pincode || '';
  parsedServiceData.event_dates = dates || '';
  if (category) parsedServiceData.category = category;
  if (price_range) parsedServiceData.price_range = price_range;
  if (description) parsedServiceData.description = description;

  // 3. Create Booking
  const booking = {
    customer_id: item.customer_id,
    vendor_id: item.vendor_id,
    service_details: parsedServiceData, // <-- Now perfectly includes Location & Dates!
    status: 'pending',
    event_date: new Date() // Keeps your existing creation date logic
  };

  const { error: insertError } = await supabase.from('bookings').insert([booking]);
  if (insertError) throw insertError;

  // 4. Delete ONLY this item from Cart
  await supabase.from('cart_items').delete().eq('id', itemId);

  return res.json({ success: true, message: 'Enquiry Sent!' });
}

async function placeDirectEnquiry(data, res) {
  const booking = {
    customer_id: data.customerId,
    vendor_id: data.vendorId,
    service_details: {
      name: data.serviceItem?.name || 'Custom Quote Request',
      price: data.serviceItem?.price || 'On Request',
      
      // --- NEW: CATEGORY & PRICE RANGE FOR CUSTOM QUOTES ---
      category: data.category || '',
      price_range: data.price_range || '',
      
      // --- NEW: EXPLICIT COUPON TRACKING FOR DB MONITORING ---
      original_price: data.serviceItem?.details?.original_price || null,
      discount_amount: data.serviceItem?.details?.coupon_applied ? data.serviceItem?.details?.discount_price : null,
      coupon_applied: data.serviceItem?.details?.coupon_applied || false,
      
      location: data.location || 'Not Specified',
      pincode: data.pincode || '',
      event_dates: data.dates || '', 
      customer_name: data.customerName,
      customer_mobile: data.customerMobile,
      
      // --- FIXED: CATCH THE DROPPED DATA! ---
      details: data.serviceItem?.details || null,
      description: data.description || data.serviceItem?.description || null
    },

    status: 'pending',
    // SAFE FORMAT: Prevents Postgres timestamp crashing
    event_date: new Date().toISOString().split('T')[0] 
  };

  const { error } = await supabase.from('bookings').insert([booking]);
  
  if (error) {
    console.error("Insert Error:", error.message);
    return res.json({ success: false, message: error.message }); // This will now expose the exact DB error if it fails
  }

  return res.json({ success: true, message: 'Enquiry Sent Successfully!' });
}

/* ==========================================================================
   RAZORPAY PAYMENT LOGIC
   ========================================================================== */

   async function createPaymentOrder(data, res) {
    try {
      const razorpay = new Razorpay({
        key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_SECRET_KEY,
      });
  
      const options = {
        amount: Math.round(data.amount * 100), // Razorpay expects amount in paise
        currency: "INR",
        receipt: `receipt_${data.bookingId.substring(0, 10)}`, // Shortened for safety
      };
  
      const order = await razorpay.orders.create(options);
      return res.json({ success: true, order });
      
    } catch (error) {
      console.error("Razorpay Order Error:", error);
      return res.json({ success: false, message: 'Failed to create payment order' });
    }
  }
  
  async function verifyPayment(data, res) {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = data;
  
      // 1. Verify the cryptographic signature to ensure payment is legit
      const sign = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSign = crypto
        .createHmac("sha256", process.env.RAZORPAY_SECRET_KEY)
        .update(sign.toString())
        .digest("hex");
  
      if (razorpay_signature === expectedSign) {
        
        // --- FIXED: SECURELY GENERATE PIN ON PAYMENT VERIFICATION ---
        const generatedPin = Math.floor(1000 + Math.random() * 9000).toString();
        
        // 2. Signature matches! Update booking status to 'confirmed' and attach PIN
        const { error } = await supabase
          .from('bookings')
          .update({ 
              status: 'confirmed',
              advance_payment_id: razorpay_payment_id, // Important to log official payment ID
              verification_pin: generatedPin 
          })
          .eq('id', bookingId);
  
        if (error) throw error;
  
        return res.json({ success: true, message: "Payment verified successfully" });
      } else {
        return res.json({ success: false, message: "Invalid payment signature" });
      }
    } catch (error) {
      console.error("Payment Verification Error:", error);
      return res.json({ success: false, message: 'Failed to verify payment' });
    }
  }

  async function confirmPayment(data, res) {
    // 1. Securely generate a random 4-digit PIN for the venue meetup
    const generatedPin = Math.floor(1000 + Math.random() * 9000).toString();
  
    // 2. Update booking: Change status, save Payment ID, and attach the PIN
    const { error } = await supabase
      .from('bookings')
      .update({ 
        status: 'confirmed',
        advance_payment_id: data.paymentId,
        verification_pin: generatedPin
      })
      .eq('id', data.bookingId);
  
    if (error) {
      console.error("Payment Confirmation Error:", error.message);
      return res.json({ success: false, message: error.message });
    }
  
    return res.json({ success: true, message: 'Payment Confirmed & PIN Generated' });
  }

  async function getCustomerWallet(data, res) {
    const { customerId } = data;
    
    // 1. Check if wallet exists, if not, create an empty one safely
    let { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', customerId).eq('user_type', 'CUSTOMER').single();
    
    if (!wallet) {
      const { data: newWallet, error } = await supabase.from('wallets').insert([{ user_id: customerId, user_type: 'CUSTOMER', balance: 0 }]).select().single();
      if (error) return res.json({ success: false, message: 'Could not generate wallet' });
      wallet = newWallet;
    }
  
    // 2. Fetch Wallet Transactions (Refunds or Penalties)
    const { data: walletTxns } = await supabase
      .from('wallet_transactions')
      .select('*')
      .eq('wallet_id', wallet.id)
      .order('created_at', { ascending: false });

    let allTransactions = walletTxns ? [...walletTxns] : [];
    
    // --- NEW: STATS COUNTERS ---
    let totalSpent = 0;
    let totalRefunded = 0;

    if (walletTxns) {
        walletTxns.forEach(tx => {
            if (tx.type === 'CREDIT') {
                totalRefunded += parseFloat(tx.amount) || 0;
            }
            // FIXED: Include any Wallet Debits (Penalties/Wallet Payments) in Total Spent!
            if (tx.type === 'DEBIT') {
                totalSpent += parseFloat(tx.amount) || 0;
            }
        });
    }

    // 3. FETCH BOOKING PAYMENTS (Advance & Online Balance)
    const { data: bookings } = await supabase
      .from('bookings')
      .select('*, vendors(name)')
      .eq('customer_id', customerId);

    if (bookings) {
        bookings.forEach(b => {
            const vendorName = b.vendors?.name || 'Vendor';
            let details = b.service_details || {};
            if (typeof details === 'string') {
                try { details = JSON.parse(details); } catch(e) { details = {}; }
            }

            // A. Extract Advance Payments
            if (b.advance_payment_id) {
                const priceStr = details.price || '0';
                const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
                const advancePaid = Math.round(totalAmount * 0.30);
                
                totalSpent += advancePaid; // Add to stats
                
                allTransactions.push({
                    id: `adv_${b.id}`,
                    created_at: b.created_at, 
                    amount: advancePaid,
                    type: 'PAYMENT',
                    description: `Advance Payment to ${vendorName}`
                });
            }

            // B. Extract Online Balance Payments
            if (details.cash_transactions && Array.isArray(details.cash_transactions)) {
                details.cash_transactions.forEach((tx, idx) => {
                    if (tx.type === 'ONLINE') {
                        const amt = parseInt(tx.amount) || 0;
                        totalSpent += amt; // Add to stats

                        allTransactions.push({
                            id: `bal_${b.id}_${idx}`,
                            created_at: tx.date || b.updated_at || b.created_at, 
                            amount: amt,
                            type: 'PAYMENT',
                            description: `Balance Payout to ${vendorName}`
                        });
                    }
                });
            }
        });
    }

    // 4. Sort all transactions together by Date (Newest First)
    allTransactions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  
    // --- NEW: CALCULATE RUNNING WALLET BALANCE (BANK STATEMENT STYLE) ---
    let currentRunBal = parseFloat(wallet.balance) || 0;
    allTransactions.forEach(tx => {
        // We only calculate running balance for actual Wallet Transactions (Refunds/Credits)
        // Direct Bookings Payments (Bank to Vendor) do not affect the platform wallet balance.
        if (tx.type === 'CREDIT' || tx.type === 'DEBIT') {
            tx.running_balance = currentRunBal;
            if (tx.type === 'CREDIT') currentRunBal -= parseFloat(tx.amount) || 0;
            if (tx.type === 'DEBIT') currentRunBal += parseFloat(tx.amount) || 0;
        }
    });

    return res.json({ 
        success: true, 
        wallet, 
        transactions: allTransactions,
        stats: { totalSpent, totalRefunded }
    });
  }

  async function payWithWallet(data, res) {
    const { customerId, bookingId, amount, paymentType } = data; // paymentType: 'ADVANCE' or 'BALANCE'
    const numericAmount = parseInt(amount) || 0;

    try {
        // 1. Fetch the Customer's Wallet
        const { data: wallet, error: walletError } = await supabase
            .from('wallets')
            .select('*')
            .eq('user_id', customerId)
            .eq('user_type', 'CUSTOMER')
            .single();

        if (walletError || !wallet) return res.json({ success: false, message: 'Wallet not found' });

        // 2. Security Check: Do they have enough money?
        if (parseFloat(wallet.balance) < numericAmount) {
            return res.json({ success: false, message: 'Insufficient wallet balance' });
        }

        // 3. Deduct the amount from the wallet
        const newBalance = parseFloat(wallet.balance) - numericAmount;
        await supabase.from('wallets').update({ balance: newBalance }).eq('id', wallet.id);

        // 4. Create a Wallet Transaction Receipt
        const walletTxnId = `WAL-${Math.floor(100000 + Math.random() * 900000)}`;
        await supabase.from('wallet_transactions').insert([{
            wallet_id: wallet.id,
            amount: numericAmount,
            type: 'DEBIT',
            description: `Paid ${paymentType === 'ADVANCE' ? 'Advance' : 'Balance'} for Booking #${String(bookingId).substring(0,6).toUpperCase()}`,
            booking_id: bookingId
        }]);

        // 5. Update the Booking based on what they are paying for
        if (paymentType === 'ADVANCE') {
            const generatedPin = Math.floor(1000 + Math.random() * 9000).toString();
            await supabase.from('bookings').update({ 
                status: 'confirmed',
                advance_payment_id: walletTxnId, // Logs the wallet txn as the official payment receipt!
                verification_pin: generatedPin
            }).eq('id', bookingId);
        } else {
            // If paying online balance via wallet
            const { data: booking } = await supabase.from('bookings').select('service_details').eq('id', bookingId).single();
            let details = booking.service_details || {};
            if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}
            
            if (!details.cash_transactions) details.cash_transactions = [];
            details.cash_transactions.push({
                amount: numericAmount,
                date: new Date().toISOString(),
                type: 'ONLINE' // Counts as an online payment so the vendor can claim it!
            });

            await supabase.from('bookings').update({ service_details: details }).eq('id', bookingId);
        }

        return res.json({ success: true, message: 'Payment successful using Wallet Balance!', txnId: walletTxnId });

    } catch (error) {
        console.error("Wallet Payment Error:", error);
        return res.json({ success: false, message: 'Failed to process wallet payment' });
    }
  }

  async function cancelBooking(data, res) {
    const { bookingId, customerId } = data;

    try {
        const { data: booking, error } = await supabase.from('bookings').select('*').eq('id', bookingId).single();
        if (error || !booking) return res.json({ success: false, message: 'Booking not found' });
        if (booking.status === 'cancelled') return res.json({ success: false, message: 'Booking already cancelled' });

        let details = booking.service_details || {};
        if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}

        // 1. EXTRACT CORE VALUES
        const priceStr = details.price || '0';
        const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
        const basePrice = Math.round(totalAmount / 1.18);
        const advancePaid = Math.round(totalAmount * 0.30);
        const platformFee = Math.round(basePrice * 0.10);

        // 2. CALCULATE TIME DIFFERENCE (SMART-PARSING FIRST DATE)
        // FIXED: Looks for 'dates' (from your form) before 'event_dates'
        let rawDates = String(details.dates || details.event_dates || booking.event_date || booking.created_at);
        let firstDateStr = rawDates.split(',')[0].split(' to ')[0].split(' - ')[0].split('&')[0].trim();
        
        let firstEventDate = new Date(firstDateStr);
        // Fallback to creation date if the parsed string isn't a valid Date object
        if (isNaN(firstEventDate.getTime())) firstEventDate = new Date(booking.created_at);

        const now = new Date();
        const hoursDiff = (firstEventDate - now) / (1000 * 60 * 60);

        // 3. APPLY TIERED REFUND POLICY (Derived from PDF)
        let refundAmount = 0;
        if (hoursDiff >= 168) { // 7+ Days
            refundAmount = Math.round(basePrice * 0.15); 
        } else if (hoursDiff >= 48) { // 3-7 Days
            refundAmount = Math.round(basePrice * 0.10); 
        } else { // Less than 48 Hours
            refundAmount = 0;
        }

        // Safety Math: Ensure refund never eats into the platform fee
        if (refundAmount > (advancePaid - platformFee)) {
            refundAmount = advancePaid - platformFee;
        }

        const vendorComp = advancePaid - platformFee - refundAmount;
        const userPenalty = advancePaid - refundAmount;

        // 4. GENERATE PERMANENT RECEIPT LOG
        details.cancellation_log = {
            cancelled_at: now.toISOString(),
            advance_paid: advancePaid,
            penalty_charged: userPenalty,
            refund_issued: refundAmount,
            vendor_compensation: vendorComp >= 0 ? vendorComp : 0,
            platform_fee: platformFee
        };

        // 5. UPDATE BOOKING
        await supabase.from('bookings').update({ 
            status: 'cancelled',
            service_details: details 
        }).eq('id', bookingId);

        // 6. INSTANT WALLET REFUND
        if (refundAmount > 0) {
            let { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', customerId).eq('user_type', 'CUSTOMER').single();
            if (!wallet) {
                const { data: newWallet } = await supabase.from('wallets').insert([{ user_id: customerId, user_type: 'CUSTOMER', balance: 0 }]).select().single();
                wallet = newWallet;
            }
            const newBalance = parseFloat(wallet.balance) + refundAmount;
            await supabase.from('wallets').update({ balance: newBalance }).eq('id', wallet.id);

            await supabase.from('wallet_transactions').insert([{
                wallet_id: wallet.id,
                amount: refundAmount,
                type: 'CREDIT',
                description: `Cancellation Refund (Booking #${String(bookingId).substring(0,6).toUpperCase()})`,
                booking_id: bookingId
            }]);
        }

        return res.json({ success: true, message: 'Booking Cancelled & Refunded' });

    } catch (err) {
        console.error("Cancel Error:", err);
        return res.json({ success: false, message: 'Server error during cancellation' });
    }
  }

// --- LIVE VENDOR STATS CALCULATOR ---
async function getVendorStats(data, res) {
  const { vendorId } = data;
  const { data: bookings, error } = await supabase
      .from('bookings')
      // FIXED: Only request real columns to prevent Postgres Fatal Crash!
      .select('created_at, updated_at, status, service_details')
      .eq('vendor_id', vendorId);

  if (error) return res.json({ success: false, message: error.message });

  let completedCount = 0;
  let ongoingCount = 0;
  let responseTimeMs = 0;
  let respondedCount = 0;
  let responseTimeString = '~ 1 Hour';

  if (bookings && bookings.length > 0) {
      bookings.forEach(b => {
          // 1. CALCULATE AVERAGE RESPONSE TIME
          if (b.status !== 'pending' && b.created_at && b.updated_at) {
              const cTime = new Date(b.created_at).getTime();
              const uTime = new Date(b.updated_at).getTime();
              if (uTime > cTime) {
                  responseTimeMs += (uTime - cTime);
                  respondedCount++;
              }
          }

          // 2. CALCULATE FINANCIALS & PIN COMPLETION
          let sDetails = b.service_details || {};
          if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
          
          const totalAmount = parseInt(String(sDetails.finalPrice || sDetails.price || '0').replace(/[^0-9]/g, ''), 10) || 0;
          const advance = Math.round(totalAmount * 0.30);
          
          // FIXED: Read directly from the JSON details where the gateway actually saves it!
          const cashPaid = parseInt(sDetails.cash_received) || 0;
          let balanceOnline = 0;
          
          if (Array.isArray(sDetails.cash_transactions)) {
              sDetails.cash_transactions.forEach(tx => {
                  if (tx.type === 'ONLINE') balanceOnline += parseInt(tx.amount) || 0;
              });
          }
          
          const due = totalAmount - advance - cashPaid - balanceOnline;
          const isFullyPaid = due <= 0;
          
          // FIXED: Read PIN verification natively from the JSON!
          const isPinVerified = sDetails.venue_verified === true || b.status === 'completed';

          // 3. ASSIGN STATS
          if (isPinVerified) {
              if (isFullyPaid) completedCount++; 
              else ongoingCount++; 
          } else if (b.status === 'completed') {
              completedCount++; 
          }
      });

      // 4. FORMAT TIME STRING
      if (respondedCount > 0) {
          const avgHrs = (responseTimeMs / respondedCount) / (1000 * 60 * 60);
          if (avgHrs < 1) responseTimeString = '< 1 Hour';
          else if (avgHrs < 24) responseTimeString = `~ ${Math.round(avgHrs)} Hours`;
          else if (avgHrs < 168) responseTimeString = `~ ${Math.round(avgHrs / 24)} Days`;
          else if (avgHrs < 730) responseTimeString = `~ ${Math.round(avgHrs / 168)} Weeks`;
          else if (avgHrs < 8760) responseTimeString = `~ ${Math.round(avgHrs / 730)} Months`;
          else responseTimeString = `~ ${Math.round(avgHrs / 8760)} Years`;
      }
  }

  return res.json({ 
      success: true, 
      stats: { completedCount, ongoingCount, responseTimeString } 
  });
}

// ==========================================
// --- NEW: REVIEW SYSTEM FUNCTIONS ---
// ==========================================
async function submitReview(payload, res) {
  const { customerId, vendorId, bookingId, rating, reviewText } = payload;
  try {
      const { error } = await supabase.from('reviews').upsert({ 
          customer_id: customerId, 
          vendor_id: vendorId, 
          booking_id: bookingId, 
          rating: rating, 
          review_text: reviewText 
      }, { onConflict: 'booking_id' }); 
      
      if (error) throw error;
      return res.json({ success: true, message: 'Review submitted successfully!' });
  } catch (error) {
      return res.json({ success: false, message: error.message });
  }
}

async function getCustomerReviews(payload, res) {
  const { customerId } = payload;
  try {
      const { data, error } = await supabase
          .from('reviews')
          .select(`*, vendors (name, category), bookings (service_details)`)
          .eq('customer_id', customerId)
          .order('created_at', { ascending: false });

      if (error) throw error;
      return res.json({ success: true, reviews: data || [] });
  } catch (error) {
      return res.json({ success: false, message: error.message });
  }
}
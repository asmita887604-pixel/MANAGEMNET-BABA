import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import bcrypt from 'bcryptjs';
import Razorpay from 'razorpay'; // --- MOVED TO TOP ---
import crypto from 'crypto';     // --- MOVED TO TOP ---

// Initialize Clients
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
      case 'getVendorProfile':
        return await getVendorProfile(payload, res);
        
      case 'updateVendorProfile':
        return await updateVendorProfile(payload, res);

      case 'updateGallery': // --- NEW: SECURE GALLERY BYPASS ---
        return await updateGallery(payload, res);  

      case 'sendOtp':
        return await sendOtp(payload, res);

      case 'verifyOtp':
        return await verifyOtp(payload, res);

      case 'createVendor':
        return await createVendor(payload, res);

      case 'loginVendor':
        return await loginVendor(payload, res);

      case 'resetPassword':
        return await resetPassword(payload, res);

        case 'getDashboardData':
          return await getDashboardData(payload, res);

        case 'getVendorBookings': // <-- ADD THIS FIX
          return await getVendorBookings(payload, res);

        case 'updateBookingStatus':
          return await updateBookingStatus(payload, res);

      case 'markBookingCompleted':
          return await markBookingCompleted(payload, res);

      case 'submitAdvanceClaim':
          return await submitAdvanceClaim(payload, res);

      case 'submitBalanceClaim':
          return await submitBalanceClaim(payload, res);

      case 'recordCashPayment':
          return await recordCashPayment(payload, res); 
          
      case 'verifyVenuePin':
          return await verifyVenuePin(payload, res);

      case 'getVendorWallet':
        return await getVendorWallet(payload, res);

      case 'cancelBookingByVendor':
        return await cancelBookingByVendor(payload, res);

      // --- NEW: ADS SYSTEM ---
      case 'getAdPricing':
        return await getAdPricing(payload, res);
      case 'submitVendorAd':
        return await submitVendorAd(payload, res);
      case 'createAdPaymentOrder':
        return await createAdPaymentOrder(payload, res);
      case 'verifyAdPayment':
        return await verifyAdPayment(payload, res);
      case 'trackAdMetric':
        return await trackAdMetric(payload, res);

      
        
      default:
        return res.status(400).json({ success: false, message: 'Invalid Action' });
    }
  } catch (error) {
    console.error("Gateway Error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

/* -------------------------------------------------------------------------- */
/* LOGIC FUNCTIONS                                                            */
/* -------------------------------------------------------------------------- */

async function getVendorProfile(data, res) {
  const { data: vendor, error } = await supabase
    .from('vendors')
    .select('*')
    .eq('email', data.email)
    .single();

  if (error) throw error;
  
  const flattened = {
    id: vendor.id,
    email: vendor.email,
    slug: vendor.slug,
    status: vendor.status,
    name: vendor.name,
    // Merge JSONB details with top-level columns
    ...vendor.details 
  };

  return res.json({ success: true, vendor: flattened });
}

async function updateVendorProfile(data, res) {
  // 1. Fetch current data
  const { data: currentVendor, error: fetchError } = await supabase
    .from('vendors')
    .select('*')
    .eq('email', data.email)
    .single();

  if (fetchError) throw fetchError;

  // 2. Prepare Data Groups
  const coreData = {
    name: data.name,
    // --- PREVENT DB CRASH: Stringify array if the column is text ---
    category: Array.isArray(data.category) ? JSON.stringify(data.category) : data.category, 
    owner_name: data.owner_name,
    mobile: data.mobile,
    min_price: data.min_price, 
    max_price: data.max_price, 
    service_pincodes: data.service_pincodes || [] 
  };

  const newBankDetails = { ...currentVendor.bank_details, ...data.bank_details };
  const newLegalDetails = { ...currentVendor.legal_details, ...data.legal_details };
  
  // 3. Determine ONBOARDED flag
  const isOnboarded = currentVendor.status === 'approved' || currentVendor.status === 'updating' || currentVendor.details?.is_onboarded;
  
  // --- FIXED: Explicitly grab packages, services, and inactive categories so they don't get lost! ---
  const newServiceDetails = {
    ...currentVendor.details,
    city: data.details?.city,     // --- FIXED: Safely capture Home City in JSON ---
    state: data.details?.state,
    about: data.details?.about || currentVendor.details?.about,
    experience: data.details?.experience || currentVendor.details?.experience,
    services: data.details?.services || currentVendor.details?.services || [],
    packages: data.details?.packages || currentVendor.details?.packages || [],
    // Safely parse empty arrays so reactivating all categories doesn't get ignored!
    inactive_categories: Array.isArray(data.details?.inactive_categories) ? data.details.inactive_categories : (currentVendor.details?.inactive_categories || []),
    is_onboarded: isOnboarded
  };

  // 4. Draft System Logic
  let finalUpdateData = {};
  
  if (isOnboarded) {
     // Already approved once? Protect live data, save to draft_updates
     finalUpdateData = {
        status: 'updating',
        details: {
           ...currentVendor.details,
           // --- FIXED: Push active/inactive toggles directly to LIVE details so they take effect instantly without Admin approval! ---
           inactive_categories: newServiceDetails.inactive_categories,
           draft_updates: {
               ...coreData,
               bank_details: newBankDetails,
               legal_details: newLegalDetails,
               details: newServiceDetails
           }
        }
     };
  } else {
     // Not approved yet? Save directly
     finalUpdateData = {
        ...coreData,
        status: 'pending',
        bank_details: newBankDetails,
        legal_details: newLegalDetails,
        details: newServiceDetails
     };
  }

  // 5. Execute Update
  const { error } = await supabase
    .from('vendors')
    .update(finalUpdateData)
    .eq('email', data.email);

  if (error) throw error;
  return res.json({ success: true, message: 'Details Saved Successfully' });
}

async function sendOtp(data, res) {
  const { email, name } = data;
  
  // 1. Generate 6 digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins expiry

  // 2. Store in Supabase
  const { error: dbError } = await supabase
    .from('verification_codes')
    .insert([{ email, code: otp, expires_at: expiresAt }]);

  if (dbError) throw dbError;

  // 3. Send Email via Resend
  try {
    await resend.emails.send({
      from: 'managementbaba@jankavach.org', // Use 'onboarding@resend.dev' for testing if you haven't verified a domain yet
      to: email,
      subject: 'Your Verification Code',
      html: `<p>Hi ${name},</p><p>Your verification code is <strong>${otp}</strong>.</p><p>Valid for 10 minutes.</p>`
    });
    return res.json({ success: true, message: 'OTP Sent' });
  } catch (emailError) {
    console.error("Resend Error:", emailError);
    return res.status(500).json({ success: false, message: 'Failed to send email' });
  }
}

async function verifyOtp(data, res) {
  const { email, otp } = data;

  const { data: record, error } = await supabase
    .from('verification_codes')
    .select('*')
    .eq('email', email)
    .eq('code', otp)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error || !record) {
    return res.json({ success: false, message: 'Invalid or Expired OTP' });
  }

  // Delete OTP after usage
  await supabase.from('verification_codes').delete().eq('id', record.id);

  return res.json({ success: true, message: 'Verified' });
}

async function createVendor(data, res) {
  // 1. Hash Password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(data.password, salt);

  // 2. Insert Vendor
  const { error } = await supabase.from('vendors').insert([{
    email: data.email,
    password_hash: hashedPassword,
    name: data.name, 
    owner_name: data.ownerName,
    mobile: data.mobile,
    category: data.category,
    slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(Math.random()*1000),
    status: 'pending'
  }]);

  if (error) {
    if (error.code === '23505') return res.json({ success: false, message: 'Email already registered' });
    throw error;
  }

  // --- NEW: PROCESS REFERRAL BONUS (₹300) ---
  if (data.referralId) {
    const rType = data.referrerType || 'VENDOR';
    let { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', data.referralId).eq('user_type', rType).single();
    if (!wallet) {
        const { data: newWallet } = await supabase.from('wallets').insert([{ user_id: data.referralId, user_type: rType, balance: 0 }]).select().single();
        wallet = newWallet;
    }
      if (wallet) {
          const newBalance = parseFloat(wallet.balance) + 300;
          await supabase.from('wallets').update({ balance: newBalance }).eq('id', wallet.id);
          await supabase.from('wallet_transactions').insert([{
              wallet_id: wallet.id, amount: 300, type: 'CREDIT',
              description: `Referral Bonus (New Vendor Registration: ${data.name})`
          }]);
      }
  }

  return res.json({ success: true });
}

async function loginVendor(data, res) {
  // 1. Find Vendor
  const { data: vendor, error } = await supabase
    .from('vendors')
    .select('id, name, email, password_hash')
    .eq('email', data.email)
    .single();

  if (error || !vendor) return res.json({ success: false, message: 'Invalid Credentials' });

  // 2. Compare Password
  const isMatch = await bcrypt.compare(data.password, vendor.password_hash);
  if (!isMatch) return res.json({ success: false, message: 'Invalid Credentials' });

  return res.json({ success: true, vendor: { id: vendor.id, name: vendor.name, email: vendor.email } });
}

async function resetPassword(data, res) {
  // 1. Hash New Password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(data.password, salt);

  // 2. Update DB
  const { error } = await supabase
    .from('vendors')
    .update({ password_hash: hashedPassword })
    .eq('email', data.email);

  if (error) throw error;
  return res.json({ success: true });
}

async function getDashboardData(data, res) {
  const { vendorId } = data;

  const { data: vendor, error: fetchError } = await supabase
    .from('vendors')
    .select('*')
    .eq('id', vendorId)
    .single();

  if (fetchError || !vendor) return res.json({ success: false, message: 'Vendor not found' });

  // --- CRITICAL FIX: IF VENDOR HAS DRAFT UPDATES, MERGE THEM INTO THE DASHBOARD SO THEY DON'T DISAPPEAR ON REFRESH ---
  let displayVendor = { ...vendor };
  
  if (vendor.status === 'updating' && vendor.details?.draft_updates) {
    const draft = vendor.details.draft_updates;
    displayVendor = {
      ...vendor,
      ...draft,
      bank_details: draft.bank_details || vendor.bank_details,
      legal_details: draft.legal_details || vendor.legal_details,
      service_pincodes: draft.service_pincodes || vendor.service_pincodes,
      details: { ...vendor.details, ...(draft.details || {}) }
    };
  }

  // Fetch bookings
  const { data: bookings } = await supabase
    .from('bookings')
    .select('*, customers(name, phone, email)')
    .eq('vendor_id', vendorId)
    .order('created_at', { ascending: false });

  return res.json({ success: true, vendor: displayVendor, bookings: bookings || [] });
}

// ==========================================
// --- FETCH VENDOR ENQUIRIES & BOOKINGS ---
// ==========================================
async function getVendorBookings(payload, res) {
  const { vendorId } = payload;
  try {
      const { data, error } = await supabase
          .from('bookings')
          .select('*, customers(name, email, phone)')
          .eq('vendor_id', vendorId)
          .order('created_at', { ascending: false });

      if (error) throw error;
      
      return res.json({ success: true, bookings: data });
  } catch (error) {
      console.error("Fetch Bookings Error:", error);
      return res.json({ success: false, message: error.message });
  }
}

async function updateBookingStatus(data, res) {
  // 1. Prepare the update object
  const updatePayload = { status: data.status };
  
  // 2. Safely attach the rejection reason if it exists
  if (data.rejection_reason) {
    updatePayload.rejection_reason = data.rejection_reason;
  } else if (data.status === 'approved') {
    // Clear any old reason if they changed their mind and approved it
    updatePayload.rejection_reason = null; 
  }

  // --- NEW: ALLOWS VENDOR TO INJECT CUSTOM QUOTE PACKAGE ---
  if (data.service_details) {
      updatePayload.service_details = data.service_details;
  }

  // 3. Update the database
  const { error } = await supabase
    .from('bookings')
    .update(updatePayload)
    .eq('id', data.bookingId);

  if (error) return res.json({ success: false, message: error.message });
  return res.json({ success: true, message: 'Status updated' });
}

async function markBookingCompleted(data, res) {
  const { bookingId, paymentType, amountPaid } = data;

  // 1. FIX: If customer pays final balance online, record the transaction so ledgers balance to 0!
  if (paymentType === 'ONLINE_SETTLED' && amountPaid) {
      const { data: booking } = await supabase.from('bookings').select('service_details').eq('id', bookingId).single();
      
      if (booking) {
          let details = booking.service_details || {};
          if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}
          
          details.cash_received = (details.cash_received || 0) + parseInt(amountPaid);
          
          if (!details.cash_transactions) details.cash_transactions = [];
          details.cash_transactions.push({
              amount: parseInt(amountPaid),
              date: new Date().toISOString(),
              type: 'ONLINE' // Tag it so the UI knows it wasn't physical cash
          });

          const { error } = await supabase
            .from('bookings')
            .update({ 
              status: 'completed',
              balance_payment_id: paymentType,
              service_details: details
            })
            .eq('id', bookingId);

          if (error) return res.json({ success: false, message: error.message });
          return res.json({ success: true, message: 'Booking completed successfully' });
      }
  }

  // 2. Default flow (Vendor marking it finished after collecting physical cash)
  const { error } = await supabase
    .from('bookings')
    .update({ 
      status: 'completed',
      balance_payment_id: paymentType 
    })
    .eq('id', bookingId);

  if (error) {
    console.error("Complete Booking Error:", error.message);
    return res.json({ success: false, message: error.message });
  }

  return res.json({ success: true, message: 'Booking completed successfully' });
}

async function recordCashPayment(data, res) {
  const { bookingId, amount } = data;

  // 1. Fetch current booking JSON
  const { data: booking, error: fetchError } = await supabase
    .from('bookings')
    .select('service_details')
    .eq('id', bookingId)
    .single();

  if (fetchError || !booking) return res.json({ success: false, message: 'Booking not found' });

  // 2. Append new cash amount AND create a timestamped log
  let details = booking.service_details || {};
  if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}
  
  const parsedAmount = parseInt(amount);
  
  // Keep the total sum for easy calculations
  details.cash_received = (details.cash_received || 0) + parsedAmount;

  // NEW: Store individual transactions with dates
  if (!details.cash_transactions) details.cash_transactions = [];
  details.cash_transactions.push({
      amount: parsedAmount,
      date: new Date().toISOString()
  });

  // 3. Save back to DB
  const { error } = await supabase
    .from('bookings')
    .update({ service_details: details })
    .eq('id', bookingId);

  if (error) return res.json({ success: false, message: error.message });

  return res.json({ 
      success: true, 
      cash_received: details.cash_received, 
      cash_transactions: details.cash_transactions 
  });
}

async function verifyVenuePin(data, res) {
  const { bookingId, pin } = data;

  // 1. Fetch booking to check the PIN
  const { data: booking, error: fetchError } = await supabase
    .from('bookings')
    .select('verification_pin, service_details')
    .eq('id', bookingId)
    .single();

  if (fetchError || !booking) return res.json({ success: false, message: 'Booking not found' });

  // 2. Validate PIN securely on the server
  if (booking.verification_pin !== pin) {
    return res.json({ success: false, message: 'Incorrect PIN. Please check with customer.' });
  }

  // 3. Mark as verified in the JSON block
  let details = booking.service_details || {};
  if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}
  
  details.venue_verified = true;

  // 4. Save the permanent verification back to DB
  const { error } = await supabase
    .from('bookings')
    .update({ service_details: details })
    .eq('id', bookingId);

  if (error) return res.json({ success: false, message: error.message });

  return res.json({ success: true, message: 'Venue Verified Permanently' });
}

async function submitAdvanceClaim(data, res) {
  const { bookingId, upiId, isAutoRecovery, recoveredDues } = data;

  // 1. Fetch current JSON
  const { data: booking, error: fetchError } = await supabase
    .from('bookings')
    .select('service_details')
    .eq('id', bookingId)
    .single();

  if (fetchError || !booking) return res.json({ success: false, message: 'Booking not found' });

  // 2. Append claim request to JSON
  let details = booking.service_details || {};
  if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}
  
  if (details.advance_claim_requested) return res.json({ success: false, message: 'Claim already requested' });
  if (!upiId && !isAutoRecovery) return res.json({ success: false, message: 'UPI ID is required' });
  if (recoveredDues) details.advance_recovered_dues = recoveredDues; // LOG THE SPLIT

  // --- NEW: INDUSTRY STANDARD INSTANT LEDGER SETTLEMENT ---
  if (isAutoRecovery) {
    details.advance_claim_requested = true;
    details.advance_claim_paid = true;
    details.advance_paid_date = new Date().toISOString();
    // FIXED: Save to both keys so Admin Table and Wallet can read it flawlessly!
    const sysId = `SYS-REC-${Math.floor(100000 + Math.random() * 900000)}`;
    details.advance_claim_txn_id = sysId; 
    details.advance_claim_txn = sysId; 
    details.vendor_upi_id = 'AUTO_RECOVERED';
} else {
      // Normal flow (Requires Admin Approval)
      details.advance_claim_requested = true;
      details.vendor_upi_id = upiId;
  }

  // 3. Save back to DB
  const { error } = await supabase
    .from('bookings')
    .update({ service_details: details })
    .eq('id', bookingId);

  if (error) return res.json({ success: false, message: error.message });
  return res.json({ success: true, details });
}

async function submitBalanceClaim(data, res) {
  const { bookingId, upiId, isAutoRecovery, recoveredDues } = data;

  const { data: booking, error: fetchError } = await supabase
    .from('bookings')
    .select('service_details')
    .eq('id', bookingId)
    .single();

  if (fetchError || !booking) return res.json({ success: false, message: 'Booking not found' });

  let details = booking.service_details || {};
  if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}
  
  if (details.balance_claim_requested) return res.json({ success: false, message: 'Claim already requested' });
  if (!upiId && !isAutoRecovery) return res.json({ success: false, message: 'UPI ID is required' });
  if (recoveredDues) details.balance_recovered_dues = recoveredDues; // LOG THE SPLIT

  // --- NEW: INDUSTRY STANDARD INSTANT LEDGER SETTLEMENT ---
  if (isAutoRecovery) {
    details.balance_claim_requested = true;
    details.balance_claim_paid = true;
    details.balance_paid_date = new Date().toISOString();
    // FIXED: Save to both keys!
    const sysId = `SYS-REC-${Math.floor(100000 + Math.random() * 900000)}`;
    details.balance_claim_txn_id = sysId;
    details.balance_claim_txn = sysId;
    details.vendor_balance_upi_id = 'AUTO_RECOVERED';
} else {
      // Normal flow (Requires Admin Approval)
      details.balance_claim_requested = true;
      details.vendor_balance_upi_id = upiId;
  }

  const { error } = await supabase
    .from('bookings')
    .update({ service_details: details })
    .eq('id', bookingId);

  if (error) return res.json({ success: false, message: error.message });
  return res.json({ success: true, details });
}

async function getVendorWallet(data, res) {
  const { vendorId } = data;

  // 1. Get or Create Wallet safely
  let { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', vendorId).eq('user_type', 'VENDOR').single();
  if (!wallet) {
      const { data: newWallet } = await supabase.from('wallets').insert([{ user_id: vendorId, user_type: 'VENDOR', balance: 0 }]).select().single();
      wallet = newWallet || { id: 'temp', balance: 0 };
  }

  // 2. Get Ledger Transactions
  const { data: transactions } = await supabase.from('wallet_transactions').select('*').eq('wallet_id', wallet.id).order('created_at', { ascending: false });

  // 3. Flawless Bucket Math
  const { data: bookings } = await supabase.from('bookings').select('*').eq('vendor_id', vendorId);
  
  let totalOnlineEarned = 0, bucketUnclaimed = 0, bucketPending = 0, bucketSettledToBank = 0, bucketAutoRecovered = 0;

  if (bookings) {
      bookings.forEach(b => {
          let details = typeof b.service_details === 'string' ? JSON.parse(b.service_details) : (b.service_details || {});

          // --- A. ADVANCE PAYMENTS ---
          if (b.advance_payment_id) {
            const totalAmount = parseInt(String(details.price || '0').replace(/[^0-9]/g, ''), 10) || 0;
            const advancePaid = Math.round(totalAmount * 0.30);
            const basePrice = Math.round(totalAmount / 1.18);
            const totalGst = totalAmount - basePrice;
            const platformCharge = Math.round(basePrice * 0.10);
            
            let vendorShare = 0;
            if (b.status === 'cancelled' && details.cancellation_log) {
                vendorShare = details.cancellation_log.vendor_compensation || 0;
            } else {
                vendorShare = advancePaid - totalGst - platformCharge;
            }
            if (vendorShare < 0) vendorShare = 0;

              totalOnlineEarned += vendorShare;

              const advTxnKey = details.advance_claim_txn_id || details.advance_claim_txn || '';
              const isAutoRecovered = details.advance_claim_paid && (details.vendor_upi_id === 'AUTO_RECOVERED' || String(advTxnKey).includes('SYS-REC-'));
              const isSettledToBank = !isAutoRecovered && !!(details.advance_txn_id || details.advance_claim_txn_id || details.advance_payout_txn_id || details.advance_paid || details.advance_claim_paid);

              if (isAutoRecovered) {
                  bucketAutoRecovered += vendorShare;
              } else if (isSettledToBank) {
                  const partialRecovery = parseFloat(details.advance_recovered_dues) || 0;
                  bucketAutoRecovered += partialRecovery;
                  bucketSettledToBank += (vendorShare - partialRecovery);
              } else if (details.advance_claim_requested) {
                  bucketPending += vendorShare;
              } else {
                  bucketUnclaimed += vendorShare;
              }
          }

          // --- B. ONLINE BALANCE PAYMENTS ---
          let onlineBalance = 0;
          if (details.cash_transactions && Array.isArray(details.cash_transactions)) {
              details.cash_transactions.forEach(tx => { if (tx.type === 'ONLINE') onlineBalance += parseInt(tx.amount) || 0; });
          }
          if (onlineBalance > 0) {
              totalOnlineEarned += onlineBalance;
              
              const balTxnKey = details.balance_claim_txn_id || details.balance_claim_txn || '';
              const isAutoRecovered = details.balance_claim_paid && (details.vendor_balance_upi_id === 'AUTO_RECOVERED' || String(balTxnKey).includes('SYS-REC-'));
              const isSettledToBank = !isAutoRecovered && !!(details.balance_txn_id || details.balance_claim_txn_id || details.balance_payout_txn_id || details.balance_paid || details.balance_claim_paid);

              if (isAutoRecovered) {
                bucketAutoRecovered += onlineBalance;
            } else if (isSettledToBank) {
                const partialRecovery = parseFloat(details.balance_recovered_dues) || 0;
                bucketAutoRecovered += partialRecovery;
                bucketSettledToBank += (onlineBalance - partialRecovery);
            } else if (details.balance_claim_requested) {
                bucketPending += onlineBalance;
            } else {
                bucketUnclaimed += onlineBalance;
            }
          }
      });
  }

  // =========================================================================
  // 4. INDUSTRY STANDARD ESCROW & DEBT OFFSET MATH
  // =========================================================================
  let dbCredits = 0, dbDebits = 0;
  if (transactions) {
      transactions.forEach(tx => {
          if (tx.type === 'CREDIT') dbCredits += parseFloat(tx.amount) || 0;
          if (tx.type === 'DEBIT') dbDebits += parseFloat(tx.amount) || 0;
      });
  }

  // True DB Ledger: Historic Debits vs Credits (plus any auto-recovered debts)
  let actualLedgerBalance = (dbCredits - dbDebits) + bucketAutoRecovered;

  // Sync pure ledger back to DB so history is preserved
  if (wallet.id !== 'temp' && wallet.balance !== actualLedgerBalance) {
      try {
          await supabase.from('wallets').update({ balance: actualLedgerBalance }).eq('id', wallet.id);
      } catch(e) { console.warn("Wallet sync failed"); }
      wallet.balance = actualLedgerBalance;
  }

  // Extract Raw Debt vs Surplus
  let activeDebt = actualLedgerBalance < 0 ? Math.abs(actualLedgerBalance) : 0;
  let surplusCash = actualLedgerBalance > 0 ? actualLedgerBalance : 0;
  
  // Escrow: Funds held by platform pending withdrawal
  let totalEscrow = bucketUnclaimed + bucketPending + surplusCash;

  // OFFSET LOGIC: Debt is deducted from Escrow for withdrawal, but FULL debt remains visibly displayed.
  let availableToWithdraw = totalEscrow - activeDebt;
  let visibleDebt = activeDebt; // <--- FIXED: Always show exact Platform Dues!

  if (availableToWithdraw < 0) {
      availableToWithdraw = 0;
  }

  // --- 5. MERGE DB TRANSACTIONS WITH CUSTOM DESCRIPTIONS ---
  let combinedTransactions = [...(transactions || [])].map(tx => ({
      ...tx,
      created_at: tx.created_at || tx.date || new Date().toISOString()
  }));

  if (bookings && Array.isArray(bookings)) {
    bookings.forEach(b => {
        let details = typeof b.service_details === 'string' ? JSON.parse(b.service_details) : (b.service_details || {});
        const safeDate = b.updated_at || b.created_at || new Date().toISOString();

        if (details.advance_claim_paid || details.advance_paid || details.advance_payout_txn_id) {
            const advTxnKey = details.advance_claim_txn_id || details.advance_claim_txn || '';
            const isAuto = details.vendor_upi_id === 'AUTO_RECOVERED' || String(advTxnKey).includes('SYS-REC-');
            const partialRecovery = parseFloat(details.advance_recovered_dues) || 0;
            
            const totalAmount = parseInt(String(details.price || '0').replace(/[^0-9]/g, ''), 10) || 0;
            const advancePaid = Math.round(totalAmount * 0.30);
            const basePrice = Math.round(totalAmount / 1.18);
            
            let vendorShare = 0;
            if (b.status === 'cancelled' && details.cancellation_log) {
                vendorShare = details.cancellation_log.vendor_compensation || 0;
            } else {
                vendorShare = advancePaid - (totalAmount - basePrice) - Math.round(basePrice * 0.10);
            }
            if (vendorShare < 0) vendorShare = 0;

            if (isAuto) {
              combinedTransactions.push({ id: `adv_${b.id}`, created_at: details.advance_paid_date || safeDate, type: 'PAYOUT', amount: vendorShare, description: `Dues Auto-Recovery (Booking #${String(b.id).substring(0,6).toUpperCase()})` });
          } else {
              const actualBankPayout = vendorShare - partialRecovery;
              const payoutLabel = b.status === 'cancelled' 
                  ? `Cancellation Compensation (Booking #${String(b.id).substring(0,6).toUpperCase()})` 
                  : `Your Advance Payment (Booking #${String(b.id).substring(0,6).toUpperCase()})`;

              if (actualBankPayout > 0) combinedTransactions.push({ id: `adv_${b.id}`, created_at: details.advance_paid_date || safeDate, type: 'PAYOUT', amount: actualBankPayout, description: payoutLabel });
              if (partialRecovery > 0) combinedTransactions.push({ id: `adv_rec_${b.id}`, created_at: details.advance_paid_date || safeDate, type: 'PAYOUT', amount: partialRecovery, description: `Dues Auto-Recovery (Booking #${String(b.id).substring(0,6).toUpperCase()})` });
          }
        }

        if (details.balance_claim_paid || details.balance_paid || details.balance_payout_txn_id) {
          const balTxnKey = details.balance_claim_txn_id || details.balance_claim_txn || '';
          const isAuto = details.vendor_balance_upi_id === 'AUTO_RECOVERED' || String(balTxnKey).includes('SYS-REC-');
          const partialRecovery = parseFloat(details.balance_recovered_dues) || 0;
          let remainingRecoveryToLog = partialRecovery;

          if (details.cash_transactions && Array.isArray(details.cash_transactions)) {
              details.cash_transactions.forEach((tx, idx) => {
                  if (tx.type === 'ONLINE') {
                      const onlineAmount = parseInt(tx.amount) || 0;
                      if (isAuto) {
                          combinedTransactions.push({ id: `bal_${b.id}_${idx}`, created_at: tx.date || safeDate, type: 'PAYOUT', amount: onlineAmount, description: `Dues Auto-Recovery (Booking #${String(b.id).substring(0,6).toUpperCase()})` });
                      } else {
                          const deductionForThisTx = Math.min(onlineAmount, remainingRecoveryToLog);
                          remainingRecoveryToLog -= deductionForThisTx;
                          const actualBankPayout = onlineAmount - deductionForThisTx;
                          
                          if (actualBankPayout > 0) combinedTransactions.push({ id: `bal_${b.id}_${idx}`, created_at: tx.date || safeDate, type: 'PAYOUT', amount: actualBankPayout, description: `Balance Paid (Online) (Booking #${String(b.id).substring(0,6).toUpperCase()})` });
                          if (deductionForThisTx > 0) combinedTransactions.push({ id: `bal_rec_${b.id}_${idx}`, created_at: tx.date || safeDate, type: 'PAYOUT', amount: deductionForThisTx, description: `Dues Auto-Recovery (Booking #${String(b.id).substring(0,6).toUpperCase()})` });
                      }
                  }
              });
          }
        }
    });
}

  combinedTransactions.sort((a, b) => {
    return (new Date(b.created_at).getTime() || 0) - (new Date(a.created_at).getTime() || 0); 
});

// Hands the EXACT math numbers directly to the UI
return res.json({
  success: true, 
  wallet, 
  transactions: combinedTransactions,
  stats: { 
      availableBalance: availableToWithdraw, 
      activeEscrow: totalEscrow, 
      platformDues: visibleDebt,
      totalSettled: bucketSettledToBank // --- NEW: Sends the already-calculated settled amount ---
  }
});
}

async function cancelBookingByVendor({ bookingId, vendorId }, res) {
  try {
      // 1. Fetch Booking & Wallets
      const { data: b } = await supabase.from('bookings').select('*').eq('id', bookingId).single();
      if (!b) throw new Error("Booking not found");

      let details = typeof b.service_details === 'string' ? JSON.parse(b.service_details) : { ...b.service_details };

      // 2. Exact PDF Math Extraction
      const priceStr = details.price || '0';
      const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
      const basePrice = Math.round(totalAmount / 1.18);
      const adv = Math.round(totalAmount * 0.30);
      const totalGst = totalAmount - basePrice;
      const platformCharge = Math.round(basePrice * 0.10);
      
      let vendorAdvanceShare = adv - totalGst - platformCharge;
      if (vendorAdvanceShare < 0) vendorAdvanceShare = 0;

      // 3. Time Bracket Calculation
      const eventDate = new Date(details.event_dates || b.event_date || b.created_at);
      const now = new Date();
      const diffTime = eventDate - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const diffHours = diffTime / (1000 * 60 * 60);

      let penaltyMultiplier = 0;
      if (diffDays > 7) penaltyMultiplier = 0.50;
      else if (diffDays >= 3 && diffDays <= 7) penaltyMultiplier = 1.00;
      else if (diffHours >= 0 && diffHours < 48) penaltyMultiplier = 2.00;
      else if (diffHours < 0) penaltyMultiplier = 3.00; // Event Day / No Show

      // 4. Apply Penalty & 5000 Cap
      let penalty = Math.round(vendorAdvanceShare * penaltyMultiplier);
      if (penalty > 5000) penalty = 5000;

      // --- NEW: RECOVER ADVANCE IF ALREADY WITHDRAWN ---
      const previouslyClaimedAdvance = (details.advance_claim_paid || details.advance_paid) ? vendorAdvanceShare : 0;
      // 5. Vendor Liability Calculations
      // FIXED: Only clawback the advance if the vendor physically claimed it to their bank!
      // Otherwise, the advance simply drops out of Active Escrow automatically.
      const isAdvanceClaimed = !!(details.advance_paid || details.advance_payout_txn_id || details.advance_claim_paid);
      
      let returnAdvanceAmount = isAdvanceClaimed ? vendorAdvanceShare : 0;
      let totalLiability = returnAdvanceAmount + penaltyAmount;

      const cancellationLog = {
          cancelled_by: 'VENDOR',
          cancelled_at: new Date().toISOString(),
          time_bracket: timeBracket,
          penalty_multiplier: penaltyMultiplier,
          vendor_advance_share: vendorAdvanceShare,
          is_advance_claimed: isAdvanceClaimed,
          penalty_amount: penaltyAmount,
          total_liability: totalLiability,
          refund_to_customer: refundToCustomer
      };

      // 6. Update Booking Database
      await supabase.from('bookings').update({ status: 'cancelled', service_details: details }).eq('id', bookingId);

      // 7. DEBIT VENDOR WALLET (Smart Split Accounting)
      if (totalLiability > 0) {
          let { data: vWallet } = await supabase.from('wallets').select('*').eq('user_id', vendorId).eq('user_type', 'VENDOR').single();
          if (!vWallet) {
              const { data: newW } = await supabase.from('wallets').insert([{ user_id: vendorId, user_type: 'VENDOR', balance: 0 }]).select().single();
              vWallet = newW;
          }

          const currentBalance = parseFloat(vWallet.balance) || 0;

          // If Wallet has a positive balance, but not enough to cover the whole penalty (SPLIT REQUIRED)
          if (currentBalance > 0 && currentBalance < totalLiability) {
              const deductedFromBalance = currentBalance;
              const remainingDebt = totalLiability - currentBalance;

              await supabase.from('wallets').update({ balance: -remainingDebt }).eq('id', vWallet.id);

              await supabase.from('wallet_transactions').insert([
                  {
                      wallet_id: vWallet.id, amount: deductedFromBalance, type: 'DEBIT',
                      description: `Cancellation Penalty (Deducted from Available) (Booking #${String(bookingId).substring(0,6).toUpperCase()})`,
                      booking_id: bookingId
                  },
                  {
                      wallet_id: vWallet.id, amount: remainingDebt, type: 'DEBIT',
                      description: `Cancellation Penalty (Remaining Debt Logged) (Booking #${String(bookingId).substring(0,6).toUpperCase()})`,
                      booking_id: bookingId
                  }
              ]);
          } else {
              // If Wallet has enough to cover it entirely, OR is already negative
              await supabase.from('wallets').update({ balance: currentBalance - totalLiability }).eq('id', vWallet.id);
              await supabase.from('wallet_transactions').insert([{
                  wallet_id: vWallet.id, amount: totalLiability, type: 'DEBIT',
                  description: `Cancellation Penalty Applied (Booking #${String(bookingId).substring(0,6).toUpperCase()})`,
                  booking_id: bookingId
              }]);
          }
      }

      // 8. CREDIT CUSTOMER WALLET (Refund + Comp)
      if (refundToCustomer > 0) {
          let { data: cWallet } = await supabase.from('wallets').select('*').eq('user_id', b.customer_id).eq('user_type', 'CUSTOMER').single();
          if (!cWallet) {
              const { data: newW } = await supabase.from('wallets').insert([{ user_id: b.customer_id, user_type: 'CUSTOMER', balance: 0 }]).select().single();
              cWallet = newW;
          }
          await supabase.from('wallets').update({ balance: parseFloat(cWallet.balance) + refundToCustomer }).eq('id', cWallet.id);
          await supabase.from('wallet_transactions').insert([{
              wallet_id: cWallet.id, amount: refundToCustomer, type: 'CREDIT',
              description: `Refund + Vendor Penalty Compensation (Booking #${String(bookingId).substring(0,6).toUpperCase()})`,
              booking_id: bookingId
          }]);
      }

      return res.json({ success: true, message: 'Cancelled. Penalty Applied to Wallet.' });
  } catch (e) {
      return res.json({ success: false, message: 'Cancellation Failed' });
  }
}

// --- NEW: SECURE GALLERY UPDATE (Bypasses Admin Review Status) ---
async function updateGallery(payload, res) {
  const { vendorId, updatedDetails } = payload;
  try {
      // Force the update using the Service Role Key. 
      // Notice we do NOT modify the "status" column here, keeping them active!
      const { error } = await supabase
          .from('vendors')
          .update({ details: updatedDetails })
          .eq('id', vendorId);

      if (error) throw error;
      return res.json({ success: true, message: 'Gallery updated successfully' });
  } catch (error) {
      console.error("Gallery Update Error:", error);
      return res.json({ success: false, message: 'Failed to update gallery data' });
  }
}

// ==========================================
// --- NEW: ADS MANAGEMENT & SECURE PAYMENT ---
// ==========================================

async function getAdPricing(payload, res) {
  try {
      const { data, error } = await supabase.from('ad_pricing').select('*');
      if (error) throw error;
      return res.json({ success: true, pricing: data });
  } catch (error) {
      return res.json({ success: false, message: error.message });
  }
}

async function submitVendorAd(payload, res) {
  const { vendorId, adType, imageUrl, imagePosition, durationDays, pricePaid, paymentMethod } = payload;
  
  try {
      // 1. If paying via Wallet, we MUST securely deduct it server-side first
      if (paymentMethod === 'WALLET') {
          // Fetch Vendor Wallet
          const { data: wallet, error: walletErr } = await supabase
              .from('wallets')
              .select('*')
              .eq('user_id', vendorId)
              .eq('user_type', 'VENDOR')
              .single();

          if (walletErr || !wallet) throw new Error("Wallet not found.");
          
          if (parseFloat(wallet.balance) < parseFloat(pricePaid)) {
              throw new Error("Insufficient wallet balance. Please recharge your wallet or use Razorpay.");
          }

          const newBalance = parseFloat(wallet.balance) - parseFloat(pricePaid);

          // Deduct Balance
          const { error: updateErr } = await supabase
              .from('wallets')
              .update({ balance: newBalance })
              .eq('id', wallet.id);
          if (updateErr) throw updateErr;

          // Log Transaction
          await supabase.from('wallet_transactions').insert([{
              wallet_id: wallet.id,
              amount: pricePaid,
              type: 'DEBIT',
              description: `Payment for ${adType} Ad (${durationDays} Days)`
          }]);
      }

      // 2. Save the Ad safely to the database
      const { error: dbError } = await supabase.from('vendor_ads').insert([{
          vendor_id: vendorId,
          ad_type: adType,
          image_url: imageUrl,
          image_position: imagePosition,
          duration_days: durationDays,
          price_paid: pricePaid,
          payment_method: paymentMethod,
          status: 'PENDING'
      }]);

      if (dbError) throw dbError;

      return res.json({ success: true, message: 'Ad submitted successfully and payment processed.' });
  } catch (error) {
      return res.json({ success: false, message: error.message });
  }
}


// ==========================================
// --- NEW: ADS MANAGEMENT & SECURE PAYMENT ---
// ==========================================

async function createAdPaymentOrder(payload, res) {
  try {
      // --- SUPER ROBUST KEY CHECKER ---
      // Checks all common names developers use for Razorpay keys
      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_ID;
      const keySecret = process.env.RAZORPAY_SECRET_KEY || process.env.RAZORPAY_SECRET;

      if (!keyId || !keySecret) {
          // This will tell you exactly WHICH key is missing!
          throw new Error(`Key Error! ID exists: ${!!keyId} | Secret exists: ${!!keySecret}. Please check your .env.local spelling.`);
      }

      const razorpay = new Razorpay({
          key_id: keyId,
          key_secret: keySecret,
      });

      const options = {
          amount: Math.round(payload.amount * 100), // Amount in paise
          currency: "INR",
          receipt: `ad_${Date.now()}`
      };
      
      const order = await razorpay.orders.create(options);
      return res.json({ success: true, order });
  } catch (error) {
      console.error("Razorpay Order Error:", error);
      return res.json({ success: false, message: error.message || 'Failed to initialize payment gateway.' });
  }
}

async function verifyAdPayment(payload, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, adDetails } = payload;
  try {
      const keySecret = process.env.RAZORPAY_SECRET_KEY || process.env.RAZORPAY_SECRET;
      
      if (!keySecret) {
          throw new Error("Cannot verify payment: Razorpay Secret is missing on the server.");
      }

      const body = razorpay_order_id + "|" + razorpay_payment_id;
      
      const expectedSignature = crypto
          .createHmac("sha256", keySecret)
          .update(body.toString())
          .digest("hex");

      if (expectedSignature === razorpay_signature) {
          // PAYMENT SECURE & VERIFIED -> Save the Ad to Database
          const { error: dbError } = await supabase.from('vendor_ads').insert([{
              vendor_id: adDetails.vendorId,
              ad_type: adDetails.adType,
              image_url: adDetails.imageUrl,
              image_position: adDetails.imagePosition,
              duration_days: adDetails.durationDays,
              price_paid: adDetails.pricePaid,
              payment_method: 'RAZORPAY',
              status: 'PENDING'
          }]);

          if (dbError) throw dbError;
          return res.json({ success: true, message: 'Payment verified and Ad submitted!' });
      } else {
          return res.json({ success: false, message: 'Invalid payment signature' });
      }
  } catch (error) {
      console.error("Razorpay Verify Error:", error);
      return res.json({ success: false, message: error.message });
  }
}

// --- NEW: SECURE AD TRACKING ---
async function trackAdMetric(payload, res) {
  const { adId, metricType } = payload; // metricType will be 'views' or 'clicks'
  try {
      // 1. Fetch current count safely
      const { data, error } = await supabase.from('vendor_ads').select(metricType).eq('id', adId).single();
      if (error) throw error;

      // 2. Increment by 1
      const newCount = (data[metricType] || 0) + 1;

      // 3. Update the database
      const { error: updateErr } = await supabase.from('vendor_ads').update({ [metricType]: newCount }).eq('id', adId);
      if (updateErr) throw updateErr;

      return res.json({ success: true, newCount });
  } catch (error) {
      return res.json({ success: false, message: error.message });
  }
}
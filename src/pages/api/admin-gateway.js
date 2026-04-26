import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import { Resend } from 'resend'; // NEW: For Automated Emails



// This bypasses RLS, allowing the admin to do anything
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method Not Allowed' });

  const { action, payload } = req.body;

  try {
    switch (action) {
      // --- AUTH & SETUP ---
      case 'createAdmin':
        return await createAdmin(payload, res);
      case 'loginAdmin':
        return await loginAdmin(payload, res);

      // --- VENDOR CONTROLS ---
      case 'fetchAllVendors':
        return await fetchAllVendors(res);
      case 'updateVendorStatus':
        return await updateVendorStatus(payload, res);
      case 'deleteVendor':
        return await deleteVendor(payload, res);

      // --- ADMIN MANAGEMENT (FIXED) ---
      case 'fetchAdmins':
        return await fetchAdmins(payload, res);
      
      case 'updateAdminStatus':
        return await updateAdminStatus(payload, res);

      // --- HEAVY ADMIN CONTROLS (NEW) ---
      case 'fetchAllBookings':
        return await fetchAllBookings(res);
      case 'adminOverrideBooking':
        return await adminOverrideBooking(payload, res);
      case 'fetchAllCustomers':
        return await fetchAllCustomers(res);
      case 'fetchVendorFinancials':
        return await fetchVendorFinancials(payload, res);

      case 'processWalletAdjustment':
        return await processWalletAdjustment(payload, res);

      // --- NEW: MASTER TREASURY ---
      case 'fetchMasterTreasury':
        return await fetchMasterTreasury(res);

      case 'getAllVendorAds':
        return await getAllVendorAds(payload, res);
      case 'updateAdStatus':
        return await updateAdStatus(payload, res);

      default:
        return res.status(400).json({ success: false, message: 'Invalid Action' });
    }
  } catch (error) {
    console.error("Admin Gateway Error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

/* -------------------------------------------------------------------------- */
/* LOGIC FUNCTIONS                                                            */
/* -------------------------------------------------------------------------- */

async function createAdmin(data, res) {
  // 1. Verify Master Key
  if (data.masterKey !== process.env.ADMIN_MASTER_KEY) {
    return res.status(403).json({ success: false, message: 'Invalid Master Key' });
  }

  // 2. Hash Password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(data.password, salt);

  // 3. Create Admin
  const { error } = await supabase.from('admins').insert([{
    name: data.name,
    email: data.email,
    password_hash: hashedPassword,
    status: 'active'
  }]);

  if (error) {
    if (error.code === '23505') return res.json({ success: false, message: 'Email already exists' });
    throw error;
  }
  return res.json({ success: true, message: 'Admin Created' });
}

async function loginAdmin(data, res) {
  const { data: admin, error } = await supabase
    .from('admins')
    .select('*')
    .eq('email', data.email)
    .single();

  if (error || !admin) return res.json({ success: false, message: 'Invalid Credentials' });
  if (admin.status !== 'active') return res.json({ success: false, message: 'Account Suspended' });

  const isMatch = await bcrypt.compare(data.password, admin.password_hash);
  if (!isMatch) return res.json({ success: false, message: 'Invalid Credentials' });

  return res.json({ success: true, admin: { id: admin.id, name: admin.name, email: admin.email } });
}

async function fetchAllVendors(res) {
  const { data, error } = await supabase
    .from('vendors')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return res.json({ success: true, data });
}

async function updateVendorStatus({ id, status }, res) {
  // 1. Fetch the vendor to see if they have pending drafts
  const { data: vendor, error: fetchError } = await supabase
    .from('vendors')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError) throw fetchError;

  let updatePayload = { status };

  // --- NEW: Helper to safely clear 'is_pending' from packages ---
  const cleanPackages = (detailsObj) => {
    let newDetails = { ...(detailsObj || {}) };
    if (Array.isArray(newDetails.packages)) {
      newDetails.packages = newDetails.packages.map(p => ({ ...p, is_pending: false }));
    }
    return newDetails;
  };

  // 2. DRAFT MERGE LOGIC: If approving an update, merge draft into live columns
  if (status === 'approved' && vendor.status === 'updating' && vendor.details?.draft_updates) {
    const draft = vendor.details.draft_updates;
    
    // Clean pending flags from packages before going live
    const cleanedDraftDetails = cleanPackages(draft.details);

    updatePayload = {
      status: 'approved',
      name: draft.name || vendor.name,
      // --- PREVENT DB CRASH: Stringify array if the column is text ---
      category: Array.isArray(draft.category) ? JSON.stringify(draft.category) : (draft.category || vendor.category), 
      owner_name: draft.owner_name || vendor.owner_name,
      mobile: draft.mobile || vendor.mobile,
      min_price: draft.min_price || vendor.min_price,
      max_price: draft.max_price || vendor.max_price,
      service_pincodes: draft.service_pincodes || vendor.service_pincodes,
      bank_details: { ...vendor.bank_details, ...draft.bank_details },
      legal_details: { ...vendor.legal_details, ...draft.legal_details },
      details: { 
        ...vendor.details, 
        ...cleanedDraftDetails, // Automatically merges details.city and details.state safely
        draft_updates: null,
        is_onboarded: true 
      } 
    };
  } 
  // 3. REJECT UPDATE LOGIC: If rejecting an update, drop the draft but keep them approved
  else if (status === 'rejected' && vendor.status === 'updating') {
    updatePayload = {
      status: 'approved', // Revert to their live approved state
      details: { ...vendor.details, draft_updates: null } // Delete the rejected draft
    };
  }
  // 4. FIRST TIME APPROVAL LOGIC: Clean live packages if it's a new vendor
  else if (status === 'approved' && vendor.status !== 'updating') {
    const cleanedLiveDetails = cleanPackages(vendor.details);
    updatePayload = {
      status: 'approved',
      details: {
        ...cleanedLiveDetails,
        is_onboarded: true // Permanently unlock vendor dashboard
      }
    };
  }

  /// Execute
  const { error } = await supabase.from('vendors').update(updatePayload).eq('id', id);
  if (error) throw error;

  // --- NEW: AUTOMATED LEGAL AGREEMENT EMAIL (Industry Standard) ---
  // Send email ONLY if it's a first-time approval (from 'pending' to 'approved')
  if (status === 'approved' && vendor.status === 'pending') {
      try {
          const resend = new Resend(process.env.RESEND_API_KEY);
          
          // Safely extract business name
          const bizName = vendor.details?.biz_name || vendor.name;
          const dateStr = new Date().toLocaleDateString('en-IN');
          
          await resend.emails.send({
              from: 'Management Baba Onboarding <aggrement@jankavach.org>', // Note: Update domain if needed
              to: vendor.email,
              subject: '🎉 Approved: Welcome to Management Baba! (Master Service Agreement Attached)',
              html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                      <div style="text-align: center; margin-bottom: 20px;">
                          <h2 style="color: #16a34a; margin: 0;">Profile Approved!</h2>
                          <p style="color: #64748b; font-size: 14px;">Your business is now live on the platform.</p>
                      </div>
                      <p>Dear <strong>${vendor.owner_name || 'Partner'}</strong>,</p>
                      <p>Congratulations! Your business profile for <strong>${bizName}</strong> has been successfully verified and approved.</p>
                      
                      <div style="background: #f8fafc; padding: 15px; border-radius: 6px; margin: 20px 0; border: 1px solid #e2e8f0; font-size: 12px; color: #334155;">
                          <h3 style="margin-top: 0; color: #0f172a; font-size: 14px; text-transform: uppercase;">Digital Master Service Agreement Copy</h3>
                          <p><strong>Effective Date:</strong> ${dateStr}</p>
                          <p>As digitally accepted during your onboarding submission, this confirms the binding agreement between Management Baba (Platform) and ${bizName} (Vendor).</p>
                          <ul style="padding-left: 15px;">
                              <li><strong>Fees:</strong> 10% platform commission on base booking value.</li>
                              <li><strong>Payouts:</strong> 30% advance routed online; 70% balance collected by you.</li>
                              <li><strong>Cancellations:</strong> Subject to standard penalty brackets (Max ₹5000) debited from wallet.</li>
                          </ul>
                          <p><em>Please retain this email for your legal records. You can now access your Verified Partner Certificate from your Dashboard Overview.</em></p>
                      </div>
                      
                      <a href="https://managementbaba.com/vendor/login" style="display: inline-block; background: #0f172a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">Login to Dashboard</a>
                  </div>
              `
          });
      } catch (emailError) {
          console.error("Email failed to send, but status updated:", emailError);
      }
  }

  return res.json({ success: true });
}

async function deleteVendor({ id }, res) {
  const { error } = await supabase.from('vendors').delete().eq('id', id);
  if (error) throw error;
  return res.json({ success: true });
}

async function fetchAdmins(data, res) {
  // 1. Security Check: Master Key required to see other admins
  if (data.masterKey !== process.env.ADMIN_MASTER_KEY) {
    return res.status(403).json({ success: false, message: 'Invalid Master Key' });
  }

  // 2. Fetch admins (excluding sensitive password hash)
  const { data: admins, error } = await supabase
    .from('admins')
    .select('id, name, email, status, role, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return res.json({ success: true, data: admins });
}

async function updateAdminStatus(data, res) {
  // 1. Security Check: Master Key required to change admin status
  if (data.masterKey !== process.env.ADMIN_MASTER_KEY) {
    return res.status(403).json({ success: false, message: 'Invalid Master Key' });
  }

  const { error } = await supabase
    .from('admins')
    .update({ status: data.status })
    .eq('id', data.id);

  if (error) throw error;
  return res.json({ success: true });
}

/* -------------------------------------------------------------------------- */
/* HEAVY ADMIN CONTROL FUNCTIONS (NEW)                                        */
/* -------------------------------------------------------------------------- */

async function fetchAllBookings(res) {
  // This single query grabs the booking, PLUS the exact customer and vendor details attached to it.
  const { data, error } = await supabase
    .from('bookings')
    .select(`
      *,
      customers (name, email, phone),
      vendors (name, email, mobile, category, status) 
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Admin Fetch Bookings Error:", error.message);
    return res.json({ success: false, message: error.message });
  }
  
  return res.json({ success: true, data });
}

async function adminOverrideBooking(data, res) {
  // God-mode control: Can forcefully update status, change PIN, or delete entirely
  const { actionType, bookingId, updateData } = data;

  try {
    if (actionType === 'DELETE') {
      const { error } = await supabase.from('bookings').delete().eq('id', bookingId);
      if (error) throw error;
      return res.json({ success: true, message: 'Booking permanently deleted' });
    } 
    
    if (actionType === 'UPDATE') {
      const { error } = await supabase.from('bookings').update(updateData).eq('id', bookingId);
      if (error) throw error;
      return res.json({ success: true, message: 'Booking force-updated' });
    }

    return res.json({ success: false, message: 'Invalid Admin Override Action' });
  } catch (error) {
    console.error("Admin Override Error:", error.message);
    return res.json({ success: false, message: error.message });
  }
}

async function fetchAllCustomers(res) {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return res.json({ success: true, data });
}

async function processWalletAdjustment(data, res) {
  const { userId, userType, amount, type, description, bookingId } = data;
  // type must be 'CREDIT' or 'DEBIT'
  
  try {
    // 1. Get or Create Wallet
    let { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', userId).eq('user_type', userType).single();
    if (!wallet) {
      const { data: newWallet } = await supabase.from('wallets').insert([{ user_id: userId, user_type: userType, balance: 0 }]).select().single();
      wallet = newWallet;
    }

    // 2. Calculate new balance
    const numericAmount = parseFloat(amount);
    const newBalance = type === 'CREDIT' ? parseFloat(wallet.balance) + numericAmount : parseFloat(wallet.balance) - numericAmount;

    // 3. Update Wallet Balance
    await supabase.from('wallets').update({ balance: newBalance }).eq('id', wallet.id);

    // 4. Create Transaction Ledger Entry
    await supabase.from('wallet_transactions').insert([{
      wallet_id: wallet.id,
      amount: numericAmount,
      type: type,
      description: description,
      booking_id: bookingId || null
    }]);

    return res.json({ success: true, message: `Wallet successfully ${type === 'CREDIT' ? 'credited' : 'debited'}` });
  } catch (error) {
    console.error("Wallet Adjustment Error:", error);
    return res.json({ success: false, message: error.message });
  }
}

async function fetchVendorFinancials(data, res) {
  const { vendorId } = data;

  // 1. Get Wallet safely
  let { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', vendorId).eq('user_type', 'VENDOR').single();
  if (!wallet) {
      return res.json({ 
          success: true, wallet: { balance: 0 }, transactions: [], 
          stats: { totalOnlineEarned: 0, ledgerDebits: 0, computedBalance: 0, claimPending: 0, unclaimed: 0 }
      });
  }

  // 2. Get Ledger Transactions
  const { data: transactions } = await supabase.from('wallet_transactions').select('*').eq('wallet_id', wallet.id).order('created_at', { ascending: false });

  // 3. Flawless Bucket Math
  const { data: bookings } = await supabase.from('bookings').select('*').eq('vendor_id', vendorId);
  
  // --- NEW: DEDICATED AUTO-RECOVERY BUCKET ---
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
            
            // --- FIXED: CANCELLATION COMPENSATION LOGIC ---
            let vendorShare = 0;
            if (b.status === 'cancelled' && details.cancellation_log) {
                vendorShare = details.cancellation_log.vendor_compensation || 0;
            } else {
                vendorShare = advancePaid - totalGst - platformCharge;
            }
            if (vendorShare < 0) vendorShare = 0;

              totalOnlineEarned += vendorShare;

              // PERFECT SEPARATION: Explicitly check for 'SYS-REC-' tag to route to Auto-Recovery
              const isAutoRecovered = details.advance_claim_paid && (details.vendor_upi_id === 'AUTO_RECOVERED' || String(details.advance_claim_txn || '').includes('SYS-REC-'));
              const isSettledToBank = !isAutoRecovered && !!(details.advance_txn_id || details.advance_claim_txn_id || details.advance_payout_txn_id || details.advance_paid || details.advance_claim_paid);

              if (isAutoRecovered) {
                bucketAutoRecovered += vendorShare;
            } else if (isSettledToBank) {
                // --- FIX: SPLIT THE MATH BETWEEN BANK AND DEBT OFFSET ---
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
              
              // PERFECT SEPARATION: Explicitly check for 'SYS-REC-' tag to route to Auto-Recovery
              const isAutoRecovered = details.balance_claim_paid && (details.vendor_balance_upi_id === 'AUTO_RECOVERED' || String(details.balance_claim_txn || '').includes('SYS-REC-'));
              const isSettledToBank = !isAutoRecovered && !!(details.balance_txn_id || details.balance_claim_txn_id || details.balance_payout_txn_id || details.balance_paid || details.balance_claim_paid);

              if (isAutoRecovered) {
                bucketAutoRecovered += onlineBalance;
            } else if (isSettledToBank) {
                // --- FIX: SPLIT THE MATH BETWEEN BANK AND DEBT OFFSET ---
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

  let dbCredits = 0, dbDebits = 0;
  if (transactions) {
      transactions.forEach(tx => {
          if (tx.type === 'CREDIT') dbCredits += parseFloat(tx.amount) || 0;
          if (tx.type === 'DEBIT') dbDebits += parseFloat(tx.amount) || 0;
      });
  }

  // --- TRUE "UN-SQUASHED" UI MATH ---
  // 1. Dues drop instantly by exactly what was auto-recovered
  let activeDebt = dbDebits - bucketAutoRecovered;
  if (activeDebt < 0) activeDebt = 0;

  // 2. Available balance drops instantly because the funds were routed to Auto-Recovery
  let displayUnclaimed = bucketUnclaimed + dbCredits;
  let displayPending = bucketPending;

  // 3. Lock the Top Card UI correctly to show Debt separately from Available Funds
  let trueComputedBalance = 0;
  if (activeDebt > 0) {
      trueComputedBalance = -activeDebt; 
  } else {
      trueComputedBalance = displayUnclaimed + displayPending;
  }

  // 4. Safely Sync DB
  if (wallet.id !== 'temp' && wallet.balance !== trueComputedBalance) {
      try {
          await supabase.from('wallets').update({ balance: trueComputedBalance }).eq('id', wallet.id);
      } catch(e) { console.warn("Wallet sync failed, keeping computed balance"); }
      wallet.balance = trueComputedBalance;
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

        // --- A. RESTORED ADVANCE PAYMENTS (With Cancellation Math) ---
        if (details.advance_claim_paid || details.advance_paid || details.advance_payout_txn_id) {
            const advTxnKey = details.advance_claim_txn_id || details.advance_claim_txn || '';
            const isAuto = details.vendor_upi_id === 'AUTO_RECOVERED' || String(advTxnKey).includes('SYS-REC-');
            const partialRecovery = parseFloat(details.advance_recovered_dues) || 0;
            
            const totalAmount = parseInt(String(details.price || '0').replace(/[^0-9]/g, ''), 10) || 0;
            const advancePaid = Math.round(totalAmount * 0.30);
            const basePrice = Math.round(totalAmount / 1.18);
            
            // Logic dynamically adapts if the booking was cancelled!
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
                if (actualBankPayout > 0) combinedTransactions.push({ id: `adv_${b.id}`, created_at: details.advance_paid_date || safeDate, type: 'PAYOUT', amount: actualBankPayout, description: `Your Advance Payment (Booking #${String(b.id).substring(0,6).toUpperCase()})` });
                if (partialRecovery > 0) combinedTransactions.push({ id: `adv_rec_${b.id}`, created_at: details.advance_paid_date || safeDate, type: 'PAYOUT', amount: partialRecovery, description: `Dues Auto-Recovery (Booking #${String(b.id).substring(0,6).toUpperCase()})` });
            }
        }

        // --- B. CLEANED ONLINE BALANCE PAYMENTS ---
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

// --- NEW: CALCULATE RUNNING BALANCE (BANK STATEMENT STYLE) ---
let currentRunBal = trueComputedBalance;
combinedTransactions.forEach(tx => {
    tx.running_balance = currentRunBal;
    // Reverse-engineer the balance before this transaction occurred by undoing the math
    if (tx.type === 'DEBIT' || tx.type === 'PAYOUT') {
        currentRunBal += parseFloat(tx.amount) || 0;
    } else if (tx.type === 'CREDIT') {
        currentRunBal -= parseFloat(tx.amount) || 0;
    }
});

return res.json({
      success: true, 
      wallet, 
      transactions: combinedTransactions,
      stats: { 
          totalOnlineEarned, 
          ledgerDebits: bucketSettledToBank, 
          computedBalance: trueComputedBalance, 
          claimPending: displayPending, 
          unclaimed: displayUnclaimed 
      }
  });
}

async function fetchMasterTreasury(res) {
  try {
      // --- UPGRADED: FETCHES DEEP JOINS FOR DYNAMIC FILTERING ---
      const { data: bookings, error: bErr } = await supabase
          .from('bookings')
          .select(`
              id, created_at, status, advance_payment_id, service_details, event_date,
              customers:customer_id(name, email),
              vendors:vendor_id(name, email)
          `);
          
      const { data: wallets, error: wErr } = await supabase
          .from('wallets')
          .select('user_type, balance, user_id');

      if (bErr || wErr) throw new Error('Database fetch failed');

      return res.json({
          success: true,
          data: { bookings: bookings || [], wallets: wallets || [] }
      });

  } catch (error) {
      console.error("Treasury Error:", error);
      return res.json({ success: false, message: 'Failed to fetch treasury' });
  }
}

// ==========================================
// --- NEW: ADMIN ADS MANAGEMENT ---
// ==========================================

async function getAllVendorAds(payload, res) {
  try {
      const { data, error } = await supabase
          .from('vendor_ads')
          .select('*, vendors(name)')
          .order('created_at', { ascending: false });
          
      if (error) throw error;
      return res.json({ success: true, ads: data });
  } catch (error) {
      return res.json({ success: false, message: error.message });
  }
}

async function updateAdStatus(payload, res) {
  const { adId, status } = payload;
  
  try {
      // 1. Fetch the Ad details first
      const { data: ad, error: fetchErr } = await supabase.from('vendor_ads').select('*').eq('id', adId).single();
      if (fetchErr) throw fetchErr;

      let updatePayload = { status: status };
      
      // 2. If Approved, the duration clock starts right now
      if (status === 'APPROVED') {
          updatePayload.approved_at = new Date().toISOString();
      }

      // 3. SECURE REFUND: If Rejected or sent for correction, refund the wallet
      if ((status === 'REJECTED' || status === 'CORRECTION') && ad.payment_method === 'WALLET') {
          // Check if we already refunded it to prevent double refunds
          if (ad.status !== 'REJECTED' && ad.status !== 'CORRECTION') {
              const { data: wallet } = await supabase
                  .from('wallets')
                  .select('*')
                  .eq('user_id', ad.vendor_id)
                  .eq('user_type', 'VENDOR')
                  .single();

              if (wallet) {
                  const newBalance = parseFloat(wallet.balance) + parseFloat(ad.price_paid);
                  
                  await supabase.from('wallets').update({ balance: newBalance }).eq('id', wallet.id);
                  await supabase.from('wallet_transactions').insert([{
                      wallet_id: wallet.id,
                      amount: ad.price_paid,
                      type: 'CREDIT',
                      description: `Refund: Ad Rejected/Correction Required (${ad.ad_type})`
                  }]);
              }
          }
      }

      // 4. Update the Ad Status
      const { error: updateErr } = await supabase.from('vendor_ads').update(updatePayload).eq('id', adId);
      if (updateErr) throw updateErr;

      return res.json({ success: true, message: `Ad marked as ${status}` });
  } catch (error) {
      return res.json({ success: false, message: error.message });
  }
}
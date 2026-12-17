-- 17 Dec 2026, Premium clean-up. Safe to run more than once.

-- 1. The "Premium badge" benefit is gone: the header badge it controlled was removed on 16 Dec.
DELETE FROM tbl_premium_benefit WHERE code = 'premium_badge';

-- 2. Footer and Contact Us text written for Premium instead of Gaming Helper
--    (admins can still change it in Admin Area > Contact Info).
UPDATE tbl_contact_info
   SET footer_description = 'Premium Gaming Helper is a members-only home for selected Gaming Helper players, with live cricket and Kabaddi prediction markets and Premium benefits.',
       title = 'Premium Gaming Helper is a members-only home for selected Gaming Helper players, with priority support and Premium benefits.'
 WHERE footer_description LIKE 'Gaming Helper offers you%'
    OR title LIKE 'Gaming Helper offers you%';

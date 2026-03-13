-- ============================================
-- Create Admin User
-- ============================================
-- Run this AFTER you have created a user in Supabase Auth
-- User UID: 600590a1-eef7-4606-aa60-4d9e39649323
-- ============================================

-- Make user admin by UID:
UPDATE public.profiles 
SET user_type = 'admin' 
WHERE id = '600590a1-eef7-4606-aa60-4d9e39649323';

-- OR by email:
-- UPDATE public.profiles 
-- SET user_type = 'admin' 
-- WHERE email = 'admin@agrihub.ug';

-- Verify it worked:
SELECT id, email, user_type FROM public.profiles WHERE user_type = 'admin';

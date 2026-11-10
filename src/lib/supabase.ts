import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key) : null;
export const usernameEmail = (username: string) => `${username.toLowerCase()}@accounts.typinghorse.app`;
export const validUsername = (value: string) => /^[a-zA-Z0-9_]{3,24}$/.test(value);
export const strongPassword = (value: string) => value.length >= 12 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value) && /[!@#$%^&*()_+\-=\[\]{};'\\:"|<>?,./`~]/.test(value);

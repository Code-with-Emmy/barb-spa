import { supabase } from './supabase';

export const signUp = async (email: string, password: string, fullName: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });
  return { data, error };
};

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  return { user, error };
};

export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return { data, error };
};

export const isAdmin = async () => {
  const { user } = await getCurrentUser();
  if (!user) return false;
  
  const { data } = await getUserProfile(user.id);
  return data?.role === 'admin';
};

export const isStaff = async () => {
  const { user } = await getCurrentUser();
  if (!user) return false;
  
  const { data } = await getUserProfile(user.id);
  return data?.role === 'staff' || data?.role === 'admin';
};

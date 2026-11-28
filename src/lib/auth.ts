import { supabase, isSupabaseConfigured } from "./supabase";

export type AccountRole = "customer" | "staff" | "admin";

export const signUp = async (
  email: string,
  password: string,
  fullName: string,
  role: AccountRole = "customer",
  businessType?: "barber" | "spa" | "both"
) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role,
        business_type: businessType || null,
      },
    },
  });

  if (!error && data.user && isSupabaseConfigured) {
    try {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        email,
        full_name: fullName,
        role,
      });
    } catch {
      // Trigger or RLS may handle profile creation
    }
  }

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
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { user, error };
};

export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  return { data, error };
};

export const isAdmin = async () => {
  const { user } = await getCurrentUser();
  if (!user) return false;

  const { data } = await getUserProfile(user.id);
  return data?.role === "admin";
};

export const isStaff = async () => {
  const { user } = await getCurrentUser();
  if (!user) return false;

  const { data } = await getUserProfile(user.id);
  return data?.role === "staff" || data?.role === "admin";
};

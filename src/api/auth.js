import client, { unwrap } from "./client.js";

export const login = (identifier, password) => client.post("/auth/login", { identifier, password }).then(unwrap);
export const register = (body) => client.post("/auth/register", { ...body, role: "customer" }).then(unwrap);
export const verifyOtp = (email, otp) => client.post("/auth/verify-otp", { email, otp }).then(unwrap);
export const resendOtp = (email) => client.post("/auth/send-otp", { email }).then(unwrap);
export const forgotPassword = (email) => client.post("/auth/forgot-password", { email }).then(unwrap);
export const resetPassword = (body) => client.post("/auth/reset-password", body).then(unwrap);
export const logout = () => client.post("/auth/logout").then(unwrap);

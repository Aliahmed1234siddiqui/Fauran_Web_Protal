import client, { unwrap } from "./client.js";

/** { user, addressCount, orderCount } */
export const getProfile = () => client.get("/customer/profile").then(unwrap);

/** Send only what changed: { name?, phone?, profileImage?: File }. Email cannot be changed. */
export function updateProfile({ name, phone, profileImage }) {
  const form = new FormData();
  if (name) form.append("name", name);
  if (phone) form.append("phone", phone);
  if (profileImage) form.append("profileImage", profileImage);
  return client.put("/customer/profile", form).then(unwrap);
}

export const changePassword = (currentPassword, newPassword) => client.patch("/customer/profile/password", { currentPassword, newPassword }).then(unwrap);

import bcrypt from "bcryptjs";

const hasPassword = async (plainPassword: string) => {
  try {
    return await bcrypt.hash(plainPassword, 10);
  } catch (error) {
    throw new Error("Something went wrong");
  }
};

const validatePassword = async () => {};

export const passwordHelpers = { hasPassword, validatePassword };

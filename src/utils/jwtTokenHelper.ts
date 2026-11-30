import config from "../config";
import type { IJwtTokenPayload } from "../modules/auth/auth.interface";
import jwt from "jsonwebtoken";
const generateAccessToken = (payload: IJwtTokenPayload) => {
  try {
    const accessToken = jwt.sign(payload, config.jwt_secret, {
      expiresIn: "10d",
    });

    return accessToken;
  } catch (error) {
    throw new Error("Something went wrong");
  }
};

export const jwtTokneHelper = { generateAccessToken };

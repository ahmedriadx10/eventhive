import pool from "../../db";
import { AppError } from "../../utils/AppError";
import  { jwtTokneHelper } from "../../utils/jwtTokenHelper";
import { passwordHelpers } from "../../utils/passwordHelpers";
import type { ILoginUser, IUser } from "./auth.interface";

const insertUserIntoDB = async (payload: IUser) => {
  if (!payload) {
    throw new AppError("All required fields must be provided", 400);
  }
  const { name, email, password, role } = payload;
  if (!name || !email || !password) {
    throw new AppError("All required fields must be provided", 400);
  }

  if (role) {
    if (role !== "attendee" && role !== "organizer") {
      throw new AppError("Role must be attendee or organizer", 400);
    }
  }

  const hashPassword = await passwordHelpers.hasPassword(password);

  const userExist = await pool.query(
    `
  SELECT * FROM users
WHERE email=$1
  `,
    [email],
  );

  if (userExist.rowCount) {
    throw new AppError("Email already registered", 409);
  }

  const {
    rows: [{ password: userPassword, ...user }],
  } = await pool.query(
    `
  INSERT INTO users(
  name,email,password,role
  )
  VALUES($1,$2,$3,COALESCE($4,'attendee')) RETURNING *
  `,
    [name, email, hashPassword, role],
  );

  return user;
};

const retriveUserFromDB = async (payload: ILoginUser) => {
  if (!payload) {
    throw new AppError("All required fields must be provided", 400);
  }
  const { email, password } = payload;

  if (!email || !password) {
    throw new AppError("All required fields must be provided", 400);
  }

  const {
    rows: [userData],
  } = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);

  if (!userData) {
    throw new AppError("Invalid email or password ", 401);
  }
  const { password: hasedPassword, created_at, updated_at, ...user } = userData;

  const validPassword = await passwordHelpers.validatePassword(
    password,
    hasedPassword,
  );

  if (!validPassword) {
    throw new AppError("Invalid email or password ", 401);
  }


  const token=jwtTokneHelper.generateAccessToken({id:user.id,role:user.role})

  return { token, user };
};

export const authService = { insertUserIntoDB, retriveUserFromDB };

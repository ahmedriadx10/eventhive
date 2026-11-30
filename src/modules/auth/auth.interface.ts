export interface IUser {
  name: string;
  email: string;
  password: string;
  role: string;
}

export interface ILoginUser {
  email: string;
  password: string;
}

export interface IJwtTokenPayload {
  id: number;
  role: string;
}

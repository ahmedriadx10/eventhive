import type { Request, Response } from "express";
import { authService } from "./auth.service";

const registerUser = async(req: Request, res: Response) => {


try {
  
  const payload=await authService.insertUserIntoDB(req.body)


  res.status(201).json({success:true,message:"User registered successfully",data:payload})


} catch (error:any) {
  
res.status(error.statusCode || 500).json({success:false,message:error.message || 'Internal server error'})


}





};

const loginUser = (req: Request, res: Response) => {};

export const authController = { registerUser, loginUser };

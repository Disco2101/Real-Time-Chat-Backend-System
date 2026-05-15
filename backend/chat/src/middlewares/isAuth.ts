import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

interface IUser extends Document {
    _id: string;
    email: string;
    name: string;
}

export interface AuthenticatedRequest extends Request {
    user?: IUser | null;
}

export const isAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({ message: "Unauthorized: No token provided" });
            return;
        }

        const token = authHeader.split(" ")[1] as string;

        console.log("Token received in isAuth middleware:", token)

        const decodedValue = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload

        console.log("Decoded JWT payload in isAuth middleware:", decodedValue)

        if( !decodedValue || !decodedValue.user) {
            res.status(401).json({ message: "Invalid Token" });
            return;
        }

        req.user = decodedValue.user;
        next();
    } catch (error) {
        res.status(401).json({ message: "Invalid Token" });
    }

}

export default isAuth; 
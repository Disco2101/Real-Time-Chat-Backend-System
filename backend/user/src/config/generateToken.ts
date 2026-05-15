import jwt from "jsonwebtoken";

console.log("JWT_SECRET in generateToken.ts:", process.env.JWT_SECRET) // Add this line to check if JWT_SECRET is loaded correctly

export const generateToken = (user:any) => {
    const JWT_SECRET = process.env.JWT_SECRET as string
    console.log("JWT_SECRET in generateToken.ts:", JWT_SECRET)
    console.log("User data being signed in generateToken.ts:", user) // Add this line to check the user data being signed
    return jwt.sign(user, JWT_SECRET, { expiresIn: "15d"})
}
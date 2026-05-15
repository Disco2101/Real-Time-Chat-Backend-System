import { generateToken } from "../config/generateToken.js";
import { publishToQueue } from "../config/rabbitmq.js";
import tryCatch from "../config/tryCatch.js";
import { redisClient } from "../index.js";
import type { AuthenticatedRequest } from "../middleware/isAuth.js";
import { User } from "../model/User.js";

export const loginUser = tryCatch(async (req, res) => {
    console.log("Inside loginUser")
    const { email } = req.body;

    const rateLimitKey = `otpRateLimit:${email}`

    const rateLimit = await redisClient.get(rateLimitKey)

    if(rateLimit){
        res.status(429).json({
            message: "Too many requests. Please try again later."
        })
        return
    }

    console.log("Math.random() =>", Math.random())
    console.log("Math.random()*900000 =>", Math.random()*900000)
    const otp = Math.floor(100000 + Math.random()*900000).toString();

    const otpKey = `otp:${email}`;
    await redisClient.set(otpKey, otp, {
        EX: 300
    })

    await redisClient.set(rateLimitKey, "1", {
        EX: 60
    })

    const message = {
        to: email,
        subject: "Your OTP Code",
        body: `Your OTP code is: ${otp}. It is valid for 5 minutes.`
    }

    await publishToQueue("send-otp", message)
    res.status(200).json({ message: "OTP sent successfully." })
})

export const verifyUser = tryCatch(async (req, res) => {
    const { email, otp:recievedOtp } = req.body;

    if(!email || !recievedOtp) {
        res.status(400).json({
            message: "Email and OTP are required."
        })
        return;
    }

    const otpKey = `otp:${email}`;
    const storedOtp = await redisClient.get(otpKey)
    console.log('Stored OTP:', storedOtp, 'Received OTP:', recievedOtp)
    if(!storedOtp || storedOtp !== recievedOtp) {
        res.status(400).json({
            message: "Invalid or expired OTP."
        })
        return;
    }

    await redisClient.del(otpKey)

    let user = await User.findOne({ email })

    if(!user) {
        console.log("Creating new user with email:", email)
        const name = email.slice(0, email.indexOf("@"))
        user = await User.create({ name, email })
        await user.save()
    }
    console.log("User found or created:", user)
    const token = generateToken({ user })
    console.log("Generated JWT token:", token)
    res.status(200).json({ 
        message: "OTP verified successfully.", 
        user,
        token 
    })

})


export const getUserProfile = tryCatch( async (req: AuthenticatedRequest, res) => {
    const user = req.user;
    res.status(200).json({
        user
    })
})

export const updateName = tryCatch( async (req: AuthenticatedRequest, res) => {
    const getUserId = req.user?._id
    const user = await User.findById(getUserId)

    if(!user) {
        res.status(404).json({
            message: "User not found"
        })
        return;
    }

    user.name = req.body.name;

    await user.save()

    const token = generateToken({ user })

    res.status(200).json({
        message: "Name updated successfully",
        user,
        token
    })

})

export const getAllUsers = tryCatch(async (req,res) => {
    const users = await User.find()
    res.status(200).json({
        users
    })
})


export const getUserById = tryCatch(async (req,res) => {
    const userId = req.params.id
    const user = await User.findById(userId)
    if(!user) {
        res.status(404).json({
            message: "User not found"
        })
        return;
    }
    res.status(200).json({
        user
    })
})
import type { Response } from "express"
import tryCatch from "../configs/tryCatch.js"
import type { AuthenticatedRequest } from "../middlewares/isAuth.js"
import { Chat } from "../models/chat.js";
import { Messages } from "../models/messages.js";
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

export const createNewChat = tryCatch(
    async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?._id;
        const { recipientId } = req.body;

        if (!recipientId) {
            return res.status(400).json({ message: "Recipient ID is required" });
        }

        console.log("Creating chat between:", userId, "and", recipientId);
        const existingChat = await Chat.findOne({
            users: { $all: [userId, recipientId], $size: 2},
        })

        console.log("Existing chat found:", existingChat?._id);

        if(existingChat) {
            return res.status(200).json({ message: "Chat already exists", chatId: existingChat._id });
        }

        const newChat = await Chat.create({
            users: [userId, recipientId]
        });

        console.log("New chat created:", newChat._id);
        res.status(201).json({ message: "New Chat Created", chatId: newChat._id });
    }
);


export const getAllChats = tryCatch( async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?._id;
    if(!userId) {
        return res.status(400).json({ message: "User ID is required" });
    }

    const chats = await Chat.find({ users: userId}).sort({updatedAt: -1})

    const chatWithUserData = await Promise.all(chats.map(async (chat) => {
        const otherUserId = chat.users.find((id) => id !== userId);

        const unseenCount = await Messages.countDocuments({ chatId: chat._id, seen: false, sender: { $ne: userId } });

        try {
            const {data} = await axios.get(`${process.env.USER_SERVICE_URL}/api/v1/get-user-by-id/${otherUserId}`)
            
            return {
                user: data,
                chat: {
                    ...chat.toObject(),
                    unseenCount,
                    latestMessage: chat.latestMessage || null
                }
            }
        }
        catch (error) {
            console.log(error);
            return {
                user: {_id: otherUserId, name: "Unknown User"},
                chat: {
                    ...chat.toObject(),
                    unseenCount,
                    latestMessage: chat.latestMessage || null
                }
            }
        }
    }))

    res.json({
        chats: chatWithUserData
    })
})


export const sendMessage = tryCatch( async (req: AuthenticatedRequest, res: Response) => {
    const senderId = req.user?._id;
    const {chatId, text} = req.body;
    const imageFile = req.file;


    if(!senderId) {
        return res.status(400).json({ message: "Sender ID is required" });
    }

    if(!chatId) {
        return res.status(400).json({ message: "Chat ID is required" });
    }

    if(!text && !imageFile) {
        return res.status(400).json({ message: "Message text or image is required" });
    }

    const chat = await Chat.findById(chatId);

    if(!chat){
        return res.status(404).json({ message: "Chat not found" });
    }

    const isUserInChat = chat.users.some((userId) => userId.toString() === senderId.toString());

    if(!isUserInChat) {
        return res.status(403).json({ message: "You are not a participant of this chat" });
    }

    const recipientId = chat.users.find((id) => id.toString() !== senderId.toString());

    if(!recipientId) {
        return res.status(400).json({ message: "Recipient ID is required" });
    }

    //socket setup

    let messageData: any = {
        chatId: chat._id,
        sender: senderId,
        seen: false,
        seenAt: undefined
    }

    if(imageFile) {
        messageData.image = {
            url: imageFile.path,
            publicId: imageFile.filename
        }
        messageData.messageType = "image";
        messageData.text = text || "";
    }
    else {
        messageData.text = text;
        messageData.messageType = "text";
    }
   

    const message = new Messages(messageData);
    await message.save();

    const latestMessageData = imageFile? "📷 Image" : text

    await Chat.findByIdAndUpdate(
        {
        _id: chatId
        }, 
        {
            latestMessage: {
                text: latestMessageData,
                sender: senderId
            },
            updatedAt: new Date()
       },
       {new: true}
    )
    
    
    //emit socket event to recipient

    res.status(201).json({ message: "Message sent successfully", senderId, recipientId, chatId });
})

export const getMessagesByChatId = tryCatch( async (req: AuthenticatedRequest, res: Response) => {
       
       const userId = req.user?._id;
       const { chatId } = req.params;

        if(!userId) {
           return res.status(400).json({ message: "User ID is required" });    
        }

        if(!chatId) {
            return res.status(400).json({ message: "Chat ID is required" });
        }

        const chat = await Chat.findById(chatId);

        if(!chat){
            return res.status(404).json({ message: "Chat not found" });
        }

        const isUserInChat = chat.users.some((id) => id.toString() === userId.toString());

        if(!isUserInChat) {
            return res.status(403).json({ message: "You are not a participant of this chat" });
        }

        const messageToMarkSeen = await Messages.find({ chatId, seen: false, sender: { $ne: userId } });
        await Messages.updateMany({ chatId, seen: false, sender: { $ne: userId } }, { seen: true, seenAt: new Date() });
        
        const messages = await Messages.find({ chatId }).sort({ createdAt: 1 });

        const recipientId = chat.users.find((id) => id.toString() !== userId.toString());


        if(!recipientId) {
            return res.status(400).json({ message: "No Other User to chat with" });
        }


        try {
            
            const {data} = await axios.get(`${process.env.USER_SERVICE_URL}/api/v1/get-user-by-id/${recipientId}`)
            
            res.json({
                messages,
                recipient: data
            })
        }
        catch (error) {
            console.log(error);
            res.json({
                messages,
                recipient: {_id: recipientId, name: "Unknown User"}
            })
        }

})
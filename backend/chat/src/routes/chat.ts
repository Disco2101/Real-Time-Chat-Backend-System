import express from 'express';
import { createNewChat, getAllChats, getMessagesByChatId, sendMessage } from '../controllers/chat.js';
import isAuth from '../middlewares/isAuth.js';
import { upload } from '../middlewares/multer.js';

const router = express.Router();

console.log("Till Route file")
router.post('/chat', isAuth, createNewChat);
router.get('/all-chats', isAuth, getAllChats);
router.post('/send-message', isAuth, upload.single('image'), sendMessage)
router.get('/get-messages-by-chatId/:chatId', isAuth, getMessagesByChatId)

export default router;
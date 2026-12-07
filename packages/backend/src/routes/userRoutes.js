import express from 'express';
const router = express.Router();
import * as userController from '../controllers/userController.js';
import {auth} from '../middleware/auth.js';

router.post('/register', userController.registerUser);
router.post('/login', userController.loginUser);

router.get('/users', auth, userController.getAllUsers);
router.get('/similar-usernames', auth, userController.findSimilarUsernames);

export { router };

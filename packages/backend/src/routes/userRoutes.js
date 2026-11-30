const express = import('express');
const router = express.Router();
const userController = import('../controllers/userController');
const auth = import('../middleware/auth');

router.post('/register', userController.registerUser);
router.post('/login', userController.loginUser);

router.get('/users', auth, userController.getAllUsers);
router.get('/similar-usernames', auth, userController.findSimilarUsernames);

export { router };

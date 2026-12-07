const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { jwtSecret } = require('../config');
const database_ = require('../db/database');
const logger = require('../logger');

const isSupportedPassword = (password) =>
  typeof password === 'string' && password.trim() !== '' && Buffer.byteLength(password, 'utf8') <= 72;

exports.registerUser = (request, res) => {
  const { firstname, lastname, password, username } = request.body ?? {};
  if (!isSupportedPassword(password) || password.length < 8) {
    return res.status(400).json({ error: 'Use a password of at least 8 characters and at most 72 bytes' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);

  const database = database_.getDb();

  database.run(
    `INSERT INTO users (username, password, firstname, lastname) VALUES (?, ?, ?, ?)`,
    [username, hashedPassword, firstname, lastname],
    function (error) {
      if (error) {
        logger.error('users.query_error', { code: error.code });
        return res.status(500).json({ error: 'Error creating user' });
      }

      // eslint-disable-next-line unicorn/no-this-outside-of-class -- SQLite provides statement metadata via this.
      const token = jwt.sign({ id: this.lastID }, jwtSecret, {
        expiresIn: 86_400
      });

      res.status(201).json({ auth: true, token });
    }
  );
};

exports.loginUser = (request, res) => {
  const { password, username } = request.body ?? {};
  if (!isSupportedPassword(password)) {
    return res.status(400).json({ error: 'Password is required and must be at most 72 bytes' });
  }

  const database = database_.getDb();

  database.get(`SELECT * FROM users WHERE username = ?`, [username], (error, user) => {
    if (error) return res.status(500).json({ error: 'Error on the server.' });
    if (!user) return res.status(404).json({ error: 'No user found.' });

    const passwordIsValid = bcrypt.compareSync(password, user.password);
    // eslint-disable-next-line unicorn/no-null -- Null is part of the JSON response.
    if (!passwordIsValid) return res.status(401).json({ auth: false, token: null });

    const token = jwt.sign({ id: user.id }, jwtSecret, {
      expiresIn: 86_400
    });

    res.status(200).json({
      auth: true,
      token,
      user: {
        firstname: user.firstname,
        id: user.id,
        lastname: user.lastname,
        username: user.username
      }
    });
  });
};

exports.getAllUsers = (request, res) => {
  const database = database_.getDb();

  database.all(`SELECT id, username, firstname, lastname, created_at FROM users`, [], (error, users) => {
    if (error) {
      logger.error('users.query_error', { code: error.code });
      return res.status(500).json({ error: 'Error getting users' });
    }
    res.json(users);
  });
};

exports.findSimilarUsernames = (request, res) => {
  const database = database_.getDb();

  database.all('SELECT username FROM users', [], (error, users) => {
    if (error) return res.status(500).json({ error: error.message });

    const similar = [];

    for (let index = 0; index < users.length; index++) {
      for (let index_ = index + 1; index_ < users.length; index_++) {
        const username1 = users[index].username.toLowerCase();
        const username2 = users[index_].username.toLowerCase();

        const matrix = [];
        for (let x = 0; x <= username1.length; x++) {
          matrix[x] = [x];
        }
        for (let y = 0; y <= username2.length; y++) {
          matrix[0][y] = y;
        }

        for (let x = 1; x <= username1.length; x++) {
          for (let y = 1; y <= username2.length; y++) {
            matrix[x][y] =
              username1.charAt(x - 1) === username2.charAt(y - 1)
                ? matrix[x - 1][y - 1]
                : Math.min(matrix[x - 1][y - 1] + 1, matrix[x][y - 1] + 1, matrix[x - 1][y] + 1);
          }
        }

        const distance = matrix[username1.length][username2.length];
        if (distance <= 2) {
          similar.push({ distance, user1: users[index].username, user2: users[index_].username });
        }
      }
    }

    res.json({ similar, totalComparisons: (users.length * (users.length - 1)) / 2 });
  });
};

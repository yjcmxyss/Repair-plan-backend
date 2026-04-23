const PORT = process.env.PORT || 3001; 

const db = mysql.createPool({
    host: process.env.MYSQLHOST,     
    user: process.env.MYSQLUSER,     
    password: process.env.MYSQLPASSWORD, 
    database: process.env.MYSQLDATABASE, 
    port: process.env.MYSQLPORT || 3306,
});

const db = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'xfjh',
    password: process.env.DB_PASSWORD || 'xfjh123',
    database: process.env.DB_NAME || 'user_eco',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10
});
// 登录
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE username=? AND password=?', [username, password]);
    if (rows.length === 0) return res.json({ code: 1, msg: '账号或密码错误' });
    res.json({ code: 0, data: rows[0] });
});

// 注册
app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    const [exist] = await db.query('SELECT * FROM users WHERE username=?', [username]);
    if (exist.length > 0) return res.json({ code: 1, msg: '用户名已存在' });
    await db.query('INSERT INTO users (username,password,name) VALUES (?,?,?)', [username, password, username]);
    res.json({ code: 0, msg: '注册成功' });
});

// 获取所有用户
app.get('/api/users', async (req, res) => {
    const [rows] = await db.query('SELECT * FROM users');
    res.json({ code: 0, data: rows });
});

// 封禁用户
app.post('/api/ban-user', async (req, res) => {
    const { id, status } = req.body;
    await db.query('UPDATE users SET status=? WHERE id=?', [status, id]);
    res.json({ code: 0 });
});

// 更新资料
app.post('/api/update-profile', async (req, res) => {
    const { id, name, signature, gender, password, avatar } = req.body;
    await db.query(
        'UPDATE users SET name=?, signature=?, gender=?, password=?, avatar=? WHERE id=?',
        [name, signature, gender, password, avatar, id]
    );
    res.json({ code: 0 });
});

// ==================== 帖子相关（持久化）====================
// 初始化帖子表
(async () => {
    await db.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255),
      content TEXT,
      author VARCHAR(50),
      status ENUM('pending','approved','rejected') DEFAULT 'pending',
      likes INT DEFAULT 0,
      comments JSON
    )
  `);
    // 初始化默认帖子
    const [exists] = await db.query('SELECT * FROM posts');
    if (exists.length === 0) {
        await db.query(`
      INSERT INTO posts (title,content,author,status,comments) VALUES 
      ('垃圾分类小知识','垃圾分类可以有效保护环境','user','pending','[]'),
      ('植树活动招募','周末一起去郊外植树','user','approved','[]'),
      ('环保倡议','减少使用一次性塑料制品','test','pending','[]')
    `);
    }
})();

// 获取所有帖子
app.get('/api/posts', async (req, res) => {
    const [rows] = await db.query('SELECT * FROM posts');
    res.json({ code: 0, data: rows });
});

// 审核帖子
app.post('/api/audit-post', async (req, res) => {
    const { id, status } = req.body;
    await db.query('UPDATE posts SET status=? WHERE id=?', [status, id]);
    res.json({ code: 0 });
});

// 点赞
app.post('/api/like-post', async (req, res) => {
    const { postId } = req.body;
    await db.query('UPDATE posts SET likes = likes + 1 WHERE id=?', [postId]);
    res.json({ code: 0 });
});

// 评论
app.post('/api/add-comment', async (req, res) => {
    const { postId, username, content } = req.body;
    const [post] = await db.query('SELECT comments FROM posts WHERE id=?', [postId]);
    const comments = JSON.parse(post[0].comments || '[]');
    comments.push({ user: username, content });
    await db.query('UPDATE posts SET comments=? WHERE id=?', [JSON.stringify(comments), postId]);
    res.json({ code: 0 });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`服务已启动，端口：${PORT}`);
});
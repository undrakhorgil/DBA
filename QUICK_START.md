# 🚀 Quick Start Guide

## ✅ Your Application is Running!

The development server is **running** at:

### **👉 http://localhost:3000**

---

## 📍 Available Pages

### Public Pages
- **Home**: http://localhost:3000
- **Problems List**: http://localhost:3000/problems
- **Login**: http://localhost:3000/login
- **Register**: http://localhost:3000/register
- **Leaderboard**: http://localhost:3000/leaderboard

### Admin Pages (Login Required)
- **Problem Management**: http://localhost:3000/admin/problems
- **Create Problem**: http://localhost:3000/admin/problems/create
- **Edit Problem**: http://localhost:3000/admin/problems/[id]/edit

---

## 🎯 Quick Test Flow

1. **Visit Home Page**
   - Open http://localhost:3000
   - See the landing page with features

2. **Register an Account**
   - Click "Sign Up"
   - Create your account
   - You'll be redirected to problems page

3. **Access Admin Panel**
   - After login, click "Admin" in navbar
   - View all problems
   - Click "Create Problem" to add new problems

4. **Create a Problem**
   - Fill in the form:
     - Title, Slug, Description
     - Difficulty, Category
     - Performance Threshold
     - Schema Setup (SQL)
     - Hints, Solution Explanation
   - Click "Create Problem"

5. **View Problems**
   - Go to /problems
   - Click any problem to solve it
   - Use the SQL editor to write queries

---

## ⚠️ Note About Database

**For full functionality**, you need Oracle Database:

1. **Start Oracle** (if using Docker):
   ```bash
   docker-compose up -d
   ```

2. **Run Migrations**:
   ```bash
   npm run db:migrate
   ```

3. **Seed Sample Problems**:
   ```bash
   npm run db:seed
   ```

**Without database:**
- UI will work and look great
- API calls will fail (expected)
- You can still explore the interface

---

## 🛑 Stop the Server

Press `Ctrl+C` in the terminal, or:

```bash
lsof -ti:3000 | xargs kill
```

---

## 🐛 Troubleshooting

**404 Errors?**
- Wait a few seconds for Next.js to compile
- Refresh the page
- Check terminal for compilation errors

**Port Already in Use?**
```bash
# Kill existing process
lsof -ti:3000 | xargs kill

# Restart
npm run dev
```

**Database Connection Issues?**
- Ensure Oracle is running
- Check connection string in `.env.local`
- Verify credentials

---

Enjoy exploring your SQL Practice Platform! 🎉

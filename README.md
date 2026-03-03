# SQL Performance Practice Platform

A LeetCode-style platform for DBAs and data engineers to practice SQL performance tuning, query optimization, and database design using **Oracle Database**.

![Problems screen](assets/problems-screen.png)

## Features

- 🎯 **Performance Challenges**: Solve real-world SQL optimization problems
- ⚡ **Real-time Metrics**: Get execution time, query plans, and performance scores
- 📊 **Leaderboard**: Compete with other engineers and track your progress
- 🎓 **Multiple Categories**: Practice indexing, query optimization, schema design, and more
- 💻 **Code Editor**: Built-in SQL editor with syntax highlighting (Monaco Editor)
- 📈 **Query Analysis**: View EXPLAIN PLAN output for your queries
- 🗄️ **Oracle Database**: Practice with Oracle-specific features and optimizations

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Node.js
- **Database**: Oracle Database 21c Express Edition
- **Editor**: Monaco Editor (VS Code editor)
- **Authentication**: JWT-based auth

## Prerequisites

- Node.js 18+ 
- Oracle Database 21c+ (or Docker for Oracle XE)
- npm or yarn

## Setup Instructions

### Option 1: Using Docker with Oracle Enterprise Edition (Recommended)

**Note**: This setup uses your locally downloaded Oracle Enterprise Edition image. No download/pull is required.

1. **Verify your Oracle image** (optional):
   ```bash
   npm run docker:check-image
   ```
   This will show what Oracle images you have locally. If your image has a different name/tag, update the `image:` line in `docker-compose.yml`.

2. **Start Docker services**:
   ```bash
   npm run docker:setup
   ```
   Or manually:
   ```bash
   docker-compose up -d
   ```

   Wait for Oracle Enterprise Edition to fully start (may take 2-3 minutes for first startup).

3. **Run migrations** (in a new terminal):
   ```bash
   docker-compose exec app npm run db:migrate
   ```

4. **Seed sample problems**:
   ```bash
   docker-compose exec app npm run db:seed
   ```

5. **Access the application**:
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Option 2: Local Development with Existing Oracle Database

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Install Oracle Instant Client** (required for oracledb):
   - Download from [Oracle Instant Client Downloads](https://www.oracle.com/database/technologies/instant-client/downloads.html)
   - Extract to a directory (e.g., `/opt/oracle/instantclient`)
   - Set `LD_LIBRARY_PATH` environment variable

3. **Configure Environment Variables**:

   Create a `.env.local` file in the root directory:

   ```env
   ORACLE_USER=system
   ORACLE_PASSWORD=your_password
   ORACLE_CONNECTION_STRING=localhost:1521/ORCLPDB1
   JWT_SECRET=your-secret-key-change-in-production
   ```

4. **Run Database Migrations**:
   ```bash
   npm run db:migrate
   ```

5. **Seed Sample Problems**:
   ```bash
   npm run db:seed
   ```

6. **Start Development Server**:
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
PT/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   │   ├── auth/          # Authentication endpoints
│   │   ├── problems/      # Problem endpoints
│   │   ├── submit/        # Submission endpoint
│   │   └── leaderboard/   # Leaderboard endpoint
│   ├── problems/          # Problem pages
│   ├── login/             # Login page
│   ├── register/          # Registration page
│   └── leaderboard/       # Leaderboard page
├── components/             # React components
├── lib/                    # Utility libraries
│   ├── db.ts              # Oracle database connection
│   ├── sql-executor.ts    # SQL execution engine
│   └── auth.ts            # Authentication utilities
├── scripts/                # Database scripts
│   ├── schema.sql         # Oracle database schema
│   ├── migrate.ts         # Migration script
│   └── seed.ts            # Seed script
└── package.json
```

## Usage

1. **Register/Login**: Create an account or login
2. **Browse Problems**: View available problems filtered by difficulty and category
3. **Solve Problems**: Write SQL queries in the code editor (Oracle SQL syntax)
4. **Submit Solutions**: Get instant feedback on execution time and performance
5. **View Results**: See query plans, execution metrics, and performance scores
6. **Track Progress**: Check the leaderboard to see your ranking

## Problem Categories

- **Query Optimization**: Optimize slow-running queries
- **Indexing**: Design efficient indexes for specific query patterns
- **Schema Design**: Design optimal database schemas
- **Performance Tuning**: Improve overall database performance

## Oracle-Specific Features

- Uses Oracle's EXPLAIN PLAN for query analysis
- Supports Oracle-specific SQL syntax and functions
- Leverages Oracle's performance features (hints, statistics, etc.)
- Compatible with Oracle Database 21c Express Edition

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Problems
- `GET /api/problems` - List all problems (with optional filters)
- `GET /api/problems?id={id}` - Get specific problem

### Submissions
- `POST /api/submit` - Submit SQL solution

### Leaderboard
- `GET /api/leaderboard` - Get leaderboard rankings

## Database Schema

- **users**: User accounts
- **problems**: Practice problems
- **submissions**: User submissions with performance metrics
- **user_stats**: User statistics and progress
- **leaderboard**: View of top performers

## Oracle SQL Syntax Notes

- Uses `:1`, `:2` for parameter binding (converted from `$1`, `$2` automatically)
- Uses `MERGE` instead of `ON CONFLICT`
- Uses `FETCH FIRST N ROWS ONLY` instead of `LIMIT`
- Uses `TRUNC(date, 'MM')` instead of `DATE_TRUNC`
- Column names are returned in uppercase by default

## Oracle Enterprise Edition

This platform is configured to use Oracle Database Enterprise Edition, which provides:
- Advanced performance optimization features
- Partitioning capabilities
- Advanced compression
- Enterprise-grade security
- And more enterprise features

**Note**: Enterprise Edition requires an Oracle Container Registry account. See `.docker/login-instructions.md` for setup details.

## Development

### Adding New Problems

You can add problems directly to the database or modify `scripts/seed.ts`:

```sql
INSERT INTO problems (title, slug, description, difficulty, category, schema_setup, performance_threshold_ms)
VALUES (...);
```

### Customizing Performance Metrics

The performance scoring system calculates scores based on:
- Execution time vs. threshold
- Query correctness
- Query plan efficiency

Modify `lib/sql-executor.ts` to adjust scoring algorithms.

## Security Notes

- Change `JWT_SECRET` in production
- Use environment variables for sensitive data
- Implement rate limiting for submissions
- Add input validation and sanitization
- Use bind variables (already implemented)

## Troubleshooting

### Oracle Connection Issues

- Ensure Oracle Database is running and accessible
- Check `ORACLE_CONNECTION_STRING` format: `host:port/service_name`
- Verify user credentials and permissions
- Check if Oracle Instant Client is properly installed

### Query Execution Errors

- Ensure SQL syntax is Oracle-compatible
- Check for proper use of bind variables
- Verify table/column names exist
- Review Oracle error messages for specific issues

## Future Enhancements

- [ ] Support for multiple database engines (PostgreSQL, MySQL, SQL Server)
- [ ] Advanced query plan visualization
- [ ] Problem difficulty ratings based on solve rates
- [ ] Discussion forums for each problem
- [ ] More Oracle-specific features (partitioning, materialized views, etc.)
- [ ] Custom problem creation interface
- [ ] User profiles with detailed statistics
- [ ] Problem collections and learning paths

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

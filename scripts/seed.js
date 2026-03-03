// JavaScript version for Node.js execution
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/sqlpractice',
});

const sampleProblems = [
  {
    title: 'Optimize Slow Query on Large Table',
    slug: 'optimize-slow-query-large-table',
    description: `You have a table 'orders' with millions of rows. The following query is running very slowly:

SELECT customer_id, SUM(amount) as total_amount
FROM orders
WHERE order_date >= '2024-01-01' AND status = 'completed'
GROUP BY customer_id
ORDER BY total_amount DESC
LIMIT 100;

Your task is to optimize this query to run under 500ms. Consider:
- Adding appropriate indexes
- Rewriting the query if needed
- Using efficient aggregation strategies

The schema includes:
- orders table with columns: id, customer_id, order_date, amount, status
- Millions of rows with data from 2020-2024`,
    difficulty: 'medium',
    category: 'query-optimization',
    schema_setup: `-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    order_date DATE NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL
);

-- Insert sample data (simplified for demo)
INSERT INTO orders (customer_id, order_date, amount, status)
SELECT 
    (random() * 10000)::INTEGER as customer_id,
    '2020-01-01'::DATE + (random() * 1460)::INTEGER as order_date,
    (random() * 1000 + 10)::DECIMAL(10, 2) as amount,
    CASE WHEN random() > 0.3 THEN 'completed' ELSE 'pending' END as status
FROM generate_series(1, 100000);

-- Note: In production, this would have millions of rows`,
    performance_threshold_ms: 500,
    hints: [
      'Consider creating a composite index on (status, order_date)',
      'You might want to add an index on customer_id for the GROUP BY',
      'Think about whether you need all columns or can optimize the SELECT',
    ],
    solution_explanation: `The optimal solution involves creating a composite index:
CREATE INDEX idx_orders_status_date ON orders(status, order_date) WHERE status = 'completed';
CREATE INDEX idx_orders_customer ON orders(customer_id);

This allows PostgreSQL to efficiently filter by status and date, then group by customer_id.`,
  },
  {
    title: 'Design Efficient Index for Range Queries',
    slug: 'design-index-range-queries',
    description: `Design an index strategy for a 'products' table that needs to support:
1. Range queries on price: WHERE price BETWEEN 100 AND 500
2. Filtering by category: WHERE category = 'electronics'
3. Sorting by created_at: ORDER BY created_at DESC

Write SQL to create the optimal index(es) that will make these queries fast.`,
    difficulty: 'easy',
    category: 'indexing',
    schema_setup: `CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO products (name, category, price, created_at)
SELECT 
    'Product ' || i as name,
    CASE (i % 5) 
        WHEN 0 THEN 'electronics'
        WHEN 1 THEN 'clothing'
        WHEN 2 THEN 'books'
        WHEN 3 THEN 'home'
        ELSE 'sports'
    END as category,
    (random() * 1000 + 10)::DECIMAL(10, 2) as price,
    CURRENT_TIMESTAMP - (random() * 365)::INTEGER * INTERVAL '1 day' as created_at
FROM generate_series(1, 50000) i;`,
    performance_threshold_ms: 100,
    hints: [
      'Consider a composite index that covers multiple columns',
      'Think about the order of columns in the index',
      'B-tree indexes work well for range queries',
    ],
    solution_explanation: `Create a composite index:
CREATE INDEX idx_products_category_price ON products(category, price);
CREATE INDEX idx_products_created_at ON products(created_at DESC);

The first index optimizes category filtering and price range queries. The second optimizes sorting by created_at.`,
  },
  {
    title: 'Optimize JOIN Performance',
    slug: 'optimize-join-performance',
    description: `You have two tables: 'users' and 'orders'. The following query is slow:

SELECT u.id, u.name, COUNT(o.id) as order_count, SUM(o.amount) as total_spent
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE u.created_at >= '2023-01-01'
GROUP BY u.id, u.name
HAVING COUNT(o.id) > 5;

Optimize this query to run under 300ms. Consider:
- Index strategies
- Query rewriting
- Join order optimization`,
    difficulty: 'hard',
    category: 'performance',
    schema_setup: `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    amount DECIMAL(10, 2) NOT NULL,
    order_date DATE NOT NULL
);

-- Insert sample data
INSERT INTO users (name, email, created_at)
SELECT 
    'User ' || i as name,
    'user' || i || '@example.com' as email,
    '2020-01-01'::DATE + (random() * 1460)::INTEGER as created_at
FROM generate_series(1, 50000) i;

INSERT INTO orders (user_id, amount, order_date)
SELECT 
    (random() * 50000)::INTEGER + 1 as user_id,
    (random() * 500 + 10)::DECIMAL(10, 2) as amount,
    '2023-01-01'::DATE + (random() * 365)::INTEGER as order_date
FROM generate_series(1, 200000);`,
    performance_threshold_ms: 300,
    hints: [
      'Create indexes on foreign keys and filter columns',
      'Consider using INNER JOIN if LEFT JOIN is not necessary',
      'Pre-filter users before joining',
      'Index on user_id in orders table is crucial',
    ],
    solution_explanation: `Optimal solution:
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_orders_user_id ON orders(user_id);

Then rewrite query to filter users first:
SELECT u.id, u.name, COUNT(o.id) as order_count, SUM(o.amount) as total_spent
FROM (SELECT id, name FROM users WHERE created_at >= '2023-01-01') u
LEFT JOIN orders o ON u.id = o.user_id
GROUP BY u.id, u.name
HAVING COUNT(o.id) > 5;`,
  },
  {
    title: 'Optimize Aggregation Query',
    slug: 'optimize-aggregation-query',
    description: `Optimize this aggregation query that calculates monthly sales:

SELECT 
    DATE_TRUNC('month', order_date) as month,
    category,
    COUNT(*) as order_count,
    SUM(amount) as total_revenue
FROM orders
WHERE order_date >= '2023-01-01'
GROUP BY DATE_TRUNC('month', order_date), category
ORDER BY month DESC, total_revenue DESC;

The query should execute in under 200ms.`,
    difficulty: 'medium',
    category: 'query-optimization',
    schema_setup: `CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_date DATE NOT NULL,
    category VARCHAR(100) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL
);

-- Insert sample data
INSERT INTO orders (order_date, category, amount)
SELECT 
    '2022-01-01'::DATE + (random() * 730)::INTEGER as order_date,
    CASE (random() * 5)::INTEGER
        WHEN 0 THEN 'electronics'
        WHEN 1 THEN 'clothing'
        WHEN 2 THEN 'food'
        WHEN 3 THEN 'books'
        ELSE 'other'
    END as category,
    (random() * 1000 + 10)::DECIMAL(10, 2) as amount
FROM generate_series(1, 100000);`,
    performance_threshold_ms: 200,
    hints: [
      'Create an index on order_date',
      'Consider creating a partial index for recent dates',
      'DATE_TRUNC can be expensive - consider pre-computing or indexing',
    ],
    solution_explanation: `Create an index on order_date:
CREATE INDEX idx_orders_date_category ON orders(order_date, category);

This allows efficient filtering and grouping. For even better performance, you could create a partial index:
CREATE INDEX idx_orders_recent_date_category ON orders(order_date, category) WHERE order_date >= '2023-01-01';`,
  },
];

async function seed() {
  try {
    console.log('Seeding database...');

    // Insert sample problems
    for (const problem of sampleProblems) {
      await pool.query(
        `INSERT INTO problems 
         (title, slug, description, difficulty, category, schema_setup, performance_threshold_ms, hints, solution_explanation)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (slug) DO NOTHING`,
        [
          problem.title,
          problem.slug,
          problem.description,
          problem.difficulty,
          problem.category,
          problem.schema_setup,
          problem.performance_threshold_ms,
          problem.hints,
          problem.solution_explanation,
        ]
      );
    }

    console.log(`Seeded ${sampleProblems.length} problems`);
    console.log('Database seeding completed!');
    await pool.end();
  } catch (error) {
    console.error('Error seeding database:', error);
    await pool.end();
    throw error;
  }
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

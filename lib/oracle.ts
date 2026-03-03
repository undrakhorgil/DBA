import oracledb from 'oracledb';

let pool: oracledb.Pool | null = null;

const ORACLE_USER = process.env.ORACLE_USER || 'sys';
const ORACLE_PASSWORD = process.env.ORACLE_PASSWORD || 'Welcome1';
const ORACLE_CONNECTION_STRING = process.env.ORACLE_CONNECTION_STRING || 'localhost:1522/ORCLPDB1';
const ORACLE_PROFILE = process.env.ORACLE_USER_PROFILE || 'DBA_PRACTICE_PROFILE';
const SUPERADMIN_USER = process.env.ORACLE_SUPERADMIN_USER || 'APP_ADMIN';
const SUPERADMIN_PASSWORD = process.env.ORACLE_SUPERADMIN_PASSWORD || 'Welcome1';

export async function getOraclePool(): Promise<oracledb.Pool> {
  if (pool) return pool;
  pool = await oracledb.createPool({
    user: ORACLE_USER,
    password: ORACLE_PASSWORD,
    connectString: ORACLE_CONNECTION_STRING,
    privilege: ORACLE_USER.toLowerCase() === 'sys' ? oracledb.SYSDBA : undefined,
    poolMin: 1,
    poolMax: 5,
    poolIncrement: 1,
  });
  return pool;
}

export async function withOracleConnection<T>(
  fn: (conn: oracledb.Connection) => Promise<T>
): Promise<T> {
  const p = await getOraclePool();
  const conn = await p.getConnection();
  try {
    return await fn(conn);
  } finally {
    try {
      await conn.close();
    } catch {}
  }
}

async function ensureSuperAdmin(): Promise<void> {
  // Create superadmin user using system account if missing
  await withOracleConnection(async (conn) => {
    try {
      await conn.execute(`CREATE USER ${SUPERADMIN_USER} IDENTIFIED BY "${SUPERADMIN_PASSWORD}"`);
    } catch (e: any) {
      const msg = String(e?.message || '');
      if (!msg.includes('ORA-01920') && !msg.includes('ORA-01921')) {
        throw e;
      }
    }
    // Grant privileges needed to manage app users and profiles
    await conn.execute(`GRANT CREATE USER, ALTER USER, CREATE PROFILE, ALTER PROFILE TO ${SUPERADMIN_USER}`);
    await conn.execute(`GRANT CREATE SESSION, CREATE TABLE TO ${SUPERADMIN_USER} WITH ADMIN OPTION`);
  });
}

async function withSuperAdmin<T>(fn: (conn: oracledb.Connection) => Promise<T>): Promise<T> {
  await ensureSuperAdmin();
  return withOracleConnectionAsUser(SUPERADMIN_USER, SUPERADMIN_PASSWORD, fn);
}

export async function withOracleConnectionAsUser<T>(
  user: string,
  password: string,
  fn: (conn: oracledb.Connection) => Promise<T>
): Promise<T> {
  const conn = await oracledb.getConnection({
    user,
    password,
    connectString: ORACLE_CONNECTION_STRING,
  });
  try {
    return await fn(conn);
  } finally {
    try {
      await conn.close();
    } catch {}
  }
}

function sanitizeOracleUsername(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
  const base = cleaned.length > 0 ? cleaned : 'USER';
  return base.slice(0, 25);
}

export async function createOracleUser(appUsername: string, password: string): Promise<string> {
  const base = `APP_${sanitizeOracleUsername(appUsername)}`;
  const username = base.length > 30 ? base.slice(0, 30) : base;

  return withSuperAdmin(async (conn) => {
    // Create profile if missing (resource limits)
    try {
      await conn.execute(
        `CREATE PROFILE ${ORACLE_PROFILE}
         LIMIT
           SESSIONS_PER_USER 1
           CPU_PER_SESSION 20000
           CONNECT_TIME 10
           IDLE_TIME 2`
      );
    } catch (e: any) {
      const msg = String(e?.message || '');
      if (!msg.includes('ORA-02380') && !msg.includes('ORA-02379')) {
        // ORA-02380/ORA-02379: profile already exists
        throw e;
      }
      await conn.execute(
        `ALTER PROFILE ${ORACLE_PROFILE}
         LIMIT
           SESSIONS_PER_USER 1
           CPU_PER_SESSION 20000
           CONNECT_TIME 10
           IDLE_TIME 2`
      );
    }

    // Create user (ignore if exists)
    try {
      await conn.execute(`CREATE USER ${username} IDENTIFIED BY "${password}"`);
    } catch (e: any) {
      const msg = String(e?.message || '');
      if (!msg.includes('ORA-01920') && !msg.includes('ORA-01921')) {
        // ORA-01920/ORA-01921: user already exists
        throw e;
      }
    }
    await conn.execute(`ALTER USER ${username} PROFILE ${ORACLE_PROFILE}`);
    await conn.execute(`ALTER USER ${username} QUOTA 10M ON USERS`);
    // Grant only minimal privileges required for solving problems
    await conn.execute(`GRANT CREATE SESSION, CREATE TABLE TO ${username}`);
    return username;
  });
}

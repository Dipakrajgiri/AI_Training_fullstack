# FastAPI Security Review

## Scope
Reviewed the backend auth, database bootstrap, CRUD layer, and routers in `backend/app/` against the requested security checks.

## Findings

### 1. Password hashing is implemented correctly, but bcrypt work factor is implicit
- Passwords are hashed with `bcrypt.hashpw(...)` and verified with `bcrypt.checkpw(...)` in `backend/app/auth.py`.
- `bcrypt.gensalt()` is used without an explicit rounds parameter, so the code relies on the library default work factor rather than pinning it in application code.
- This is acceptable as a baseline, but production deployments should treat the cost factor as an explicit security setting so it can be reviewed and tuned.

### 2. JWT validation is mostly correct and the algorithm is pinned
- Tokens are created with `jwt.encode(..., algorithm="HS256")` and validated with `jwt.decode(..., algorithms=[ALGORITHM])` in `backend/app/auth.py`.
- That means the accepted algorithm is pinned instead of being inferred from the token header.
- The review did not find missing signature validation or an algorithm-confusion pattern in the current code.

### 3. No obvious SQL injection risk was found in the inspected code
- Database access uses SQLAlchemy ORM filters and joins rather than raw string interpolation.
- The only raw SQL-like call is `text("SELECT 1")` in `backend/app/database.py`, which is a fixed literal and not user controlled.
- No user input is concatenated into SQL strings in the reviewed files.

### 4. Sensitive environment variables are not hard-coded, but fallback behavior should be tightened
- `JWT_SECRET` is read from the environment in `backend/app/auth.py`.
- `DATABASE_URL` is read from the environment in `backend/app/database.py`.
- `JWT_SECRET` falls back to the literal string `change-me-in-production` if the variable is missing, which is unsafe if that default ever reaches production.
- `DATABASE_URL` is not logged directly, but the database connection exception is printed to stdout in `backend/app/database.py`; depending on the driver, that exception may include connection details that should not be exposed in logs.

### 5. Most authenticated endpoints enforce ownership, but item update can reassign into an unowned category
- Inventory, category, dashboard, and item read/delete routes generally scope queries to `current_user.id` before returning data.
- `backend/app/routers/items.py` verifies ownership when reading an item, and verifies category ownership when creating an item.
- However, `update_item()` in `backend/app/routers/items.py` passes the item to `crud.update_item(...)` without checking that `data.category_id` belongs to the current user.
- This creates a cross-tenant ownership gap: an authenticated user can potentially move an item into another user’s category if they know or guess the category ID.

### 6. CORS is too permissive for production
- `backend/app/main.py` configures `allow_origins=["*"]` together with `allow_credentials=True`.
- That is not appropriate for production, especially if browser-based credentials are expected.
- The origin list should be restricted to the actual frontend domains used in deployment.

### 7. No client-facing broad exception handler was found, but stdout logging should be reduced
- The reviewed code does not add a custom broad exception handler that would dump stack traces to clients.
- FastAPI’s default error handling is still in effect, so unhandled exceptions can surface detailed tracebacks in debug-style deployments.
- The bigger concern in this code is internal logging: `backend/app/database.py` prints connection status and the caught exception message directly to stdout.

## Overall Assessment
- Password hashing and JWT validation are implemented in a generally correct way.
- The main security issues are production hardening and authorization correctness: permissive CORS, unsafe fallback secret handling, noisy database exception logging, and one missing ownership check on item updates.

## Recommended Fixes
1. Make `JWT_SECRET` mandatory in production and remove the default fallback.
2. Parameterize bcrypt cost explicitly if you want the work factor controlled in code.
3. Restrict CORS origins to the deployed frontend domains.
4. Replace stdout `print(...)` calls in `backend/app/database.py` with structured, non-sensitive logging or remove them.
5. Add an ownership check before allowing `update_item()` to change `category_id`.

//! KidsLab 埋点接收与统计服务（自建，替代 Cloudflare Worker + Analytics Engine）。
//!
//! 前端协议兼容 `scripts/track.js`：`POST text/plain`，body `{v,c,d,s,l,p,e:[...]}`，
//! 事件逐条写入 SQLite；`GET /api/report?days=N` 输出 `scripts/report.mjs` 的六张报表。
//! 页脚访问计数：`POST /api/visit`（body `{"isNewUv":bool}`）累加并返回 `{site_pv,site_uv}`，
//! `GET /api/visits` 只读返回同一计数值。
//!
//! 数据看板：`GET /` 为内嵌只读看板（`GET /login` 登录页），账号密码来自 `users` 表，
//! 密码用 Argon2 哈希存储，登录态为 `HttpOnly` Cookie 会话（默认 7 天，随访问续期）。
//! 采集（`POST /`、`POST /api/visit`）与 `GET /api/visits` 保持匿名，看板与
//! `/api/report` 需要登录（或用 `KIDSLAB_API_TOKEN` 走 `Authorization: Bearer`）。
//!
//! 隐私：不落 IP、不落 UA、不落坐标；国家码只在反代显式提供 `cf-ipcountry`
//! （或 `x-country-code`）时才记录，否则为空。
//!
//! 环境变量：
//!   KIDSLAB_BIND            监听地址，默认 127.0.0.1:20880
//!   KIDSLAB_DB              SQLite 文件路径，默认 ./kidslab_events.db
//!   KIDSLAB_ALLOWED_ORIGINS 逗号分隔来源白名单，留空则不校验（CORS 返回 *）
//!   KIDSLAB_ADMIN_USER      初始管理员用户名，默认 admin
//!   KIDSLAB_ADMIN_PASSWORD  初始管理员密码（users 表为空时生效；缺省则随机生成并打印一次）
//!   KIDSLAB_API_TOKEN       可选的只读接口令牌，供 CLI 报表等程序化访问 /api/report

use std::collections::HashMap;
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{SystemTime, UNIX_EPOCH};

use argon2::password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use argon2::Argon2;
use axum::body::Bytes;
use axum::extract::{Query, State};
use axum::http::header::{
    HeaderName, HeaderValue, CONTENT_TYPE, COOKIE, LOCATION, SET_COOKIE, VARY,
};
use axum::http::{HeaderMap, Method, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{any, get, post};
use axum::{Json, Router};
use rusqlite::types::ValueRef;
use rusqlite::{params, Connection};
use serde::Deserialize;
use serde_json::{json, Map, Value};

/// 单请求最多事件数（与旧 Worker 一致）。
const MAX_EVENTS: usize = 100;
/// 请求体上限（与旧 Worker 一致）。
const MAX_BODY: usize = 64 * 1024;
/// 默认监听端口。
const DEFAULT_BIND: &str = "127.0.0.1:20880";
/// 会话有效期（秒）：登录后 7 天，每次有效访问顺延。
const SESSION_TTL: i64 = 7 * 86_400;
/// 会话 Cookie 名。
const SESSION_COOKIE: &str = "kla_session";

const SCHEMA: &str = "
PRAGMA journal_mode=WAL;
PRAGMA synchronous=NORMAL;
CREATE TABLE IF NOT EXISTS events (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  ts       INTEGER NOT NULL,
  name     TEXT NOT NULL,
  course   TEXT NOT NULL,
  session  TEXT NOT NULL,
  device   TEXT NOT NULL,
  stage    TEXT NOT NULL,
  lang     TEXT NOT NULL,
  pointer  TEXT NOT NULL,
  country  TEXT NOT NULL,
  t_ms     REAL NOT NULL DEFAULT 0,
  k        REAL NOT NULL DEFAULT 1,
  streak   REAL NOT NULL DEFAULT 0,
  val      REAL NOT NULL DEFAULT 0,
  visits   REAL NOT NULL DEFAULT 0,
  first    REAL NOT NULL DEFAULT 0,
  active_s REAL NOT NULL DEFAULT 0,
  taps     REAL NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);
CREATE INDEX IF NOT EXISTS idx_events_name ON events(name);
CREATE INDEX IF NOT EXISTS idx_events_course_session ON events(course, session);
CREATE TABLE IF NOT EXISTS visit_counts (
  id      INTEGER PRIMARY KEY CHECK (id = 1),
  site_pv INTEGER NOT NULL DEFAULT 0,
  site_uv INTEGER NOT NULL DEFAULT 0
);
-- 首页计数器种子：承接迁移前第三方（Vercount）的现值，后续在此之上累加；仅首次初始化写入。
INSERT OR IGNORE INTO visit_counts (id, site_pv, site_uv) VALUES (1, 1419, 1270);
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  username   TEXT NOT NULL UNIQUE,
  pass_hash  TEXT NOT NULL,
  is_admin   INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
";

/// 一条登录会话（内存态，进程重启即失效）。
struct Session {
    username: String,
    admin: bool,
    expires: i64,
}

struct AppState {
    db: Mutex<Connection>,
    allowed_origins: Vec<String>,
    sessions: Mutex<HashMap<String, Session>>,
    api_token: Option<String>,
}

fn now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn lock_db(st: &AppState) -> MutexGuard<'_, Connection> {
    st.db.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

fn lock_sessions(st: &AppState) -> MutexGuard<'_, HashMap<String, Session>> {
    st.sessions.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

/// 截断字符串字段（非字符串一律为空串），对齐旧 Worker 的 `str()`。
fn clip(v: Option<&Value>, max: usize) -> String {
    match v {
        Some(Value::String(s)) => s.chars().take(max).collect(),
        _ => String::new(),
    }
}

/// 数值字段（非有限数归 0），对齐旧 Worker 的 `num()`。
fn num(v: Option<&Value>) -> f64 {
    match v {
        Some(Value::Number(n)) => n.as_f64().filter(|f| f.is_finite()).unwrap_or(0.0),
        _ => 0.0,
    }
}

// ─────────────────────────── 密码与会话 ───────────────────────────

/// Argon2 哈希用户口令。
fn hash_password(pw: &str) -> Result<String, String> {
    let mut salt_bytes = [0u8; 16];
    getrandom::getrandom(&mut salt_bytes).map_err(|e| e.to_string())?;
    let salt = SaltString::encode_b64(&salt_bytes).map_err(|e| e.to_string())?;
    Argon2::default()
        .hash_password(pw.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| e.to_string())
}

fn verify_password(hash: &str, pw: &str) -> bool {
    match PasswordHash::new(hash) {
        Ok(parsed) => Argon2::default()
            .verify_password(pw.as_bytes(), &parsed)
            .is_ok(),
        Err(_) => false,
    }
}

fn hex(bytes: &[u8]) -> String {
    let mut s = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        s.push_str(&format!("{b:02x}"));
    }
    s
}

/// 32 字节随机十六进制串，用作会话令牌。
fn random_token() -> String {
    let mut buf = [0u8; 32];
    let _ = getrandom::getrandom(&mut buf);
    hex(&buf)
}

/// 随机初始密码（12 位，去掉易混淆字符）。
fn random_password() -> String {
    const ALPHABET: &[u8] = b"abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut buf = [0u8; 12];
    let _ = getrandom::getrandom(&mut buf);
    buf.iter().map(|b| ALPHABET[*b as usize % ALPHABET.len()] as char).collect()
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

fn cookie_value(header: &str, name: &str) -> Option<String> {
    header.split(';').find_map(|part| {
        let (k, v) = part.trim().split_once('=')?;
        (k == name).then(|| v.to_string())
    })
}

fn session_token(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(COOKIE)?.to_str().ok()?;
    cookie_value(raw, SESSION_COOKIE)
}

/// 校验会话，命中则顺延有效期，返回 (用户名, 是否管理员)。
fn session_of(st: &AppState, headers: &HeaderMap) -> Option<(String, bool)> {
    let token = session_token(headers)?;
    let now = now_secs();
    let mut sessions = lock_sessions(st);
    let expired = match sessions.get(&token) {
        Some(s) => s.expires < now,
        None => return None,
    };
    if expired {
        sessions.remove(&token);
        return None;
    }
    let sess = sessions.get_mut(&token)?;
    sess.expires = now + SESSION_TTL;
    Some((sess.username.clone(), sess.admin))
}

fn is_admin(st: &AppState, headers: &HeaderMap) -> bool {
    matches!(session_of(st, headers), Some((_, true)))
}

/// 只读数据访问：登录会话，或 `KIDSLAB_API_TOKEN` 的 Bearer 令牌。
fn is_reader(st: &AppState, headers: &HeaderMap) -> bool {
    if session_of(st, headers).is_some() {
        return true;
    }
    let Some(expected) = st.api_token.as_deref() else {
        return false;
    };
    headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .map(|t| constant_time_eq(t.trim().as_bytes(), expected.as_bytes()))
        .unwrap_or(false)
}

fn set_session_cookie(resp: &mut Response, token: &str) {
    let value = format!(
        "{SESSION_COOKIE}={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={SESSION_TTL}"
    );
    if let Ok(v) = HeaderValue::from_str(&value) {
        resp.headers_mut().insert(SET_COOKIE, v);
    }
}

// ─────────────────────────── 响应小工具 ───────────────────────────

fn json_ok(v: Value) -> Response {
    (StatusCode::OK, Json(v)).into_response()
}

fn json_err(code: StatusCode, msg: &str) -> Response {
    (code, Json(json!({ "ok": false, "error": msg }))).into_response()
}

fn unauthorized() -> Response {
    json_err(StatusCode::UNAUTHORIZED, "需要登录")
}

fn forbidden() -> Response {
    json_err(StatusCode::FORBIDDEN, "没有权限")
}

fn server_error() -> Response {
    json_err(StatusCode::INTERNAL_SERVER_ERROR, "服务内部错误")
}

fn html(body: &'static str) -> Response {
    (
        StatusCode::OK,
        [(CONTENT_TYPE, HeaderValue::from_static("text/html; charset=utf-8"))],
        body,
    )
        .into_response()
}

fn redirect(to: &str) -> Response {
    let mut resp = StatusCode::FOUND.into_response();
    let value = HeaderValue::from_str(to).unwrap_or(HeaderValue::from_static("/"));
    resp.headers_mut().insert(LOCATION, value);
    resp
}

/// 给任意响应补上 CORS 头（留空白名单 → `*`）。
fn apply_cors(resp: &mut Response, allowed: &[String], origin: Option<&str>) {
    let allow = if allowed.is_empty() {
        "*".to_string()
    } else {
        match origin {
            Some(o) if allowed.iter().any(|a| a == o) => o.to_string(),
            _ => allowed[0].clone(),
        }
    };
    let h = resp.headers_mut();
    if let Ok(v) = HeaderValue::from_str(&allow) {
        h.insert(HeaderName::from_static("access-control-allow-origin"), v);
    }
    h.insert(
        HeaderName::from_static("access-control-allow-methods"),
        HeaderValue::from_static("POST, OPTIONS, GET"),
    );
    h.insert(
        HeaderName::from_static("access-control-allow-headers"),
        HeaderValue::from_static("content-type"),
    );
    h.insert(
        HeaderName::from_static("access-control-max-age"),
        HeaderValue::from_static("86400"),
    );
    if !allowed.is_empty() {
        h.insert(VARY, HeaderValue::from_static("origin"));
    }
}

fn origin_of(headers: &HeaderMap) -> Option<String> {
    headers
        .get("origin")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string())
}

// ─────────────────────────── 采集接口 ───────────────────────────

/// `GET /` 看板（未登录跳登录页）；`OPTIONS /` 预检；`POST /` 采集；其余方法返回 ok 文案。
async fn root(
    State(st): State<Arc<AppState>>,
    method: Method,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let mut resp = match method {
        Method::OPTIONS => StatusCode::NO_CONTENT.into_response(),
        Method::POST => ingest(&st, &headers, &body),
        Method::GET | Method::HEAD => {
            if session_of(&st, &headers).is_some() {
                html(DASHBOARD_HTML)
            } else {
                redirect("/login")
            }
        }
        _ => (StatusCode::OK, "kidslab analytics: ok").into_response(),
    };
    apply_cors(&mut resp, &st.allowed_origins, origin_of(&headers).as_deref());
    resp
}

/// `GET /healthz` —— 供探活使用（原 `GET /` 的健康检查已让位给看板）。
async fn health() -> Response {
    (StatusCode::OK, "kidslab analytics: ok").into_response()
}

fn ingest(st: &AppState, headers: &HeaderMap, body: &Bytes) -> Response {
    if !st.allowed_origins.is_empty() {
        let origin = headers.get("origin").and_then(|v| v.to_str().ok()).unwrap_or("");
        if !st.allowed_origins.iter().any(|a| a == origin) {
            return (StatusCode::FORBIDDEN, "forbidden").into_response();
        }
    }
    if body.len() > MAX_BODY {
        return (StatusCode::PAYLOAD_TOO_LARGE, "too large").into_response();
    }

    let batch: Value = match serde_json::from_slice(body) {
        Ok(v) => v,
        Err(_) => return (StatusCode::BAD_REQUEST, "bad json").into_response(),
    };

    let course = clip(batch.get("c"), 64);
    let events: Vec<&Value> = match batch.get("e").and_then(Value::as_array) {
        Some(a) => a.iter().take(MAX_EVENTS).collect(),
        None => Vec::new(),
    };
    if course.is_empty() || events.is_empty() {
        return (StatusCode::BAD_REQUEST, "bad payload").into_response();
    }

    let session = clip(batch.get("s"), 32);
    let device = clip(batch.get("d"), 32);
    let lang = clip(batch.get("l"), 8);
    let pointer = clip(batch.get("p"), 8);
    let country: String = headers
        .get("cf-ipcountry")
        .or_else(|| headers.get("x-country-code"))
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .chars()
        .take(8)
        .collect();

    let ts = now_secs();
    let mut conn = lock_db(st);
    let tx = match conn.transaction() {
        Ok(t) => t,
        Err(_) => return (StatusCode::INTERNAL_SERVER_ERROR, "db error").into_response(),
    };
    {
        let mut stmt = match tx.prepare(
            "INSERT INTO events (ts,name,course,session,device,stage,lang,pointer,country,
                                 t_ms,k,streak,val,visits,first,active_s,taps)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17)",
        ) {
            Ok(s) => s,
            Err(_) => return (StatusCode::INTERNAL_SERVER_ERROR, "db error").into_response(),
        };
        for ev in &events {
            let name = clip(ev.get("n"), 64);
            if name.is_empty() {
                continue;
            }
            let k = match num(ev.get("k")) {
                v if v == 0.0 => 1.0,
                v => v,
            };
            let _ = stmt.execute(params![
                ts,
                name,
                course,
                session,
                device,
                clip(ev.get("g"), 64),
                lang,
                pointer,
                country,
                num(ev.get("t")),
                k,
                num(ev.get("streak")),
                num(ev.get("val")),
                num(ev.get("visits")),
                num(ev.get("first")),
                num(ev.get("a")),
                num(ev.get("taps")),
            ]);
        }
    }
    if tx.commit().is_err() {
        return (StatusCode::INTERNAL_SERVER_ERROR, "db error").into_response();
    }
    StatusCode::NO_CONTENT.into_response()
}

// ─────────────────────────── 站点计数 ───────────────────────────

#[derive(Deserialize)]
struct VisitBody {
    #[serde(default, rename = "isNewUv")]
    is_new_uv: bool,
}

/// 读取站点累计计数（唯一行 id=1）。
fn read_visits(conn: &Connection) -> rusqlite::Result<Value> {
    let (pv, uv): (i64, i64) = conn.query_row(
        "SELECT site_pv, site_uv FROM visit_counts WHERE id = 1",
        [],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;
    Ok(json!({ "site_pv": pv, "site_uv": uv }))
}

/// `POST /api/visit` 记一次访问（PV+1；`isNewUv` 为真时 UV+1），返回累计值；
/// `OPTIONS` 预检；`GET /api/visits` 只读同样的累计值（不计数）。
async fn visit(
    State(st): State<Arc<AppState>>,
    method: Method,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let mut resp = match method {
        Method::OPTIONS => StatusCode::NO_CONTENT.into_response(),
        Method::POST => record_visit(&st, &headers, &body),
        _ => (StatusCode::METHOD_NOT_ALLOWED, "method not allowed").into_response(),
    };
    apply_cors(&mut resp, &st.allowed_origins, origin_of(&headers).as_deref());
    resp
}

fn record_visit(st: &AppState, headers: &HeaderMap, body: &Bytes) -> Response {
    if !st.allowed_origins.is_empty() {
        let origin = headers.get("origin").and_then(|v| v.to_str().ok()).unwrap_or("");
        if !st.allowed_origins.iter().any(|a| a == origin) {
            return (StatusCode::FORBIDDEN, "forbidden").into_response();
        }
    }
    if body.len() > MAX_BODY {
        return (StatusCode::PAYLOAD_TOO_LARGE, "too large").into_response();
    }
    let is_new_uv = if body.is_empty() {
        false
    } else {
        serde_json::from_slice::<VisitBody>(body)
            .map(|b| b.is_new_uv)
            .unwrap_or(false)
    };

    let conn = lock_db(st);
    let sql = if is_new_uv {
        "UPDATE visit_counts SET site_pv = site_pv + 1, site_uv = site_uv + 1 WHERE id = 1"
    } else {
        "UPDATE visit_counts SET site_pv = site_pv + 1 WHERE id = 1"
    };
    if conn.execute(sql, []).is_err() {
        return (StatusCode::INTERNAL_SERVER_ERROR, "db error").into_response();
    }
    match read_visits(&conn) {
        Ok(v) => (StatusCode::OK, Json(v)).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "db error").into_response(),
    }
}

/// `GET /api/visits` —— 只读站点累计 PV/UV（保持匿名，主站页脚要用）。
async fn visits_read(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let conn = lock_db(&st);
    let mut resp = match read_visits(&conn) {
        Ok(v) => (StatusCode::OK, Json(v)).into_response(),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("db error: {e}"),
        )
            .into_response(),
    };
    apply_cors(&mut resp, &st.allowed_origins, origin_of(&headers).as_deref());
    resp
}

// ─────────────────────────── 登录与用户管理 ───────────────────────────

/// 用户名规则：3–32 位，字母/数字/下划线/点/连字符。
fn valid_username(name: &str) -> bool {
    (3..=32).contains(&name.len())
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-')
}

fn valid_password(pw: &str) -> bool {
    pw.chars().count() >= 6 && pw.len() <= 128
}

fn get_user(conn: &Connection, username: &str) -> rusqlite::Result<Option<(i64, String, i64)>> {
    let mut stmt = conn.prepare("SELECT id, pass_hash, is_admin FROM users WHERE username = ?1")?;
    let mut rows = stmt.query(params![username])?;
    match rows.next()? {
        Some(r) => Ok(Some((r.get(0)?, r.get(1)?, r.get(2)?))),
        None => Ok(None),
    }
}

fn count_admins(conn: &Connection) -> i64 {
    conn.query_row(
        "SELECT COUNT(*) FROM users WHERE is_admin = 1",
        [],
        |r| r.get(0),
    )
    .unwrap_or(0)
}

#[derive(Deserialize)]
struct Creds {
    username: String,
    password: String,
}

#[derive(Deserialize)]
struct ChangePw {
    current: String,
    password: String,
}

#[derive(Deserialize)]
struct NewUser {
    username: String,
    password: String,
    #[serde(default)]
    admin: bool,
}

#[derive(Deserialize)]
struct ByName {
    username: String,
}

#[derive(Deserialize)]
struct ResetPw {
    username: String,
    password: String,
}

/// `GET /login` —— 登录页。
async fn login_page(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if session_of(&st, &headers).is_some() {
        redirect("/")
    } else {
        html(LOGIN_HTML)
    }
}

/// `POST /api/login` —— 校验口令并下发会话 Cookie。
async fn login(State(st): State<Arc<AppState>>, Json(body): Json<Creds>) -> Response {
    let username = body.username.trim().to_string();
    let found = {
        let conn = lock_db(&st);
        match get_user(&conn, &username) {
            Ok(u) => u,
            Err(_) => return server_error(),
        }
    };
    let Some((_, hash, is_admin)) = found else {
        return json_err(StatusCode::UNAUTHORIZED, "用户名或密码错误");
    };
    if !verify_password(&hash, &body.password) {
        return json_err(StatusCode::UNAUTHORIZED, "用户名或密码错误");
    }

    let token = random_token();
    lock_sessions(&st).insert(
        token.clone(),
        Session {
            username: username.clone(),
            admin: is_admin != 0,
            expires: now_secs() + SESSION_TTL,
        },
    );

    let mut resp = json_ok(json!({ "ok": true, "username": username, "admin": is_admin != 0 }));
    set_session_cookie(&mut resp, &token);
    resp
}

/// `POST /api/logout` —— 注销当前会话。
async fn logout(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if let Some(token) = session_token(&headers) {
        lock_sessions(&st).remove(&token);
    }
    let mut resp = json_ok(json!({ "ok": true }));
    resp.headers_mut().insert(
        SET_COOKIE,
        HeaderValue::from_static("kla_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"),
    );
    resp
}

/// `GET /api/me` —— 当前登录用户。
async fn me(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    match session_of(&st, &headers) {
        Some((username, admin)) => json_ok(json!({ "ok": true, "username": username, "admin": admin })),
        None => unauthorized(),
    }
}

/// `POST /api/password` —— 登录用户改自己的密码（需验证当前密码）。
async fn change_password(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<ChangePw>,
) -> Response {
    let Some((username, _)) = session_of(&st, &headers) else {
        return unauthorized();
    };
    if !valid_password(&body.password) {
        return json_err(StatusCode::BAD_REQUEST, "新密码至少 6 位");
    }

    let conn = lock_db(&st);
    let found = match get_user(&conn, &username) {
        Ok(u) => u,
        Err(_) => return server_error(),
    };
    let Some((_, hash, _)) = found else {
        return unauthorized();
    };
    if !verify_password(&hash, &body.current) {
        return json_err(StatusCode::BAD_REQUEST, "当前密码不正确");
    }
    let new_hash = match hash_password(&body.password) {
        Ok(h) => h,
        Err(_) => return server_error(),
    };
    if conn
        .execute(
            "UPDATE users SET pass_hash = ?1 WHERE username = ?2",
            params![new_hash, username],
        )
        .is_err()
    {
        return server_error();
    }
    json_ok(json!({ "ok": true }))
}

/// `GET /api/users` —— 用户列表（仅管理员）。
async fn list_users(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if !is_admin(&st, &headers) {
        return forbidden();
    }
    let conn = lock_db(&st);
    let mut stmt = match conn.prepare("SELECT username, is_admin, created_at FROM users ORDER BY id") {
        Ok(s) => s,
        Err(_) => return server_error(),
    };
    let rows = stmt.query_map([], |r| {
        Ok(json!({
            "username": r.get::<_, String>(0)?,
            "admin": r.get::<_, i64>(1)? != 0,
            "created_at": r.get::<_, i64>(2)?,
        }))
    });
    let mut users = Vec::new();
    match rows {
        Ok(it) => {
            for u in it {
                match u {
                    Ok(v) => users.push(v),
                    Err(_) => return server_error(),
                }
            }
        }
        Err(_) => return server_error(),
    }
    json_ok(json!({ "ok": true, "users": users }))
}

/// `POST /api/users/create` —— 新增用户（仅管理员）。
async fn create_user(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<NewUser>,
) -> Response {
    if !is_admin(&st, &headers) {
        return forbidden();
    }
    let username = body.username.trim().to_string();
    if !valid_username(&username) {
        return json_err(
            StatusCode::BAD_REQUEST,
            "用户名需 3–32 位，仅限字母、数字、下划线、点、连字符",
        );
    }
    if !valid_password(&body.password) {
        return json_err(StatusCode::BAD_REQUEST, "密码至少 6 位");
    }

    let conn = lock_db(&st);
    match get_user(&conn, &username) {
        Ok(Some(_)) => return json_err(StatusCode::CONFLICT, "用户名已存在"),
        Ok(None) => {}
        Err(_) => return server_error(),
    }
    let hash = match hash_password(&body.password) {
        Ok(h) => h,
        Err(_) => return server_error(),
    };
    let res = conn.execute(
        "INSERT INTO users (username, pass_hash, is_admin, created_at) VALUES (?1, ?2, ?3, ?4)",
        params![username, hash, if body.admin { 1 } else { 0 }, now_secs()],
    );
    match res {
        Ok(_) => json_ok(json!({ "ok": true })),
        Err(_) => server_error(),
    }
}

/// `POST /api/users/delete` —— 删除用户（仅管理员；不能删自己，也不能删掉最后一个管理员）。
async fn delete_user(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<ByName>,
) -> Response {
    let Some((me_name, _)) = session_of(&st, &headers) else {
        return unauthorized();
    };
    if !is_admin(&st, &headers) {
        return forbidden();
    }
    let username = body.username.trim().to_string();
    if username == me_name {
        return json_err(StatusCode::BAD_REQUEST, "不能删除当前登录的账号");
    }

    let conn = lock_db(&st);
    let found = match get_user(&conn, &username) {
        Ok(u) => u,
        Err(_) => return server_error(),
    };
    let Some((_, _, is_admin_flag)) = found else {
        return json_err(StatusCode::NOT_FOUND, "用户不存在");
    };
    if is_admin_flag != 0 && count_admins(&conn) <= 1 {
        return json_err(StatusCode::BAD_REQUEST, "至少要保留一个管理员");
    }
    match conn.execute("DELETE FROM users WHERE username = ?1", params![username]) {
        Ok(_) => json_ok(json!({ "ok": true })),
        Err(_) => server_error(),
    }
}

/// `POST /api/users/password` —— 管理员重置他人密码。
async fn reset_password(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<ResetPw>,
) -> Response {
    if !is_admin(&st, &headers) {
        return forbidden();
    }
    if !valid_password(&body.password) {
        return json_err(StatusCode::BAD_REQUEST, "密码至少 6 位");
    }
    let username = body.username.trim().to_string();

    let conn = lock_db(&st);
    match get_user(&conn, &username) {
        Ok(Some(_)) => {}
        Ok(None) => return json_err(StatusCode::NOT_FOUND, "用户不存在"),
        Err(_) => return server_error(),
    }
    let hash = match hash_password(&body.password) {
        Ok(h) => h,
        Err(_) => return server_error(),
    };
    match conn.execute(
        "UPDATE users SET pass_hash = ?1 WHERE username = ?2",
        params![hash, username],
    ) {
        Ok(_) => json_ok(json!({ "ok": true })),
        Err(_) => server_error(),
    }
}

// ─────────────────────────── 报表 ───────────────────────────

#[derive(Deserialize)]
struct ReportQuery {
    days: Option<i64>,
}

/// `GET /api/report?days=7` —— 六张报表的原始行；需登录（或 Bearer 令牌）。
async fn report(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<ReportQuery>,
) -> Response {
    if !is_reader(&st, &headers) {
        return unauthorized();
    }
    let days = q.days.unwrap_or(7).clamp(1, 3650);
    let since = now_secs() - days * 86_400;
    let mut resp = match build_report(&st, since, days) {
        Ok(v) => (StatusCode::OK, Json(v)).into_response(),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("db error: {e}"),
        )
            .into_response(),
    };
    apply_cors(&mut resp, &st.allowed_origins, origin_of(&headers).as_deref());
    resp
}

fn query_rows(conn: &Connection, sql: &str, since: i64) -> rusqlite::Result<Vec<Value>> {
    let mut stmt = conn.prepare(sql)?;
    let cols: Vec<String> = stmt.column_names().iter().map(|s| (*s).to_string()).collect();
    let mut rows = stmt.query(params![since])?;
    let mut out = Vec::new();
    while let Some(row) = rows.next()? {
        let mut obj = Map::new();
        for (i, col) in cols.iter().enumerate() {
            let v = match row.get_ref(i)? {
                ValueRef::Null => Value::Null,
                ValueRef::Integer(n) => json!(n),
                ValueRef::Real(f) => json!(f),
                ValueRef::Text(t) => json!(String::from_utf8_lossy(t).into_owned()),
                ValueRef::Blob(_) => Value::Null,
            };
            obj.insert(col.clone(), v);
        }
        out.push(Value::Object(obj));
    }
    Ok(out)
}

fn build_report(st: &AppState, since: i64, days: i64) -> rusqlite::Result<Value> {
    let conn = lock_db(st);

    // ① 复玩率
    let mut repeat = query_rows(
        &conn,
        "SELECT course AS courseware,
                COUNT(DISTINCT device) AS devices,
                COUNT(*) AS opens,
                SUM(CASE WHEN visits >= 2 THEN 1 ELSE 0 END) AS repeat_opens
         FROM events WHERE name = 'enter' AND ts > ?1
         GROUP BY course ORDER BY repeat_opens DESC, opens DESC LIMIT 15",
        since,
    )?;
    for r in repeat.iter_mut() {
        let opens = r.get("opens").and_then(Value::as_f64).unwrap_or(0.0);
        let rep = r.get("repeat_opens").and_then(Value::as_f64).unwrap_or(0.0);
        let ratio = if opens > 0.0 {
            json!(format!("{}%", (100.0 * rep / opens * 10.0).round() / 10.0))
        } else {
            json!("-")
        };
        if let Value::Object(map) = r {
            map.insert("复玩比".to_string(), ratio);
        }
    }

    // ② 沉浸度：按会话取活跃分钟峰值
    let immersion = query_rows(
        &conn,
        "SELECT course AS courseware, COUNT(*) AS sessions,
                ROUND(AVG(m), 1) AS avg_min, ROUND(MAX(m), 1) AS max_min,
                SUM(CASE WHEN m >= 10 THEN 1 ELSE 0 END) AS over_10min
         FROM (SELECT course, session, MAX(active_s) / 60.0 AS m
               FROM events WHERE ts > ?1 GROUP BY course, session)
         GROUP BY course ORDER BY avg_min DESC LIMIT 15",
        since,
    )?;

    // ③ 退出点
    let exit = query_rows(
        &conn,
        "SELECT course AS courseware,
                CASE WHEN stage = '' THEN '(未标注阶段)' ELSE stage END AS stage,
                COUNT(*) AS leaves
         FROM events WHERE name = 'leave' AND ts > ?1
         GROUP BY course, stage ORDER BY leaves DESC LIMIT 15",
        since,
    )?;

    // ④ 探索路径
    let path = query_rows(
        &conn,
        "SELECT course AS courseware, stage,
                COUNT(DISTINCT session) AS sessions_reached,
                ROUND(AVG(t_ms) / 1000) AS avg_sec_to_reach
         FROM events WHERE name = 'stage' AND ts > ?1
         GROUP BY course, stage ORDER BY course, avg_sec_to_reach LIMIT 30",
        since,
    )?;

    // ⑤ 循环行为
    let loop_rows = query_rows(
        &conn,
        "SELECT course AS courseware, SUBSTR(name, 5) AS action,
                MAX(streak) AS longest_streak,
                SUM(k) AS total_times,
                COUNT(DISTINCT session) AS sessions
         FROM events WHERE name LIKE 'act:%' AND ts > ?1
         GROUP BY course, action ORDER BY longest_streak DESC LIMIT 20",
        since,
    )?;

    // ⑥ 触屏 vs 鼠标
    let pointer = query_rows(
        &conn,
        "SELECT pointer,
                COUNT(DISTINCT session) AS sessions,
                ROUND(AVG(active_s) / 60, 1) AS avg_active_min
         FROM events WHERE name = 'leave' AND ts > ?1
         GROUP BY pointer ORDER BY sessions DESC",
        since,
    )?;

    Ok(json!({
        "days": days,
        "since": since,
        "repeat": repeat,
        "immersion": immersion,
        "exit": exit,
        "path": path,
        "loop": loop_rows,
        "pointer": pointer,
    }))
}

// ─────────────────────────── 看板页面 ───────────────────────────

const LOGIN_HTML: &str = r##"<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>登录 · 自习路数据看板</title>
<style>
:root{--bg:#0f1420;--card:#181f2e;--fg:#e8edf6;--muted:#8b98ad;--accent:#4d8dff;--err:#ff8a8a}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--fg);
  font:16px/1.5 system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
form{background:var(--card);padding:32px;border-radius:14px;width:min(92vw,360px);box-shadow:0 10px 40px rgba(0,0,0,.35)}
h1{margin:0 0 4px;font-size:20px}
p.sub{margin:0 0 20px;color:var(--muted);font-size:15px}
label{display:block;font-size:15px;color:var(--muted);margin:14px 0 6px}
input{width:100%;padding:11px 12px;font-size:16px;border-radius:9px;border:1px solid #2b3648;background:#121826;color:var(--fg)}
input:focus{outline:2px solid var(--accent);border-color:transparent}
button{width:100%;margin-top:22px;padding:12px;font-size:16px;font-weight:600;border:0;border-radius:9px;background:var(--accent);color:#fff;cursor:pointer}
button:disabled{opacity:.6;cursor:default}
.err{margin-top:14px;color:var(--err);font-size:15px;min-height:22px}
</style>
</head>
<body>
<form id="f">
  <h1>自习路 · 数据看板</h1>
  <p class="sub">请输入账号密码登录</p>
  <label for="u">用户名</label>
  <input id="u" autocomplete="username" required>
  <label for="p">密码</label>
  <input id="p" type="password" autocomplete="current-password" required>
  <button type="submit">登录</button>
  <div class="err" id="e"></div>
</form>
<script>
const f=document.getElementById('f'),e=document.getElementById('e');
f.addEventListener('submit',async(ev)=>{
  ev.preventDefault();e.textContent='';
  const btn=f.querySelector('button');btn.disabled=true;
  try{
    const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({username:document.getElementById('u').value,password:document.getElementById('p').value})});
    let d={};try{d=await r.json();}catch(_){}
    if(r.ok&&d.ok){location.href='/';return;}
    e.textContent=d.error||'登录失败';
  }catch(err){e.textContent='网络错误，请重试';}
  btn.disabled=false;
});
</script>
</body>
</html>"##;

const DASHBOARD_HTML: &str = r##"<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>数据看板 · 自习路</title>
<style>
:root{--bg:#0f1420;--panel:#161d2b;--line:#26314a;--fg:#e8edf6;--muted:#8b98ad;
  --accent:#4d8dff;--danger:#ff8a8a}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);
  font:16px/1.5 system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;
  padding:14px 20px;border-bottom:1px solid var(--line);background:var(--panel);position:sticky;top:0;z-index:5}
.brand{font-weight:700;font-size:17px}
.tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
select,button{font:inherit;font-size:15px;border-radius:9px;border:1px solid var(--line);
  background:#121826;color:var(--fg);padding:8px 12px;cursor:pointer}
button.primary{background:var(--accent);border-color:transparent;color:#fff;font-weight:600}
button.danger{color:var(--danger)}
button.mini{padding:5px 10px;font-size:14px}
#who{color:var(--muted);font-size:15px}
main{padding:20px;max-width:1180px;margin:0 auto}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:22px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.card .k{color:var(--muted);font-size:15px}
.card .v{font-size:30px;font-weight:700;margin-top:6px;font-variant-numeric:tabular-nums}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:16px;overflow:auto}
.panel-h{display:flex;align-items:baseline;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.panel-h h2{margin:0;font-size:17px}
.panel-h span{color:var(--muted);font-size:15px}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
th{color:var(--muted);font-weight:600;font-size:15px}
tbody tr:hover{background:#1b2334}
.empty{color:var(--muted);font-size:15px;padding:8px 0}
#err{display:none;margin:0 0 16px;padding:12px 14px;border-radius:10px;background:#3a1b1b;color:#ffb4b4;font-size:15px}
dialog{border:1px solid var(--line);border-radius:16px;background:var(--panel);color:var(--fg);padding:0;width:min(94vw,780px)}
dialog::backdrop{background:rgba(0,0,0,.55)}
.dlg-h{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--line)}
.dlg-h h2{margin:0;font-size:17px}
.dlg-b{padding:16px 20px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.row input{font:inherit;font-size:15px;padding:8px 12px;border-radius:9px;border:1px solid var(--line);background:#121826;color:var(--fg)}
.row input[type=checkbox]{width:auto}
.hint{color:var(--muted);font-size:15px;margin:10px 0 0;min-height:22px}
</style>
</head>
<body>
<header>
  <div class="brand">自习路 · 行为数据看板</div>
  <div class="tools">
    <select id="days" aria-label="时间范围">
      <option value="7">最近 7 天</option>
      <option value="30">最近 30 天</option>
      <option value="90">最近 90 天</option>
      <option value="365">最近 1 年</option>
    </select>
    <span id="who"></span>
    <button id="users-btn" hidden>用户管理</button>
    <button id="pw-btn">改密码</button>
    <button id="logout">退出</button>
  </div>
</header>
<main>
  <div id="err"></div>
  <section class="cards">
    <div class="card"><div class="k">站点累计 PV</div><div class="v" id="pv">–</div></div>
    <div class="card"><div class="k">站点累计 UV</div><div class="v" id="uv">–</div></div>
  </section>
  <div id="tables"></div>
</main>

<dialog id="um">
  <div class="dlg-h"><h2>用户管理</h2><button class="mini" id="um-close">关闭</button></div>
  <div class="dlg-b">
    <div class="row">
      <input id="nu-name" placeholder="用户名">
      <input id="nu-pass" type="password" placeholder="密码（≥6 位）" autocomplete="new-password">
      <label class="row" style="gap:6px"><input type="checkbox" id="nu-admin"> 管理员</label>
      <button class="primary" id="nu-add">新增</button>
    </div>
    <p class="hint" id="um-hint"></p>
    <table>
      <thead><tr><th>用户名</th><th>角色</th><th>创建时间</th><th>操作</th></tr></thead>
      <tbody id="um-list"></tbody>
    </table>
  </div>
</dialog>

<dialog id="pw">
  <div class="dlg-h"><h2>修改我的密码</h2><button class="mini" id="pw-close">关闭</button></div>
  <div class="dlg-b">
    <div class="row">
      <input id="pw-cur" type="password" placeholder="当前密码" autocomplete="current-password">
      <input id="pw-new" type="password" placeholder="新密码（≥6 位）" autocomplete="new-password">
      <button class="primary" id="pw-save">保存</button>
    </div>
    <p class="hint" id="pw-hint"></p>
  </div>
</dialog>

<script>
const $=(s)=>document.querySelector(s);
const TABLES=[
 {key:'repeat',title:'复玩率',note:'哪些课件孩子回来玩第二次',cols:[['courseware','课件'],['devices','设备数'],['opens','打开次数'],['repeat_opens','复玩次数'],['复玩比','复玩比']]},
 {key:'immersion',title:'沉浸度',note:'每会话活跃时长（分钟）',cols:[['courseware','课件'],['sessions','会话数'],['avg_min','平均'],['max_min','最长'],['over_10min','≥10分钟']]},
 {key:'exit',title:'退出点',note:'孩子在哪一步离开',cols:[['courseware','课件'],['stage','阶段'],['leaves','离开次数']]},
 {key:'path',title:'探索路径',note:'需课件调用 cool.stage()',cols:[['courseware','课件'],['stage','阶段'],['sessions_reached','到达会话'],['avg_sec_to_reach','平均到达秒']]},
 {key:'loop',title:'循环行为',note:'被重复玩最多的动作',cols:[['courseware','课件'],['action','动作'],['longest_streak','最长连击'],['total_times','总次数'],['sessions','会话数']]},
 {key:'pointer',title:'触屏 vs 鼠标',note:'',cols:[['pointer','输入方式'],['sessions','会话数'],['avg_active_min','平均活跃分钟']]}
];
function esc(v){return String(v===null||v===undefined?'':v).replace(/[&<>"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
async function api(path,opts){
  const init=Object.assign({headers:{'content-type':'application/json'}},opts||{});
  const r=await fetch(path,init);
  if(r.status===401){location.href='/login';throw new Error('未登录');}
  let d={};try{d=await r.json();}catch(_){}
  if(!r.ok||d.ok===false)throw new Error(d.error||('HTTP '+r.status));
  return d;
}
function showErr(m){const e=$('#err');e.textContent=m;e.style.display=m?'block':'none';}
function render(data){
  const box=$('#tables');box.innerHTML='';
  for(const t of TABLES){
    const rows=data[t.key]||[];
    const sec=document.createElement('section');sec.className='panel';
    let h='<div class="panel-h"><h2>'+esc(t.title)+'</h2>'+(t.note?'<span>'+esc(t.note)+'</span>':'')+'</div>';
    if(!rows.length){h+='<div class="empty">暂无数据</div>';}
    else{
      h+='<table><thead><tr>'+t.cols.map((c)=>'<th>'+esc(c[1])+'</th>').join('')+'</tr></thead><tbody>';
      for(const r of rows){h+='<tr>'+t.cols.map((c)=>'<td>'+esc(r[c[0]])+'</td>').join('')+'</tr>';}
      h+='</tbody></table>';
    }
    sec.innerHTML=h;box.appendChild(sec);
  }
}
async function load(){
  showErr('');
  try{
    const d=await api('/api/report?days='+encodeURIComponent($('#days').value));
    render(d);
    const v=await api('/api/visits');
    $('#pv').textContent=Number(v.site_pv||0).toLocaleString();
    $('#uv').textContent=Number(v.site_uv||0).toLocaleString();
  }catch(e){showErr('加载失败：'+e.message);}
}
$('#days').addEventListener('change',load);
$('#logout').addEventListener('click',async()=>{
  try{await api('/api/logout',{method:'POST'});}catch(_){}
  location.href='/login';
});
$('#pw-btn').addEventListener('click',()=>{$('#pw-hint').textContent='';$('#pw').showModal();});
$('#pw-close').addEventListener('click',()=>$('#pw').close());
$('#pw-save').addEventListener('click',async()=>{
  try{
    await api('/api/password',{method:'POST',body:JSON.stringify({current:$('#pw-cur').value,password:$('#pw-new').value})});
    $('#pw-cur').value='';$('#pw-new').value='';$('#pw-hint').textContent='密码已修改';
  }catch(e){$('#pw-hint').textContent=e.message;}
});
async function openUsers(){
  try{
    const d=await api('/api/users');
    const tb=$('#um-list');tb.innerHTML='';
    for(const u of d.users){
      const tr=document.createElement('tr');
      tr.innerHTML='<td>'+esc(u.username)+'</td><td>'+(u.admin?'管理员':'普通')+'</td><td>'+
        esc(new Date(u.created_at*1000).toLocaleDateString())+'</td>'+
        '<td><button class="mini" data-reset="'+esc(u.username)+'">改密</button> '+
        '<button class="mini danger" data-del="'+esc(u.username)+'">删除</button></td>';
      tb.appendChild(tr);
    }
  }catch(e){$('#um-hint').textContent=e.message;}
}
$('#users-btn').addEventListener('click',()=>{$('#um-hint').textContent='';openUsers();$('#um').showModal();});
$('#um-close').addEventListener('click',()=>$('#um').close());
$('#um-list').addEventListener('click',async(ev)=>{
  const b=ev.target.closest('button');if(!b)return;
  try{
    if(b.dataset.del){
      if(!confirm('删除用户 '+b.dataset.del+' ？'))return;
      await api('/api/users/delete',{method:'POST',body:JSON.stringify({username:b.dataset.del})});
    }else if(b.dataset.reset){
      const p=prompt('输入 '+b.dataset.reset+' 的新密码（≥6 位）');if(!p)return;
      await api('/api/users/password',{method:'POST',body:JSON.stringify({username:b.dataset.reset,password:p})});
    }
    $('#um-hint').textContent='已完成';openUsers();
  }catch(e){$('#um-hint').textContent=e.message;}
});
$('#nu-add').addEventListener('click',async()=>{
  try{
    await api('/api/users/create',{method:'POST',body:JSON.stringify({
      username:$('#nu-name').value,password:$('#nu-pass').value,admin:$('#nu-admin').checked})});
    $('#nu-name').value='';$('#nu-pass').value='';$('#nu-admin').checked=false;
    $('#um-hint').textContent='已新增';openUsers();
  }catch(e){$('#um-hint').textContent=e.message;}
});
(async()=>{
  try{
    const me=await api('/api/me');
    $('#who').textContent=me.username;
    if(me.admin)$('#users-btn').hidden=false;
  }catch(e){return;}
  load();
})();
</script>
</body>
</html>"##;

// ─────────────────────────── 启动 ───────────────────────────

fn init_db(path: &str) -> rusqlite::Result<Connection> {
    let conn = Connection::open(path)?;
    conn.execute_batch(SCHEMA)?;
    Ok(conn)
}

/// 首次启动（`users` 为空）时创建初始管理员；密码取 `KIDSLAB_ADMIN_PASSWORD`，
/// 缺省则随机生成并打印一次到运行日志。
fn bootstrap_admin(conn: &Connection, username: &str) {
    let count: i64 = conn
        .query_row("SELECT COUNT(*) FROM users", [], |r| r.get(0))
        .unwrap_or(0);
    if count > 0 {
        return;
    }
    let password = match std::env::var("KIDSLAB_ADMIN_PASSWORD") {
        Ok(p) if !p.trim().is_empty() => p,
        _ => {
            let p = random_password();
            println!("⚠️  未设置 KIDSLAB_ADMIN_PASSWORD，已随机生成初始管理员密码：{p}");
            p
        }
    };
    match hash_password(&password) {
        Ok(hash) => {
            if conn
                .execute(
                    "INSERT INTO users (username, pass_hash, is_admin, created_at) VALUES (?1, ?2, 1, ?3)",
                    params![username, hash, now_secs()],
                )
                .is_ok()
            {
                println!("✓ 已创建初始管理员账号：{username}");
            }
        }
        Err(e) => eprintln!("✗ 初始管理员创建失败：{e}"),
    }
}

#[tokio::main]
async fn main() {
    let db_path = std::env::var("KIDSLAB_DB").unwrap_or_else(|_| "kidslab_events.db".to_string());
    let bind = std::env::var("KIDSLAB_BIND").unwrap_or_else(|_| DEFAULT_BIND.to_string());
    let allowed_origins: Vec<String> = std::env::var("KIDSLAB_ALLOWED_ORIGINS")
        .unwrap_or_default()
        .split(',')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
    let api_token = std::env::var("KIDSLAB_API_TOKEN")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let admin_user = std::env::var("KIDSLAB_ADMIN_USER")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "admin".to_string());

    let conn = init_db(&db_path).expect("无法打开 SQLite 数据库");
    bootstrap_admin(&conn, &admin_user);

    let state = Arc::new(AppState {
        db: Mutex::new(conn),
        allowed_origins,
        sessions: Mutex::new(HashMap::new()),
        api_token,
    });

    let app = Router::new()
        .route("/", any(root))
        .route("/login", get(login_page))
        .route("/healthz", get(health))
        .route("/api/login", post(login))
        .route("/api/logout", post(logout))
        .route("/api/me", get(me))
        .route("/api/password", post(change_password))
        .route("/api/users", get(list_users))
        .route("/api/users/create", post(create_user))
        .route("/api/users/delete", post(delete_user))
        .route("/api/users/password", post(reset_password))
        .route("/api/report", get(report))
        .route("/api/visit", any(visit))
        .route("/api/visits", get(visits_read))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind(&bind)
        .await
        .unwrap_or_else(|e| panic!("无法监听 {bind}: {e}"));
    println!("kidslab-analytics listening on {bind} (db={db_path})");
    axum::serve(listener, app).await.expect("服务异常退出");
}

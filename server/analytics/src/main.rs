//! KidsLab 埋点接收与统计服务（自建，替代 Cloudflare Worker + Analytics Engine）。
//!
//! 前端协议兼容 `scripts/track.js`：`POST text/plain`，body `{v,c,d,s,l,p,e:[...]}`，
//! 事件逐条写入 SQLite；`GET /api/report?days=N` 输出 `scripts/report.mjs` 的六张报表。
//! 页脚访问计数：`POST /api/visit`（body `{"isNewUv":bool}`）累加并返回 `{site_pv,site_uv}`，
//! `GET /api/visits` 只读返回同一计数值。
//!
//! 隐私：不落 IP、不落 UA、不落坐标；国家码只在反代显式提供 `cf-ipcountry`
//! （或 `x-country-code`）时才记录，否则为空。
//!
//! 环境变量：
//!   KIDSLAB_BIND            监听地址，默认 127.0.0.1:20880
//!   KIDSLAB_DB              SQLite 文件路径，默认 ./kidslab_events.db
//!   KIDSLAB_ALLOWED_ORIGINS 逗号分隔来源白名单，留空则不校验（CORS 返回 *）

use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

use axum::body::Bytes;
use axum::extract::{Query, State};
use axum::http::header::{HeaderName, HeaderValue, VARY};
use axum::http::{HeaderMap, Method, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{any, get};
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
";

struct AppState {
    db: Mutex<Connection>,
    allowed_origins: Vec<String>,
}

fn now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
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

/// `GET /` 健康检查；`OPTIONS /` 预检；`POST /` 采集；其余方法返回 ok 文案。
async fn root(
    State(st): State<Arc<AppState>>,
    method: Method,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let mut resp = match method {
        Method::OPTIONS => StatusCode::NO_CONTENT.into_response(),
        Method::POST => ingest(&st, &headers, &body),
        _ => (StatusCode::OK, "kidslab analytics: ok").into_response(),
    };
    apply_cors(&mut resp, &st.allowed_origins, origin_of(&headers).as_deref());
    resp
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
    let mut conn = match st.db.lock() {
        Ok(c) => c,
        Err(poisoned) => poisoned.into_inner(),
    };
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

    let conn = match st.db.lock() {
        Ok(c) => c,
        Err(poisoned) => poisoned.into_inner(),
    };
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

/// `GET /api/visits` —— 只读站点累计 PV/UV。
async fn visits_read(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let conn = match st.db.lock() {
        Ok(c) => c,
        Err(poisoned) => poisoned.into_inner(),
    };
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

#[derive(Deserialize)]
struct ReportQuery {
    days: Option<i64>,
}

/// `GET /api/report?days=7` —— 六张报表的原始行，供终端报表渲染。
async fn report(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<ReportQuery>,
) -> Response {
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
    let conn = match st.db.lock() {
        Ok(c) => c,
        Err(poisoned) => poisoned.into_inner(),
    };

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

fn init_db(path: &str) -> rusqlite::Result<Connection> {
    let conn = Connection::open(path)?;
    conn.execute_batch(SCHEMA)?;
    Ok(conn)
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

    let conn = init_db(&db_path).expect("无法打开 SQLite 数据库");
    let state = Arc::new(AppState {
        db: Mutex::new(conn),
        allowed_origins,
    });

    let app = Router::new()
        .route("/", any(root))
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

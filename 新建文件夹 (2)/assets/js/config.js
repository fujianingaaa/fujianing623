/* ============================================================
   Supabase 连接配置
   前端只使用可公开的 publishable key（只读：RLS 已限制匿名读取）
   写入请放在服务端并使用 service_role key
   ============================================================ */

const SUPABASE_URL = "https://sfchzxcxdywrgzvsqsyn.supabase.co";
const SUPABASE_KEY = "sb_publishable_cdFCcHokRwPY9GFSkccBlw_nUFcxT3m";

/**
 * 调用 PostgREST 接口
 * @param {string} path 形如 `/novels?select=*&limit=6`
 * @param {{method?: string, headers?: object, body?: any}} options
 * @returns {Promise<{data: any, headers: Headers}>}
 */
async function api(path, { method = "GET", headers = {}, body } = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
    method,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`接口请求失败（${res.status}）：${detail.slice(0, 180)}`);
  }

  const text = await res.text();
  return { data: text ? JSON.parse(text) : null, headers: res.headers };
}

/** 从 Content-Range 响应头（如 `0-5/8`）解析总条数 */
function totalFrom(headers) {
  const range = headers.get("Content-Range") || "";
  const total = range.split("/")[1];
  return total && total !== "*" ? Number(total) : 0;
}

export function ok(res, data = null) {
  return res.json({ code: 200, message: 'success', data })
}

export function fail(res, message = '请求失败', code = 400) {
  return res.json({ code, message, data: null })
}

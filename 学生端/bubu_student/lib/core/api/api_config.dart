/// API 运行时配置（通过 `--dart-define` 注入）。
class ApiConfig {
  ApiConfig._();

  /// 是否启用后端 API（默认连接本地 PostgreSQL 后端）。
  static const bool useApi = bool.fromEnvironment('USE_API', defaultValue: true);

  /// REST 根路径，如 `http://127.0.0.1:3000/api/v1`。
  static const String apiBase = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'http://127.0.0.1:3000/api/v1',
  );

  /// WebSocket 根路径，如 `ws://127.0.0.1:3000/ws/v1`。
  static String get wsBase {
    final uri = Uri.parse(apiBase);
    final scheme = uri.scheme == 'https' ? 'wss' : 'ws';
    final port = uri.hasPort ? uri.port : (scheme == 'wss' ? 443 : 80);
    return '$scheme://${uri.host}:$port/ws/v1';
  }
}
